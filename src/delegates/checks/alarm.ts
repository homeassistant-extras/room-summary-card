import { getAlarmCssVars } from '@delegates/checks/occupancy';
import { stateActive } from '@homeassistant-extras/hass/common/entity/state_active';
import type { HassEntity } from '@homeassistant-extras/hass/ws/types';
import type { AlarmState, AlarmType } from '@type/alarm';
import type { AlarmEntry, AlarmPreset, Config } from '@type/config';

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
 * Collects every entity that can trigger an alarm for this card.
 * @param config Card configuration
 * @returns De-duplicated entity IDs across all configured alarms
 */
export const getAlarmEntityIds = (config: Config): string[] => {
  const ids = getAlarmEntries(config).flatMap((entry) => entry.entities ?? []);
  return [...new Set(ids)];
};

/**
 * Checks whether any entity of an alarm is currently active.
 * @param states Entity states keyed by entity_id
 * @param entry Alarm entry
 * @returns True if any entity is active, false otherwise
 */
const isDetected = (states: AlarmEntityStates, entry: AlarmEntry): boolean =>
  entry.entities?.some((entityId) => {
    const entity = states[entityId];
    return !!entity && stateActive(entity);
  }) ?? false;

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
  const entry = getAlarmEntries(config).find((e) => isDetected(states, e));
  if (!entry) return NO_ALARM;

  // An unknown (e.g. misspelled) type falls back to a generic alarm.
  const defaults =
    entry.type && Object.hasOwn(ALARM_PRESETS, entry.type)
      ? ALARM_PRESETS[entry.type]
      : GENERIC_ALARM;

  return {
    alarm: defaults.alarm,
    vars: { ...NO_ALARM.vars, ...getAlarmCssVars(entry, defaults.color) },
  };
};
