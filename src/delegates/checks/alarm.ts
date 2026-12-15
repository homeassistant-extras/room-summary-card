import { getAlarmCssVars } from '@delegates/checks/occupancy';
import { stateActive } from '@homeassistant-extras/hass/common/entity/state_active';
import type { ActionConfig } from '@homeassistant-extras/hass/data/lovelace/config/action';
import type { HassEntity } from '@homeassistant-extras/hass/ws/types';
import type { AlarmState, AlarmType } from '@type/alarm';
import type {
  AlarmCondition,
  AlarmEntry,
  AlarmMatch,
  AlarmPreset,
  Config,
} from '@type/config';
import type { EntityInformation } from '@type/room';
import { getAttributeValue } from '@util/attribute-value';
import { meetsStateCondition, meetsThreshold } from '@util/comparison-utils';

/** Entity states keyed by entity_id, e.g. a subscription's `states` map. */
export type AlarmEntityStates = Record<string, HassEntity | undefined>;

/** What a preset contributes: the `alarm` attribute value and a default color. */
interface AlarmDefaults {
  alarm: AlarmType;
  color: string;
}

/** Built-in alarm kinds. */
export const ALARM_PRESETS: Record<AlarmPreset, AlarmDefaults> = {
  smoke: { alarm: 'smoke', color: 'var(--error-color)' },
  gas: { alarm: 'gas', color: '#FF9800' },
  water: { alarm: 'water', color: '#2196F3' },
  occupancy: { alarm: 'occupied', color: 'var(--success-color)' },
  opening: { alarm: 'opening', color: '#FFC107' },
};

/** An entry with no (or an unknown) `type`. */
const GENERIC_ALARM: AlarmDefaults = {
  alarm: 'alarm',
  color: 'var(--primary-color)',
};

/**
 * Deprecated root-level alarm keys, in their original priority order
 * (Smoke > Gas > Water > Occupancy), and the preset each one maps to.
 */
const LEGACY_ALARM_KEYS = [
  ['smoke', 'smoke'],
  ['gas', 'gas'],
  ['water', 'water'],
  ['occupancy', 'occupancy'],
] as const satisfies readonly (readonly [keyof Config, AlarmPreset])[];

/**
 * No alarm. Every `--alarm-*` variable is listed (as undefined) so whoever
 * applies the state clears the ones a previous alarm left behind.
 */
export const NO_ALARM: AlarmState = {
  vars: {
    '--alarm-card-border': undefined,
    '--alarm-card-border-color': undefined,
    '--alarm-card-animation': undefined,
    '--alarm-icon-color': undefined,
    '--alarm-icon-animation': undefined,
  },
};

/**
 * Every alarm configured on the card, in priority order: the `alarms` list as
 * written, then any deprecated root-level keys (smoke, gas, water, occupancy)
 * converted to entries of the matching preset.
 * @param config Card configuration
 * @returns The alarm entries to check, highest priority first
 */
export const getAlarmEntries = (config: Config): AlarmEntry[] => [
  ...(config.alarms ?? []),
  ...LEGACY_ALARM_KEYS.flatMap(([key, type]) => {
    const legacy = config[key];
    return legacy ? [{ ...legacy, type }] : [];
  }),
];

/**
 * Moves the deprecated root-level alarm keys into the `alarms` list.
 *
 * Priority is unchanged: the result's `alarms` is exactly what
 * `getAlarmEntries` returns for the original config.
 * @param config Card configuration
 * @returns The same config when there is nothing to migrate, otherwise a copy
 *   with `alarms` filled in and the legacy keys removed
 */
export const migrateLegacyAlarms = (config: Config): Config => {
  if (!LEGACY_ALARM_KEYS.some(([key]) => config[key])) return config;

  const migrated: Config = { ...config, alarms: getAlarmEntries(config) };
  for (const [key] of LEGACY_ALARM_KEYS) delete migrated[key];
  return migrated;
};

/**
 * Collects every entity an alarm on this card depends on: its triggers and
 * the entities its conditions test.
 * @param config Card configuration
 * @returns De-duplicated entity IDs across all configured alarms
 */
export const getAlarmEntityIds = (config: Config): string[] => {
  const ids = getAlarmEntries(config).flatMap((entry) => [
    ...(entry.entities ?? []),
    ...(entry.conditions ?? []).map((c) => c.entity),
  ]);
  return [...new Set(ids.filter(Boolean))];
};

/** States that mean "no reading", never a match unless asked for by name. */
const NO_READING = new Set(['unavailable', 'unknown']);

/**
 * Checks whether one entity matches an alarm trigger or condition.
 *
 * - `threshold` set: the numeric state (or `attribute`) meets it, using
 *   `operator` (default `gte`).
 * - `state` set: the state (or `attribute`) equals it, or one of the list;
 *   `operator: ne` inverts that.
 * - Neither: the entity is active (on, open, home, ...).
 *
 * An unavailable or unknown entity only matches a `state` that names it.
 * @param entity The entity's current state
 * @param config The trigger or condition to test against
 * @returns True if the entity matches
 */
