import {
  getAlarmEntityIds,
  getAlarmState,
  NO_ALARM,
  type AlarmEntityStates,
} from '@delegates/checks/alarm';
import {
  getGasCssVars,
  getOccupancyCssVars,
  getSmokeCssVars,
  getWaterCssVars,
} from '@delegates/checks/occupancy';
import { createState as s } from '@test/test-helpers';
import type { Config } from '@type/config';
import { expect } from 'chai';

/** Builds a states map where the listed binary sensors are on, the rest off. */
const states = (on: string[], off: string[] = []): AlarmEntityStates => ({
  ...Object.fromEntries(
    on.map((name) => [`binary_sensor.${name}`, s('binary_sensor', name, 'on')]),
  ),
  ...Object.fromEntries(
    off.map((name) => [
      `binary_sensor.${name}`,
      s('binary_sensor', name, 'off'),
    ]),
  ),
});

const allAlarms: Config = {
  area: 'living_room',
  occupancy: { entities: ['binary_sensor.motion_1'] },
  smoke: { entities: ['binary_sensor.smoke_1'] },
  gas: { entities: ['binary_sensor.gas_1'] },
  water: { entities: ['binary_sensor.water_1'] },
};

describe('alarm.ts', () => {
  describe('getAlarmEntityIds', () => {
    it('should return an empty list when no alarms are configured', () => {
      expect(getAlarmEntityIds({ area: 'living_room' })).to.deep.equal([]);
    });

    it('should collect entities from every alarm in priority order', () => {
      expect(getAlarmEntityIds(allAlarms)).to.deep.equal([
        'binary_sensor.smoke_1',
        'binary_sensor.gas_1',
        'binary_sensor.water_1',
        'binary_sensor.motion_1',
      ]);
    });

    it('should de-duplicate an entity shared between alarms', () => {
      const config: Config = {
        area: 'living_room',
        smoke: { entities: ['binary_sensor.combo', 'binary_sensor.smoke_1'] },
        gas: { entities: ['binary_sensor.combo'] },
      };

      expect(getAlarmEntityIds(config)).to.deep.equal([
        'binary_sensor.combo',
        'binary_sensor.smoke_1',
      ]);
    });

    it('should tolerate an alarm config without entities', () => {
      const config = {
        area: 'living_room',
        smoke: { card_border_color: 'red' },
      } as any as Config;

      expect(getAlarmEntityIds(config)).to.deep.equal([]);
    });
  });

  describe('getAlarmState', () => {
    it('should return no alarm when nothing is configured', () => {
      expect(
        getAlarmState({ area: 'living_room' }, states(['motion_1'])),
      ).to.deep.equal(NO_ALARM);
    });

    it('should return no alarm when no entity is active', () => {
      expect(
        getAlarmState(
          allAlarms,
          states([], ['motion_1', 'smoke_1', 'gas_1', 'water_1']),
        ),
      ).to.deep.equal(NO_ALARM);
    });

    it('should ignore entities whose state has not arrived yet', () => {
      expect(getAlarmState(allAlarms, {})).to.deep.equal(NO_ALARM);
      expect(
        getAlarmState(allAlarms, { 'binary_sensor.smoke_1': undefined }),
      ).to.deep.equal(NO_ALARM);
    });

    it('should tolerate an alarm config without entities', () => {
      const config = {
        area: 'living_room',
        smoke: { card_border_color: 'red' },
      } as any as Config;

      expect(getAlarmState(config, states(['smoke_1']))).to.deep.equal(
        NO_ALARM,
      );
    });

    it('should detect an alarm when any one of its entities is active', () => {
      const config: Config = {
        area: 'living_room',
        occupancy: {
          entities: ['binary_sensor.motion_1', 'binary_sensor.motion_2'],
        },
      };

      expect(
        getAlarmState(config, states(['motion_2'], ['motion_1'])).alarm,
      ).to.equal('occupied');
    });

    it('should resolve each alarm type with its own CSS variables', () => {
      expect(getAlarmState(allAlarms, states(['smoke_1']))).to.deep.equal({
        alarm: 'smoke',
        vars: { ...NO_ALARM.vars, ...getSmokeCssVars(true, allAlarms.smoke) },
      });
      expect(getAlarmState(allAlarms, states(['gas_1']))).to.deep.equal({
        alarm: 'gas',
        vars: { ...NO_ALARM.vars, ...getGasCssVars(true, allAlarms.gas) },
      });
      expect(getAlarmState(allAlarms, states(['water_1']))).to.deep.equal({
        alarm: 'water',
        vars: { ...NO_ALARM.vars, ...getWaterCssVars(true, allAlarms.water) },
      });
      expect(getAlarmState(allAlarms, states(['motion_1']))).to.deep.equal({
        alarm: 'occupied',
        vars: {
          ...NO_ALARM.vars,
          ...getOccupancyCssVars(true, allAlarms.occupancy),
        },
      });
    });

    it('should carry the alarm config colors and options into the variables', () => {
      const config: Config = {
        area: 'living_room',
        gas: {
          entities: ['binary_sensor.door'],
          card_border_color: '#123456',
          options: ['disable_icon_styles'],
        },
      };

      expect(getAlarmState(config, states(['door']))).to.deep.equal({
        alarm: 'gas',
        vars: {
          ...NO_ALARM.vars,
          '--alarm-card-border': '3px solid #123456',
          '--alarm-card-border-color': '#123456',
          '--alarm-card-animation':
            'alarm-pulse 2s ease-in-out infinite alternate',
        },
      });
    });

    describe('priority', () => {
      it('should prioritize smoke over all other alarms', () => {
        expect(
          getAlarmState(
            allAlarms,
            states(['smoke_1', 'gas_1', 'water_1', 'motion_1']),
          ).alarm,
        ).to.equal('smoke');
      });

      it('should prioritize gas over water and occupancy', () => {
        expect(
          getAlarmState(
            allAlarms,
            states(['gas_1', 'water_1', 'motion_1'], ['smoke_1']),
          ).alarm,
        ).to.equal('gas');
      });

      it('should prioritize water over occupancy', () => {
        expect(
          getAlarmState(
            allAlarms,
            states(['water_1', 'motion_1'], ['smoke_1', 'gas_1']),
          ).alarm,
        ).to.equal('water');
      });

      it('should fall through to occupancy when it is the only one active', () => {
        expect(
          getAlarmState(
            allAlarms,
            states(['motion_1'], ['smoke_1', 'gas_1', 'water_1']),
          ).alarm,
        ).to.equal('occupied');
      });
    });
  });
});
