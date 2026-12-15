import {
  RoomSummaryAlarmsRowEditor,
  toAlarmEntry,
  toFormData,
} from '@cards/components/editor/alarms-row-editor';
import * as fireEventModule from '@homeassistant-extras/hass/common/dom/fire_event';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { fixture } from '@open-wc/testing-helpers';
import type { AlarmEntry } from '@type/config';
import { expect } from 'chai';
import { html, nothing } from 'lit';
import { stub, type SinonStub } from 'sinon';

if (!customElements.get('room-summary-alarms-row-editor')) {
  customElements.define(
    'room-summary-alarms-row-editor',
    RoomSummaryAlarmsRowEditor,
  );
}

const smoke: AlarmEntry = {
  type: 'smoke',
  entities: ['binary_sensor.smoke'],
};
const door: AlarmEntry = {
  type: 'opening',
  entities: ['binary_sensor.door'],
};
const custom: AlarmEntry = {
  entities: ['input_boolean.movie'],
  color: 'purple',
};

describe('alarms-row-editor.ts', () => {
  let element: RoomSummaryAlarmsRowEditor;
  let fireEventStub: SinonStub;

  /** The list the editor last announced. */
  const fired = (): AlarmEntry[] => fireEventStub.lastCall.args[2].value;

  beforeEach(() => {
    fireEventStub = stub(fireEventModule, 'fireEvent');
    element = new RoomSummaryAlarmsRowEditor();
    element.hass = {
      localize: (key: string) => key,
      states: {
        'binary_sensor.door': {
          entity_id: 'binary_sensor.door',
          state: 'off',
          attributes: { friendly_name: 'Office Door' },
        },
      },
    } as any as HomeAssistant;
    element.alarms = [smoke, door, custom];
  });

  afterEach(() => {
    fireEventStub.restore();
  });

  describe('toAlarmEntry', () => {
    describe('conditions', () => {
      const condition = { entity: 'zone.home', state: '0' };

      it('should keep a list of conditions', () => {
        expect(
          toAlarmEntry({ entities: [], conditions: [condition] }),
        ).to.deep.equal({ entities: [], conditions: [condition] });
      });

      it('should wrap one condition written without a list dash', () => {
        expect(
          toAlarmEntry({ entities: [], conditions: condition }),
        ).to.deep.equal({ entities: [], conditions: [condition] });
      });

      it('should drop empty or blank conditions', () => {
        for (const conditions of [[], {}, [{}], [null], 'text']) {
          expect(toAlarmEntry({ entities: [], conditions })).to.deep.equal({
            entities: [],
          });
        }
      });
    });

    it('should drop the custom type placeholder', () => {
      expect(
        toAlarmEntry({ type: 'custom', entities: ['input_boolean.x'] }),
      ).to.deep.equal({ entities: ['input_boolean.x'] });
    });

    it('should keep a preset type', () => {
      expect(toAlarmEntry({ type: 'gas', entities: [] })).to.deep.equal({
        type: 'gas',
        entities: [],
      });
    });

    it('should drop cleared fields but always keep entities', () => {
      expect(
        toAlarmEntry({
          type: 'opening',
          entities: [],
          color: '',
          icon_color: undefined,
          card_border_color: null,
          options: [],
        }),
      ).to.deep.equal({ type: 'opening', entities: [] });
    });

    it('should add entities when the form leaves them out', () => {
      expect(toAlarmEntry({ type: 'smoke' })).to.deep.equal({
        type: 'smoke',
        entities: [],
      });
    });

    it('should keep colors and options', () => {
      const entry = {
        type: 'occupancy',
        entities: ['binary_sensor.motion'],
        color: 'teal',
        card_border_color: '#00E676',
        icon_color: 'red',
        options: ['disable_icon_animation'],
      };

      expect(toAlarmEntry(entry)).to.deep.equal(entry);
    });
  });

  describe('state field', () => {
    it('should save a single state as a plain value', () => {
      expect(toAlarmEntry({ entities: [], state: ['heating'] }).state).to.equal(
        'heating',
      );
    });

    it('should keep several states as a list', () => {
      expect(
        toAlarmEntry({ entities: [], state: ['open', 'unlocked'] }).state,
      ).to.deep.equal(['open', 'unlocked']);
    });

    it('should drop a cleared state', () => {
      expect(toAlarmEntry({ entities: [], state: [] })).to.not.have.property(
        'state',
      );
    });

    it('should keep a threshold of zero', () => {
      expect(toAlarmEntry({ entities: [], threshold: 0 }).threshold).to.equal(
        0,
      );
    });

    it('should give the form state as a list', () => {
      expect(
        toFormData({ entities: [], state: 'heating' }).state,
      ).to.deep.equal(['heating']);
      expect(
        toFormData({ entities: [], state: ['a', 'b'] }).state,
      ).to.deep.equal(['a', 'b']);
      expect(toFormData({ entities: [] })).to.not.have.property('state');
    });

    it('should give the form custom as the type of an alarm without one', () => {
      expect(toFormData({ entities: [] }).type).to.equal('custom');
      expect(toFormData(smoke).type).to.equal('smoke');
    });
  });

  describe('adding and removing', () => {
    it('should append an empty alarm and open it', () => {
      element['_addAlarm']();

      expect(fireEventStub.lastCall.args[1]).to.equal(
        'alarm-entries-value-changed',
      );
      expect(fired()).to.deep.equal([smoke, door, custom, { entities: [] }]);
      expect(element['_expanded'].has(3)).to.be.true;
    });

    it('should start a list when there are no alarms yet', () => {
      element.alarms = undefined;
      element['_addAlarm']();

      expect(fired()).to.deep.equal([{ entities: [] }]);
    });

    it('should remove an alarm and shift the open rows after it', () => {
      element['_expanded'] = new Set([0, 2]);
      element['_removeAlarm'](1);

      expect(fired()).to.deep.equal([smoke, custom]);
      expect([...element['_expanded']].sort()).to.deep.equal([0, 1]);
    });

    it('should forget the removed row being open', () => {
      element['_expanded'] = new Set([1]);
      element['_removeAlarm'](1);

      expect(element['_expanded'].size).to.equal(0);
    });
  });

  describe('editing', () => {
    it('should replace only the edited alarm', () => {
      const ev = new CustomEvent('value-changed', {
        detail: { value: { ...door, type: 'opening', color: 'pink' } },
      });
      element['_alarmChanged'](1, ev);

      expect(fired()).to.deep.equal([
        smoke,
        { ...door, color: 'pink' },
        custom,
      ]);
    });

    it('should turn a preset into a custom alarm', () => {
      const ev = new CustomEvent('value-changed', {
        detail: { value: { ...door, type: 'custom' } },
      });
      element['_alarmChanged'](1, ev);

      expect(fired()[1]).to.deep.equal({ entities: ['binary_sensor.door'] });
    });

    it('should not mutate the alarms it was given', () => {
      const alarms = [smoke, door];
      element.alarms = alarms;
      element['_alarmChanged'](
        0,
        new CustomEvent('value-changed', {
          detail: { value: { ...smoke, color: 'red' } },
        }),
      );

      expect(alarms).to.deep.equal([smoke, door]);
    });
  });

  describe('reordering', () => {
    const move = (oldIndex: number, newIndex: number) =>
      element['_alarmMoved'](
        new CustomEvent('item-moved', { detail: { oldIndex, newIndex } }),
      );

    it('should move an alarm down', () => {
      move(0, 2);
      expect(fired()).to.deep.equal([door, custom, smoke]);
    });

    it('should move an alarm up', () => {
      move(2, 0);
      expect(fired()).to.deep.equal([custom, smoke, door]);
    });

    it('should keep open rows open after they move', () => {
      element['_expanded'] = new Set([0]);
      move(0, 2);

      expect([...element['_expanded']]).to.deep.equal([2]);
    });

    it('should keep other open rows on their alarm', () => {
      element['_expanded'] = new Set([1]);
      move(0, 2);

      // `door` moved from index 1 to index 0
      expect([...element['_expanded']]).to.deep.equal([0]);
    });

    it('should ignore a move from an index that does not exist', () => {
      move(5, 0);
      expect(fireEventStub.called).to.be.false;
    });
  });

  describe('row header', () => {
    it('should title presets with their type and entity names', () => {
      expect(element['_title'](door)).to.equal('Door / Window: Office Door');
    });

    it('should fall back to the entity id without a friendly name', () => {
      expect(element['_title'](smoke)).to.equal('Smoke: binary_sensor.smoke');
    });

    it('should title an alarm without a preset as custom', () => {
      expect(element['_title']({ entities: [] })).to.equal('Custom');
      expect(
        element['_title']({ type: 'window' as any, entities: [] }),
      ).to.equal('Custom');
    });

    it('should show the alarm icon in the header when one is set', async () => {
      element.alarms = [{ ...smoke, icon: 'mdi:fire' }];
      const el = await fixture(html`<div>${element.render()}</div>`);

      expect((el.querySelector('.alarm-icon') as any).icon).to.equal(
        'mdi:fire',
      );
    });

    it('should color the icon like the card border', () => {
      expect(element['_color'](smoke)).to.equal('var(--error-color)');
      expect(element['_color'](custom)).to.equal('var(--purple-color)');
      expect(element['_color']({ entities: [] })).to.equal(
        'var(--primary-color)',
      );
      expect(
        element['_color']({ ...door, color: 'pink', card_border_color: 'red' }),
      ).to.equal('var(--red-color)');
    });
  });

  describe('render', () => {
    it('should render nothing without hass', () => {
      element.hass = undefined;
      expect(element.render()).to.equal(nothing);
    });

    it('should render one sortable row per alarm, in order', async () => {
      const el = await fixture(html`<div>${element.render()}</div>`);
      const rows = el.querySelectorAll('ha-sortable .alarm');

      expect(rows.length).to.equal(3);
      expect(rows[1]!.querySelector('.alarm-title')!.textContent).to.equal(
        'Door / Window: Office Door',
      );
    });

    it('should render an add button below the list', async () => {
      const el = await fixture(html`<div>${element.render()}</div>`);
      const button = el.querySelector('ha-sortable + .add-alarm');

      expect(button).to.exist;
      expect(button!.textContent!.trim()).to.equal('Add Alarm');
    });

    it('should give the form the custom placeholder for an alarm without a type', async () => {
      const el = await fixture(html`<div>${element.render()}</div>`);
      const forms = el.querySelectorAll('ha-form');

      expect((forms[0] as any).data.type).to.equal('smoke');
      expect((forms[2] as any).data.type).to.equal('custom');
    });

    it('should open the rows marked expanded', async () => {
      element['_expanded'] = new Set([2]);
      const el = await fixture(html`<div>${element.render()}</div>`);
      const panels = el.querySelectorAll('ha-expansion-panel');

      expect((panels[0] as any).expanded).to.be.false;
      expect((panels[2] as any).expanded).to.be.true;
    });
  });
});