export const isEntityAlarmed = (
  entity: HassEntity,
  config: AlarmMatch,
): boolean => {
  const { state, threshold, attribute, operator } = config;

  if (threshold === undefined && state === undefined) {
    return stateActive(entity);
  }

  const value = attribute
    ? getAttributeValue(entity.attributes, attribute)
    : entity.state;

  if (threshold !== undefined) {
    if (value === undefined || value === null || value === '') return false;
    const numeric = Number(value);
    return (
      Number.isFinite(numeric) &&
      meetsThreshold(numeric, { threshold, operator: operator ?? 'gte' })
    );
  }

  const wanted = (Array.isArray(state) ? state : [state]).map(String);
  const actual = String(value ?? '');
  if (!attribute && NO_READING.has(actual) && !wanted.includes(actual)) {
    return false;
  }

  return operator === 'ne'
    ? wanted.every((s) => meetsStateCondition(actual, s, 'ne'))
    : wanted.some((s) => meetsStateCondition(actual, s, 'eq'));
};

/**
 * Checks one condition. An entity that isn't loaded (or doesn't exist) fails.
 * @param states Entity states keyed by entity_id
 * @param condition The condition to check
 * @returns True if the condition's entity matches
 */
const isConditionMet = (
  states: AlarmEntityStates,
  condition: AlarmCondition,
): boolean => {
  const entity = condition.entity ? states[condition.entity] : undefined;
  return !!entity && isEntityAlarmed(entity, condition);
};

/**
 * Finds the entity that sets an alarm off: every condition must hold, then
 * the first of its entities that triggers it wins.
 * @param states Entity states keyed by entity_id
 * @param entry Alarm entry
 * @returns The triggering entity ID, or undefined if the alarm doesn't fire
 */
const findTrigger = (
  states: AlarmEntityStates,
  entry: AlarmEntry,
): string | undefined => {
  if (!(entry.conditions ?? []).every((c) => isConditionMet(states, c))) {
    return undefined;
  }
  return entry.entities?.find((entityId) => {
    const entity = states[entityId];
    return !!entity && isEntityAlarmed(entity, entry);
  });
};

/**
 * Points a `more-info` tap action at the entity that fired, unless it names
 * its own `entity` (Home Assistant reads `entity` on more-info actions). Other
 * actions are used as written.
 * @param action The alarm's tap action
 * @param entity The entity that fired
 * @returns The tap action to use while the alarm fires
 */
const targetAction = (action: ActionConfig, entity: string): ActionConfig =>
  action.action === 'more-info' && !(action as { entity?: string }).entity
    ? ({ ...action, entity } as ActionConfig)
    : action;

/**
 * Resolves the active alarm for a room and the CSS variables that style it.
 * @param config Card configuration
 * @param states Entity states keyed by entity_id
 * @returns The winning alarm and its CSS variables, or `NO_ALARM`
 */
export const getAlarmState = (
  config: Config,
  states: AlarmEntityStates,
): AlarmState => {
  let entry: AlarmEntry | undefined;
  let entity: string | undefined;
  for (const candidate of getAlarmEntries(config)) {
    entity = findTrigger(states, candidate);
    if (entity) {
      entry = candidate;
      break;
    }
  }
  if (!entry || !entity) return NO_ALARM;

  // An unknown (e.g. misspelled) type falls back to a generic alarm.
  const defaults =
    entry.type && Object.hasOwn(ALARM_PRESETS, entry.type)
      ? ALARM_PRESETS[entry.type]
      : GENERIC_ALARM;

  return {
    alarm: defaults.alarm,
    vars: { ...NO_ALARM.vars, ...getAlarmCssVars(entry, defaults.color) },
    entity,
    ...(entry.icon ? { icon: entry.icon } : {}),
    ...(entry.tap_action
      ? { tap_action: targetAction(entry.tap_action, entity) }
      : {}),
    ...(entry.full_card ? { full_card: true as const } : {}),
  };
};

/** The parts of an alarm that change the room icon while it fires. */
export type AlarmRoomIcon = Pick<AlarmState, 'icon' | 'tap_action'>;

/**
 * Picks out what an alarm changes on the room icon.
 * @param alarmState The resolved alarm
 * @returns The icon and tap action, or undefined if the alarm changes neither
 */
export const getAlarmRoomIcon = (
  alarmState: AlarmState,
): AlarmRoomIcon | undefined => {
  const { icon, tap_action } = alarmState;
  if (!icon && !tap_action) return undefined;
  return {
    ...(icon ? { icon } : {}),
    ...(tap_action ? { tap_action } : {}),
  };
};

/**
 * Applies an alarm's icon and tap action to the room entity, so the room
 * icon shows the alarm while it fires.
 * @param roomEntity The room entity
 * @param alarm What the active alarm changes, if anything
 * @returns The room entity to render (the same object when nothing changes)
 */
export const applyAlarmToRoomEntity = (
  roomEntity: EntityInformation,
  alarm: AlarmRoomIcon | undefined,
): EntityInformation => {
  if (!alarm || !roomEntity) return roomEntity;
  return {
    ...roomEntity,
    config: { ...roomEntity.config, ...alarm },
  };
};
