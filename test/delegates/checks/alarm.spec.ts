import {
  applyAlarmToRoomEntity,
  getAlarmEntityIds,
  getAlarmEntries,
  getAlarmRoomIcon,
  getAlarmState,
  isEntityAlarmed,
  migrateLegacyAlarms,
  NO_ALARM,
  type AlarmEntityStates,
} from '@delegates/checks/alarm';
import { getAlarmCssVars } from '@delegates/checks/occupancy';
import { createStateEntity, createState as s } from '@test/test-helpers';
import type { AlarmEntry, Config } from '@type/config';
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

    it('should resolve each legacy key with its preset color', () => {
      const expected = (alarm: string, color: string, entities: string[]) => ({
        alarm,
        vars: { ...NO_ALARM.vars, ...getAlarmCssVars({ entities }, color) },
        entity: entities[0],
      });

      expect(getAlarmState(allAlarms, states(['smoke_1']))).to.deep.equal(
        expected('smoke', 'var(--error-color)', ['binary_sensor.smoke_1']),
      );
      expect(getAlarmState(allAlarms, states(['gas_1']))).to.deep.equal(
        expected('gas', '#FF9800', ['binary_sensor.gas_1']),
      );
      expect(getAlarmState(allAlarms, states(['water_1']))).to.deep.equal(
        expected('water', '#2196F3', ['binary_sensor.water_1']),
      );
      expect(getAlarmState(allAlarms, states(['motion_1']))).to.deep.equal(
        expected('occupied', 'var(--success-color)', [
          'binary_sensor.motion_1',
        ]),
      );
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
        entity: 'binary_sensor.door',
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

  describe('getAlarmEntries', () => {
    it('should list alarms entries first, then legacy keys in old priority order', () => {
      const config: Config = {
        area: 'office',
        occupancy: { entities: ['binary_sensor.motion'] },
        smoke: { entities: ['binary_sensor.smoke'] },
        alarms: [{ type: 'opening', entities: ['binary_sensor.door'] }],
      };

      expect(getAlarmEntries(config)).to.deep.equal([
        { type: 'opening', entities: ['binary_sensor.door'] },
        { type: 'smoke', entities: ['binary_sensor.smoke'] },
        { type: 'occupancy', entities: ['binary_sensor.motion'] },
      ]);
    });

    it('should return an empty list when nothing is configured', () => {
      expect(getAlarmEntries({ area: 'office' })).to.deep.equal([]);
    });
  });

  describe('alarms list', () => {
    const door = 'binary_sensor.door';
    const smoke = 'binary_sensor.smoke';
    const motion = 'binary_sensor.motion';
    const on = (...ids: string[]) =>
      states(ids.map((id) => id.replace('binary_sensor.', '')));

    it('should collect entity ids from the alarms list', () => {
      const config: Config = {
        area: 'office',
        alarms: [
          { type: 'smoke', entities: [smoke] },
          { entities: [door, smoke] },
        ],
      };

      expect(getAlarmEntityIds(config)).to.deep.equal([smoke, door]);
    });

    it('should let the first active entry win, in list order', () => {
      const ordered: Config = {
        area: 'office',
        alarms: [
          { type: 'smoke', entities: [smoke] },
          { type: 'opening', entities: [door] },
          { type: 'occupancy', entities: [motion] },
        ],
      };
      const reversed: Config = {
        ...ordered,
        alarms: [...ordered.alarms!].reverse(),
      };

      expect(getAlarmState(ordered, on(smoke, door, motion)).alarm).to.equal(
        'smoke',
      );
      expect(getAlarmState(reversed, on(smoke, door, motion)).alarm).to.equal(
        'occupied',
      );
      expect(getAlarmState(ordered, on(door, motion)).alarm).to.equal(
        'opening',
      );
    });

    it('should check alarms entries before legacy keys', () => {
      const config: Config = {
        area: 'office',
        smoke: { entities: [smoke] },
        alarms: [{ type: 'opening', entities: [door] }],
      };

      expect(getAlarmState(config, on(smoke, door)).alarm).to.equal('opening');
      expect(getAlarmState(config, on(smoke)).alarm).to.equal('smoke');
    });

    it('should give the opening preset its amber default', () => {
      const config: Config = {
        area: 'office',
        alarms: [{ type: 'opening', entities: [door] }],
      };

      expect(getAlarmState(config, on(door))).to.deep.equal({
        alarm: 'opening',
        vars: {
          ...NO_ALARM.vars,
          ...getAlarmCssVars({ entities: [door] }, '#FFC107'),
        },
        entity: door,
      });
    });

    it('should make an entry without a type a generic primary-color alarm', () => {
      const config: Config = {
        area: 'office',
        alarms: [{ entities: [door] }],
      };
      const result = getAlarmState(config, on(door));

      expect(result.alarm).to.equal('alarm');
      expect(result.vars['--alarm-card-border-color']).to.equal(
        'var(--primary-color)',
      );
    });

    it('should treat an unknown type as generic', () => {
      for (const type of ['window', 'constructor', 'toString']) {
        const config = {
          area: 'office',
          alarms: [{ type, entities: [door] }],
        } as any as Config;

        expect(getAlarmState(config, on(door)).alarm).to.equal('alarm');
      }
    });

    it('should apply the color shorthand to a preset', () => {
      const config: Config = {
        area: 'office',
        alarms: [{ type: 'opening', entities: [door], color: 'pink' }],
      };
      const { vars } = getAlarmState(config, on(door));

      expect(vars['--alarm-card-border-color']).to.equal('var(--pink-color)');
      expect(vars['--alarm-icon-color']).to.equal('var(--pink-color)');
    });

    it('should re-style when two generic entries with different colors swap', () => {
      const config: Config = {
        area: 'office',
        alarms: [
          { entities: ['binary_sensor.toggle'], color: 'purple' },
          { entities: [door], color: 'teal' },
        ],
      };
      const first = getAlarmState(config, on('binary_sensor.toggle', door));
      const second = getAlarmState(config, on(door));

      expect(first.alarm).to.equal(second.alarm);
      expect(first.vars).to.not.deep.equal(second.vars);
    });
  });

  describe('migrateLegacyAlarms', () => {
    it('should return the same config when there is nothing to migrate', () => {
      const config: Config = {
        area: 'office',
        alarms: [{ type: 'smoke', entities: ['binary_sensor.smoke'] }],
      };

      expect(migrateLegacyAlarms(config)).to.equal(config);
    });

    it('should move every legacy key into alarms in the old priority order', () => {
      const config: Config = {
        area: 'office',
        occupancy: {
          entities: ['binary_sensor.motion'],
          card_border_color: '#4CAF50',
        },
        water: { entities: ['binary_sensor.leak'] },
        gas: { entities: ['binary_sensor.door'], icon_color: 'orange' },
        smoke: {
          entities: ['binary_sensor.smoke'],
          options: ['disable_icon_animation'],
        },
      };

      expect(migrateLegacyAlarms(config)).to.deep.equal({
        area: 'office',
        alarms: [
          {
            type: 'smoke',
            entities: ['binary_sensor.smoke'],
            options: ['disable_icon_animation'],
          },
          {
            type: 'gas',
            entities: ['binary_sensor.door'],
            icon_color: 'orange',
          },
          { type: 'water', entities: ['binary_sensor.leak'] },
          {
            type: 'occupancy',
            entities: ['binary_sensor.motion'],
            card_border_color: '#4CAF50',
          },
        ],
      });
    });

    it('should append legacy keys after existing alarms entries', () => {
      const config: Config = {
        area: 'office',
        alarms: [{ type: 'opening', entities: ['binary_sensor.door'] }],
        smoke: { entities: ['binary_sensor.smoke'] },
      };

      expect(migrateLegacyAlarms(config).alarms).to.deep.equal([
        { type: 'opening', entities: ['binary_sensor.door'] },
        { type: 'smoke', entities: ['binary_sensor.smoke'] },
      ]);
    });

    it('should not change the input config', () => {
      const config: Config = {
        area: 'office',
        gas: { entities: ['binary_sensor.door'] },
      };
      migrateLegacyAlarms(config);

      expect(config).to.deep.equal({
        area: 'office',
        gas: { entities: ['binary_sensor.door'] },
      });
    });

    it('should resolve to the same alarm before and after', () => {
      const config: Config = {
        area: 'office',
        occupancy: { entities: ['binary_sensor.motion_1'] },
        gas: { entities: ['binary_sensor.gas_1'], color: 'teal' },
      };
      const on = states(['motion_1', 'gas_1']);

      expect(getAlarmState(migrateLegacyAlarms(config), on)).to.deep.equal(
        getAlarmState(config, on),
      );
    });
  });

  describe('isEntityAlarmed', () => {
    const climate = (hvacAction: string, state = 'heat') =>
      s('climate', 'office', state, { hvac_action: hvacAction, temp: 21.5 });

    describe('without state or threshold', () => {
      it('should fire when the entity is active', () => {
        expect(isEntityAlarmed(s('binary_sensor', 'door', 'on'), {})).to.be
          .true;
        expect(isEntityAlarmed(s('binary_sensor', 'door', 'off'), {})).to.be
          .false;
      });
    });

    describe('state', () => {
      it('should match the state exactly', () => {
        const config = { state: 'unlocked' };

        expect(isEntityAlarmed(s('lock', 'front', 'unlocked'), config)).to.be
          .true;
        expect(isEntityAlarmed(s('lock', 'front', 'locked'), config)).to.be
          .false;
      });

      it('should match any state in a list', () => {
        const config = { state: ['unlocked', 'open'] };

        expect(isEntityAlarmed(s('lock', 'front', 'open'), config)).to.be.true;
        expect(isEntityAlarmed(s('lock', 'front', 'jammed'), config)).to.be
          .false;
      });

      it('should fire on a state that would not count as active', () => {
        const config = { state: 'triggered' };

        expect(
          isEntityAlarmed(
            s('alarm_control_panel', 'home', 'triggered'),
            config,
          ),
        ).to.be.true;
      });

      it('should compare an attribute instead of the state', () => {
        const config = {
          attribute: 'hvac_action',
          state: 'heating',
        };

        expect(isEntityAlarmed(climate('heating'), config)).to.be.true;
        expect(isEntityAlarmed(climate('idle'), config)).to.be.false;
      });

      it('should not match a missing attribute', () => {
        expect(
          isEntityAlarmed(s('climate', 'office', 'heat'), {
            attribute: 'hvac_action',
            state: 'heating',
          }),
        ).to.be.false;
      });

      it('should fire when the state equals none of the list with ne', () => {
        const config = {
          state: ['locked', 'locking'],
          operator: 'ne' as const,
        };

        expect(isEntityAlarmed(s('lock', 'front', 'unlocked'), config)).to.be
          .true;
        expect(isEntityAlarmed(s('lock', 'front', 'locking'), config)).to.be
          .false;
      });

      it('should not treat unavailable or unknown as a match', () => {
        const config = { state: 'locked', operator: 'ne' as const };

        expect(isEntityAlarmed(s('lock', 'front', 'unavailable'), config)).to.be
          .false;
        expect(isEntityAlarmed(s('lock', 'front', 'unknown'), config)).to.be
          .false;
      });

      it('should match unavailable when it is asked for by name', () => {
        expect(
          isEntityAlarmed(s('lock', 'front', 'unavailable'), {
            state: 'unavailable',
          }),
        ).to.be.true;
      });

      it('should compare non-string attributes as text', () => {
        expect(
          isEntityAlarmed(s('light', 'x', 'on', { brightness: 255 }), {
            attribute: 'brightness',
            state: '255',
          }),
        ).to.be.true;
      });
    });

    describe('threshold', () => {
      const co2 = (value: string) => s('sensor', 'co2', value);

      it('should default to greater than or equal', () => {
        const config = { threshold: 1000 };

        expect(isEntityAlarmed(co2('1000'), config)).to.be.true;
        expect(isEntityAlarmed(co2('1200.5'), config)).to.be.true;
        expect(isEntityAlarmed(co2('999'), config)).to.be.false;
      });

      it('should use the operator', () => {
        const below = { threshold: 15, operator: 'lt' as const };

        expect(isEntityAlarmed(co2('14.9'), below)).to.be.true;
        expect(isEntityAlarmed(co2('15'), below)).to.be.false;
        expect(
          isEntityAlarmed(co2('15'), { ...below, operator: 'lte' as const }),
        ).to.be.true;
        expect(
          isEntityAlarmed(co2('15'), { ...below, operator: 'gt' as const }),
        ).to.be.false;
        expect(
          isEntityAlarmed(co2('15'), { ...below, operator: 'eq' as const }),
        ).to.be.true;
      });

      it('should compare a numeric attribute', () => {
        expect(
          isEntityAlarmed(climate('idle'), {
            attribute: 'temp',
            threshold: 21,
          }),
        ).to.be.true;
      });

      it('should never match a non-numeric or missing value', () => {
        const config = { threshold: 0, operator: 'gte' as const };

        expect(isEntityAlarmed(co2('unavailable'), config)).to.be.false;
        expect(isEntityAlarmed(co2(''), config)).to.be.false;
        expect(isEntityAlarmed(co2('5'), { ...config, attribute: 'missing' }))
          .to.be.false;
      });

      it('should use the threshold when state is also set', () => {
        expect(
          isEntityAlarmed(co2('1200'), {
            threshold: 1000,
            state: 'nope',
          }),
        ).to.be.true;
      });
    });

    it('should drive getAlarmState', () => {
      const config: Config = {
        area: 'office',
        alarms: [
          {
            entities: ['climate.office'],
            attribute: 'hvac_action',
            state: 'cooling',
            color: 'blue',
          },
          {
            entities: ['climate.office'],
            attribute: 'hvac_action',
            state: 'heating',
            color: 'red',
          },
        ],
      };
      const result = getAlarmState(config, {
        'climate.office': climate('heating'),
      });

      expect(result.alarm).to.equal('alarm');
      expect(result.vars['--alarm-card-border-color']).to.equal(
        'var(--red-color)',
      );
    });
  });

  describe('conditions', () => {
    const motion = 'binary_sensor.motion_1';
    const home = (count: string) => s('zone', 'home', count);
    const nobodyHome: Config = {
      area: 'office',
      alarms: [
        {
          entities: [motion],
          color: 'red',
          conditions: [{ entity: 'zone.home', state: '0' }],
        },
      ],
    };

    it('should fire when the trigger and every condition match', () => {
      const result = getAlarmState(nobodyHome, {
        ...states(['motion_1']),
        'zone.home': home('0'),
      });
      expect(result.alarm).to.equal('alarm');
    });

    it('should not fire when a condition fails', () => {
      const result = getAlarmState(nobodyHome, {
        ...states(['motion_1']),
        'zone.home': home('2'),
      });
      expect(result).to.deep.equal(NO_ALARM);
    });

    it('should not fire when the condition entity is missing', () => {
      expect(getAlarmState(nobodyHome, states(['motion_1']))).to.deep.equal(
        NO_ALARM,
      );
    });

    it('should not fire when conditions match but no trigger does', () => {
      const result = getAlarmState(nobodyHome, {
        ...states([], ['motion_1']),
        'zone.home': home('0'),
      });
      expect(result).to.deep.equal(NO_ALARM);
    });

    it('should require every condition (AND)', () => {
      const config: Config = {
        area: 'office',
        alarms: [
          {
            entities: [motion],
            conditions: [
              { entity: 'binary_sensor.away' },
              { entity: 'sensor.lux', threshold: 10, operator: 'lt' },
            ],
          },
        ],
      };
      const base = { ...states(['motion_1', 'away']) };

      expect(
        getAlarmState(config, {
          ...base,
          'sensor.lux': s('sensor', 'lux', '5'),
        }).alarm,
      ).to.equal('alarm');
      expect(
        getAlarmState(config, {
          ...base,
          'sensor.lux': s('sensor', 'lux', '50'),
        }),
      ).to.deep.equal(NO_ALARM);
    });

    it('should treat a condition with only an entity as "is active"', () => {
      const config: Config = {
        area: 'office',
        alarms: [
          {
            entities: [motion],
            conditions: [{ entity: 'binary_sensor.away' }],
          },
        ],
      };

      expect(
        getAlarmState(config, states(['motion_1', 'away'])).alarm,
      ).to.equal('alarm');
      expect(
        getAlarmState(config, states(['motion_1'], ['away'])),
      ).to.deep.equal(NO_ALARM);
    });

    it('should support attribute and ne in conditions', () => {
      const config: Config = {
        area: 'office',
        alarms: [
          {
            entities: [motion],
            conditions: [
              {
                entity: 'alarm_control_panel.house',
                attribute: 'mode',
                state: 'disarmed',
                operator: 'ne',
              },
            ],
          },
        ],
      };
      const panel = (mode: string) => ({
        ...states(['motion_1']),
        'alarm_control_panel.house': s('alarm_control_panel', 'house', 'x', {
          mode,
        }),
      });

      expect(getAlarmState(config, panel('armed_away')).alarm).to.equal(
        'alarm',
      );
      expect(getAlarmState(config, panel('disarmed'))).to.deep.equal(NO_ALARM);
    });

    it('should let a lower alarm win when a higher one is held back', () => {
      const config: Config = {
        area: 'office',
        alarms: [
          { ...nobodyHome.alarms![0]!, type: 'smoke' },
          { type: 'occupancy', entities: [motion] },
        ],
      };
      const result = getAlarmState(config, {
        ...states(['motion_1']),
        'zone.home': home('1'),
      });

      expect(result.alarm).to.equal('occupied');
    });

    it('should subscribe to condition entities', () => {
      expect(getAlarmEntityIds(nobodyHome)).to.deep.equal([
        motion,
        'zone.home',
      ]);
    });

    it('should ignore conditions with no entity', () => {
      const config = {
        area: 'office',
        alarms: [{ entities: [motion], conditions: [{ state: 'on' }] }],
      } as unknown as Config;

      expect(getAlarmEntityIds(config)).to.deep.equal([motion]);
      expect(getAlarmState(config, states(['motion_1']))).to.deep.equal(
        NO_ALARM,
      );
    });
  });

  describe('alarm icon and tap action', () => {
    const front = 'binary_sensor.front_door';
    const back = 'binary_sensor.back_door';
    const doors = (open: string[]) =>
      states(
        open.map((id) => id.replace('binary_sensor.', '')),
        [front, back]
          .filter((id) => !open.includes(id))
          .map((id) => id.replace('binary_sensor.', '')),
      );
    const config = (entry: Partial<AlarmEntry>): Config => ({
      area: 'office',
      alarms: [{ type: 'opening', entities: [front, back], ...entry }],
    });

    it('should report the entity that fired', () => {
      expect(getAlarmState(config({}), doors([back])).entity).to.equal(back);
      expect(getAlarmState(config({}), doors([front, back])).entity).to.equal(
        front,
      );
    });

    it('should leave out icon and tap action when not configured', () => {
      const result = getAlarmState(config({}), doors([front]));

      expect(result).to.not.have.property('icon');
      expect(result).to.not.have.property('tap_action');
      expect(getAlarmRoomIcon(result)).to.be.undefined;
    });

    it('should carry the alarm icon', () => {
      const result = getAlarmState(
        config({ icon: 'mdi:door-open' }),
        doors([back]),
      );

      expect(result.icon).to.equal('mdi:door-open');
      expect(getAlarmRoomIcon(result)).to.deep.equal({ icon: 'mdi:door-open' });
    });

    it('should point more-info at the entity that fired', () => {
      const result = getAlarmState(
        config({ tap_action: { action: 'more-info' } }),
        doors([back]),
      );

      expect(result.tap_action).to.deep.equal({
        action: 'more-info',
        entity: back,
      });
    });

    it('should keep a more-info entity that was named', () => {
      const tap_action = {
        action: 'more-info',
        entity: 'alarm_control_panel.house',
      } as AlarmEntry['tap_action'];
      const result = getAlarmState(config({ tap_action }), doors([front]));

      expect(result.tap_action).to.deep.equal(tap_action);
    });

    it('should flag a full-card alarm', () => {
      expect(
        getAlarmState(config({ full_card: true }), doors([front])).full_card,
      ).to.equal(true);
      expect(getAlarmState(config({}), doors([front]))).to.not.have.property(
        'full_card',
      );
      expect(
        getAlarmState(config({ full_card: false }), doors([front])),
      ).to.not.have.property('full_card');
    });

    it('should not keep full card as room icon state', () => {
      const result = getAlarmState(config({ full_card: true }), doors([front]));
      expect(getAlarmRoomIcon(result)).to.be.undefined;
    });

    it('should use other actions as written', () => {
      const tap_action = {
        action: 'navigate',
        navigation_path: '/doors',
      } as const;
      const result = getAlarmState(config({ tap_action }), doors([front]));

      expect(result.tap_action).to.deep.equal(tap_action);
      expect(getAlarmRoomIcon(result)).to.deep.equal({ tap_action });
    });

    describe('applyAlarmToRoomEntity', () => {
      const room = {
        config: {
          entity_id: 'light.office',
          icon: 'mdi:desk',
          tap_action: { action: 'toggle' as const },
          hold_action: { action: 'more-info' as const },
        },
        state: createStateEntity('light', 'office', 'on'),
      };

      it('should return the room entity unchanged without an alarm', () => {
        expect(applyAlarmToRoomEntity(room, undefined)).to.equal(room);
      });

      it('should swap only what the alarm sets', () => {
        const result = applyAlarmToRoomEntity(room, { icon: 'mdi:door-open' });

        expect(result.config).to.deep.equal({
          ...room.config,
          icon: 'mdi:door-open',
        });
        expect(result.state).to.equal(room.state);
        expect(room.config.icon).to.equal('mdi:desk');
      });

      it('should swap the tap action and keep the others', () => {
        const tap_action = {
          action: 'more-info',
          entity: front,
        } as AlarmEntry['tap_action'];
        const result = applyAlarmToRoomEntity(room, { tap_action });

        expect(result.config.tap_action).to.deep.equal(tap_action);
        expect(result.config.hold_action).to.deep.equal({
          action: 'more-info',
        });
        expect(result.config.icon).to.equal('mdi:desk');
      });
    });
  });
});
