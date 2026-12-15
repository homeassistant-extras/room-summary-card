import { RoomAlarm } from '@cards/components/room-alarm/room-alarm';
import { NO_ALARM } from '@delegates/checks/alarm';
import { getAlarmCssVars } from '@delegates/checks/occupancy';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { fixture } from '@open-wc/testing-helpers';
import { createState as s } from '@test/test-helpers';
import type { AlarmState } from '@type/alarm';
import type { Config } from '@type/config';
import { expect } from 'chai';
import { html } from 'lit';
import { stub } from 'sinon';

/**
 * Each test gets its own `connection`: the entity subscription manager is a
 * singleton per connection, so sharing one would leak listeners and cached
 * states between tests.
 */
const createHass = (states: Record<string, unknown> = {}): HomeAssistant =>
  ({
    states,
    connection: { subscribeMessage: stub().resolves(() => {}) },
  }) as any as HomeAssistant;

const config: Config = {
  area: 'office',
  occupancy: { entities: ['binary_sensor.motion'] },
  smoke: { entities: ['binary_sensor.smoke'] },
};

/** Mounts a room-alarm and records every alarm state it announces. */
const mount = async (hass: HomeAssistant, cardConfig: Config = config) => {
  const events: AlarmState[] = [];
  const el = await fixture<RoomAlarm>(
    html`<room-alarm
      .hass=${hass}
      .config=${cardConfig}
      @room-alarm-changed=${(ev: CustomEvent<AlarmState>) =>
        events.push(ev.detail)}
    ></room-alarm>`,
  );
  return { el, events };
};

describe('room-alarm.ts', () => {
  it('should be registered as a custom element', () => {
    expect(customElements.get('room-alarm')).to.equal(RoomAlarm);
  });

  it('should render nothing', async () => {
    const { el } = await mount(createHass());
    expect(el.shadowRoot!.querySelectorAll(':not(style)').length).to.equal(0);
  });

  it('should expose the config it was given', async () => {
    const { el } = await mount(createHass());
    expect(el.config).to.equal(config);
  });

  describe('subscriptions', () => {
    it('should subscribe to every configured alarm entity', async () => {
      const { el } = await mount(createHass());
      expect(el.entities).to.deep.equal([
        'binary_sensor.smoke',
        'binary_sensor.motion',
      ]);
    });

    it('should subscribe to nothing when no alarms are configured', async () => {
      const { el, events } = await mount(createHass(), { area: 'office' });
      expect(el.entities ?? []).to.deep.equal([]);
      expect(el.states).to.deep.equal({});
      expect(events).to.deep.equal([]);
    });

    it('should not touch subscriptions when the entity list is unchanged', async () => {
      const { el } = await mount(createHass());
      const entities = el.entities;

      el.config = { ...config, area_name: 'Office' };
      await el.updateComplete;

      expect(el.entities).to.equal(entities);
    });
  });

  describe('room-alarm-changed', () => {
    it('should announce the alarm already active when it connects', async () => {
      const hass = createHass({
        'binary_sensor.motion': s('binary_sensor', 'motion', 'on'),
        'binary_sensor.smoke': s('binary_sensor', 'smoke', 'off'),
      });
      const { events } = await mount(hass);

      expect(events).to.deep.equal([
        {
          alarm: 'occupied',
          vars: {
            ...NO_ALARM.vars,
            ...getAlarmCssVars(config.occupancy!, 'var(--success-color)'),
          },
          entity: 'binary_sensor.motion',
        },
      ]);
    });

    it('should stay quiet when nothing is active', async () => {
      const hass = createHass({
        'binary_sensor.motion': s('binary_sensor', 'motion', 'off'),
        'binary_sensor.smoke': s('binary_sensor', 'smoke', 'off'),
      });
      const { events } = await mount(hass);

      expect(events).to.deep.equal([]);
    });

    it('should announce a higher priority alarm taking over', async () => {
      const hass = createHass({
        'binary_sensor.motion': s('binary_sensor', 'motion', 'on'),
      });
      const { el, events } = await mount(hass);

      el.states = {
        ...el.states,
        'binary_sensor.smoke': s('binary_sensor', 'smoke', 'on'),
      };
      await el.updateComplete;

      expect(events.map((e) => e.alarm)).to.deep.equal(['occupied', 'smoke']);
    });

    it('should announce when the alarm clears', async () => {
      const hass = createHass({
        'binary_sensor.motion': s('binary_sensor', 'motion', 'on'),
      });
      const { el, events } = await mount(hass);

      el.states = {
        'binary_sensor.motion': s('binary_sensor', 'motion', 'off'),
      };
      await el.updateComplete;

      expect(events).to.deep.equal([
        {
          alarm: 'occupied',
          vars: {
            ...NO_ALARM.vars,
            ...getAlarmCssVars(config.occupancy!, 'var(--success-color)'),
          },
          entity: 'binary_sensor.motion',
        },
        NO_ALARM,
      ]);
    });

    it('should not announce again when the resolved alarm is unchanged', async () => {
      const hass = createHass({
        'binary_sensor.motion': s('binary_sensor', 'motion', 'on'),
      });
      const { el, events } = await mount(hass);

      // Same alarm, new state object (e.g. an attribute changed).
      el.states = {
        'binary_sensor.motion': s('binary_sensor', 'motion', 'on', {
          battery: 80,
        }),
      };
      await el.updateComplete;

      expect(events).to.have.lengthOf(1);
    });

    it('should not bubble out of the card', async () => {
      const hass = createHass({
        'binary_sensor.motion': s('binary_sensor', 'motion', 'on'),
      });
      const outside: Event[] = [];
      const listener = (ev: Event) => outside.push(ev);
      document.addEventListener('room-alarm-changed', listener);

      const { events } = await mount(hass);
      document.removeEventListener('room-alarm-changed', listener);

      expect(events).to.have.lengthOf(1);
      expect(outside).to.have.lengthOf(0);
    });
  });
});
