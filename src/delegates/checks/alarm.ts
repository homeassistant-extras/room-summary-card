import {
  getGasCssVars,
  getOccupancyCssVars,
  getSmokeCssVars,
  getWaterCssVars,
} from '@delegates/checks/occupancy';
import { stateActive } from '@homeassistant-extras/hass/common/entity/state_active';
import type { HassEntity } from '@homeassistant-extras/hass/ws/types';
import type { AlarmState, AlarmType } from '@type/alarm';
import type { AlarmConfig, Config } from '@type/config';

/** Entity states keyed by entity_id, e.g. a subscription's `states` map. */
export type AlarmEntityStates = Record<string, HassEntity | undefined>;

/**
 * One alarm the card knows how to detect: where its config lives and how its
 * CSS variables are built.
 */
interface AlarmSource {
  type: AlarmType;
  config: (config: Config) => AlarmConfig | undefined;
  vars: (isDetected: boolean, config?: AlarmConfig) => Record<string, string>;
}

/**
 * Every alarm, in priority order: Smoke > Gas > Water > Occupancy.
 * The first one with an active entity wins and suppresses the rest.
 */
const ALARM_SOURCES: AlarmSource[] = [
  { type: 'smoke', config: (c) => c.smoke, vars: getSmokeCssVars },
  { type: 'gas', config: (c) => c.gas, vars: getGasCssVars },
  { type: 'water', config: (c) => c.water, vars: getWaterCssVars },
  { type: 'occupied', config: (c) => c.occupancy, vars: getOccupancyCssVars },
];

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
 * Collects every entity that can trigger an alarm for this card.
 * @param config Card configuration
 * @returns De-duplicated entity IDs across all configured alarms
 */
export const getAlarmEntityIds = (config: Config): string[] => {
  const ids = ALARM_SOURCES.flatMap(
    (source) => source.config(config)?.entities ?? [],
  );
  return [...new Set(ids)];
};

/**
 * Checks whether any entity of an alarm is currently detecting its condition.
 * @param states Entity states keyed by entity_id
 * @param config Alarm configuration
 * @returns True if any entity is active, false otherwise
 */
const isDetected = (states: AlarmEntityStates, config?: AlarmConfig): boolean =>
  config?.entities?.some((entityId) => {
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
  for (const source of ALARM_SOURCES) {
    const alarmConfig = source.config(config);
    if (isDetected(states, alarmConfig)) {
      return {
        alarm: source.type,
        vars: { ...NO_ALARM.vars, ...source.vars(true, alarmConfig) },
      };
    }
  }

  return NO_ALARM;
};
