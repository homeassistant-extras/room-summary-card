import { RoomSummaryCard } from '@cards/card';
import { EntityCollection } from '@cards/components/entity-collection/entity-collection';
import { EntitySlider } from '@cards/components/entity-slider/entity-slider';
import { RoomStateIcon } from '@cards/components/room-state-icon/room-state-icon';
import * as actionHandlerModule from '@delegates/action-handler-delegate';
import { NO_ALARM } from '@delegates/checks/alarm';
import * as setupCardModule from '@delegates/utils/setup-card';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import * as renderHorizontalSliderModule from '@html/render-horizontal-slider';
import { fixture } from '@open-wc/testing-helpers';
import { createStateEntity as e, createState as s } from '@test/test-helpers';
import * as cardStylesModule from '@theme/render/card-styles';
import { styles } from '@theme/styles';
import type { AlarmState } from '@type/alarm';
import { expect } from 'chai';
import { nothing, type TemplateResult } from 'lit';
import { spy, stub } from 'sinon';

for (const [tag, Ctor] of [
  ['room-summary-card', RoomSummaryCard],
  ['room-state-icon', RoomStateIcon],
  ['entity-slider', EntitySlider],
  ['entity-collection', EntityCollection],
] as const) {
  if (!customElements.get(tag)) {
    customElements.define(tag, Ctor);
  }
}

/** Capture before any sinon stub replaces the module export. */
const renderCardStylesOriginal = cardStylesModule.renderCardStyles;

describe('card.ts', () => {
  let card: RoomSummaryCard;
  let mockHass: HomeAssistant;
  let actionHandlerStub: sinon.SinonStub;
  let getRoomPropertiesStub: sinon.SinonStub;
  let renderCardStylesStub: sinon.SinonStub;
  let renderHorizontalSliderStub: sinon.SinonStub;

  beforeEach(() => {
    renderCardStylesStub = stub(cardStylesModule, 'renderCardStyles').callsFake(
      (...args: Parameters<typeof renderCardStylesOriginal>) =>
        renderCardStylesOriginal(...args),
    );
    renderHorizontalSliderStub = stub(
      renderHorizontalSliderModule,
      'renderHorizontalSlider',
    );
    actionHandlerStub = stub(actionHandlerModule, 'actionHandler').returns({
      bind: () => {},
      handleAction: () => {},
    });
    getRoomPropertiesStub = stub(setupCardModule, 'getRoomProperties').returns({
      roomInfo: { area_name: 'Living Room' },
      roomEntity: {
        config: { entity_id: 'light.test' },
        state: e('light', 'test', 'on', {}),
      },
      sensors: {
        individual: [],
        averaged: [],
        problemSensors: [],
        lightEntities: [],
        ambientLightEntities: [],
        thresholdSensors: [],
      },
      isActive: true,
      isIconActive: true,
      thresholds: {
        hot: false,
        humid: false,
        hotColor: undefined,
        humidColor: undefined,
      },
      flags: {
        dark: true,
        frostedGlass: false,
      },
    });
    card = new RoomSummaryCard();
    mockHass = {
      states: {
        'light.living_room': s('light', 'living_room', 'on'),
        'switch.living_room_fan': s('switch', 'living_room_fan', 'off'),
      },
      devices: {
        device_1: { area_id: 'living_room' },
        device_2: { area_id: 'living_room' },
      },
      entities: {
        'light.living_room': {
          device_id: 'device_1',
          area_id: 'living_room',
          labels: [],
        },
        'switch.living_room_fan': {
          device_id: 'device_2',
          area_id: 'living_room',
          labels: [],
        },
      },
      areas: {
        living_room: { area_id: 'living_room', icon: '' },
        bedroom: { area_id: 'bedroom', icon: '' },
      },
      themes: { darkMode: true, theme: 'default' },
      formatEntityState: () => 'formatted state',
    } as any as HomeAssistant;
    card.setConfig({ area: 'living_room' });
    card.hass = mockHass;
  });

  afterEach(() => {
    renderCardStylesStub.restore();
    renderHorizontalSliderStub.restore();
    actionHandlerStub.restore();
    getRoomPropertiesStub.restore();
  });

  describe('setConfig', () => {
    it('should set the config', () => {
      const config = { area: 'living_room' };
      card.setConfig(config);
      expect(card['_config']).to.deep.equal(config);
    });
  });

  describe('hass property setter', () => {
    it('should update internal state and flags from getRoomProperties', () => {
      expect(card['_roomEntity']).to.exist;
      expect(card['_sensors']).to.exist;
      expect(card['_roomInformation']).to.exist;
      expect(card['dark']).to.be.true; // Since mockHass has darkMode: true
    });

    it('should update _hass when formatEntityState changes', () => {
      const newHass = {
        ...mockHass,
        formatEntityState: () => 'new formatted state',
      } as any as HomeAssistant;

      card.hass = newHass;
      expect(card['_hass']).to.equal(newHass);
    });

    it('should set _isActive based on getRoomProperties result', () => {
      // Test with isActive: true from mock
      expect(card['_isActive']).to.be.true;

      // Update mock to return isActive: false
      getRoomPropertiesStub.returns({
        roomInfo: { area_name: 'Living Room' },
        roomEntity: {
          config: { entity_id: 'light.test' },
          state: {
            entity_id: 'light.test',
            state: 'off',
            attributes: {},
            domain: 'light',
          },
        },
        sensors: {
          individual: [],
          averaged: [],
          problemSensors: [],
          lightEntities: [],
          thresholdSensors: [],
        },
        isActive: false,
        thresholds: {
          hot: false,
          humid: false,
          hotColor: undefined,
          humidColor: undefined,
        },
        flags: {
          dark: false,
          frostedGlass: false,
        },
      });

      card.hass = mockHass;
      expect(card['_isActive']).to.be.false;
    });

    it('should set frostedGlass property from getRoomProperties flags', () => {
      expect(card['frostedGlass']).to.equal(
        getRoomPropertiesStub.returnValues[0].flags.frostedGlass,
      );
    });

    it('should set iconOpacityPreset property from config', () => {
      card.setConfig({
        area: 'living_room',
        icon_opacity_preset: 'high_visibility',
      });
      card.hass = mockHass;
      expect(card['iconOpacityPreset']).to.equal('high_visibility');
    });

    it('should set iconOpacityPreset to undefined when not in config', () => {
      card.setConfig({
        area: 'living_room',
      });
      card.hass = mockHass;
      expect(card['iconOpacityPreset']).to.be.undefined;
    });
  });

  describe('alarm', () => {
    const occupied = {
      alarm: 'occupied' as const,
      vars: {
        ...NO_ALARM.vars,
        '--alarm-card-border': '3px solid var(--success-color)',
        '--alarm-icon-color': 'var(--success-color)',
      },
    };

    const announce = (detail: AlarmState) =>
      card['_handleAlarmChanged'](
        new CustomEvent('room-alarm-changed', { detail }),
      );

    it('should not compute an alarm in the hass setter', () => {
      expect(card.hasAttribute('alarm')).to.be.false;
      expect(card.style.getPropertyValue('--alarm-card-border')).to.equal('');
    });

    it('should render room-alarm with hass and config', async () => {
      const el = await fixture(card.render() as TemplateResult);
      const roomAlarm = el.querySelector('room-alarm') as any;

      expect(roomAlarm).to.exist;
      expect(roomAlarm.hass).to.equal(mockHass);
      expect(roomAlarm.config).to.equal(card['_config']);
    });

    it('should put the announced alarm and its vars on the host', () => {
      announce(occupied);

      expect(card.getAttribute('alarm')).to.equal('occupied');
      expect(card.style.getPropertyValue('--alarm-card-border')).to.equal(
        '3px solid var(--success-color)',
      );
      expect(card.style.getPropertyValue('--alarm-icon-color')).to.equal(
        'var(--success-color)',
      );
    });

    it('should clear the attribute and every var when the alarm clears', () => {
      announce(occupied);
      announce(NO_ALARM);

      expect(card.hasAttribute('alarm')).to.be.false;
      for (const name of Object.keys(NO_ALARM.vars)) {
        expect(card.style.getPropertyValue(name)).to.equal('');
      }
    });

    it('should drop vars the next alarm does not set', () => {
      announce(occupied);
      announce({
        alarm: 'smoke',
        vars: {
          ...NO_ALARM.vars,
          '--alarm-card-border': '3px solid var(--error-color)',
        },
      });

      expect(card.getAttribute('alarm')).to.equal('smoke');
      expect(card.style.getPropertyValue('--alarm-card-border')).to.equal(
        '3px solid var(--error-color)',
      );
      expect(card.style.getPropertyValue('--alarm-icon-color')).to.equal('');
    });

    it('should not re-render when the alarm changes', async () => {
      document.body.appendChild(card);
      try {
        await card.updateComplete;
        const renderSpy = spy(card, 'render');

        announce(occupied);
        await card.updateComplete;

        expect(card.isUpdatePending).to.be.false;
        expect(renderSpy.called).to.be.false;
        renderSpy.restore();
      } finally {
        card.remove();
      }
    });

    it('should set alarm-full-card while a full-card alarm fires', () => {
      announce({ ...occupied, full_card: true });
      expect(card.hasAttribute('alarm-full-card')).to.be.true;

      announce(occupied);
      expect(card.hasAttribute('alarm-full-card')).to.be.false;

      announce({ ...occupied, full_card: true });
      announce(NO_ALARM);
      expect(card.hasAttribute('alarm-full-card')).to.be.false;
    });

    it('should not re-render for a full-card alarm', async () => {
      document.body.appendChild(card);
      try {
        await card.updateComplete;
        announce({ ...occupied, full_card: true });
        expect(card.isUpdatePending).to.be.false;
      } finally {
        card.remove();
      }
    });

    describe('alarm icon and tap action', () => {
      const doorOpen: AlarmState = {
        alarm: 'opening',
        vars: NO_ALARM.vars,
        entity: 'binary_sensor.front_door',
        icon: 'mdi:door-open',
        tap_action: {
          action: 'more-info',
          entity: 'binary_sensor.front_door',
        } as AlarmState['tap_action'],
      };

      const roomIcon = async () => {
        const el = await fixture(card.render() as TemplateResult);
        return el.querySelector('room-state-icon') as any;
      };

      it('should show the alarm icon and tap action on the room icon', async () => {
        announce(doorOpen);
        const icon = await roomIcon();

        expect(icon.entity.config.icon).to.equal('mdi:door-open');
        expect(icon.entity.config.tap_action).to.deep.equal(
          doorOpen.tap_action,
        );
        expect(icon.entity.config.entity_id).to.equal(
          card['_roomEntity'].config.entity_id,
        );
      });

      it('should restore the room icon when the alarm clears', async () => {
        announce(doorOpen);
        announce(NO_ALARM);
        const icon = await roomIcon();

        expect(icon.entity).to.equal(card['_roomEntity']);
      });

      it('should leave the room icon alone for an alarm without them', async () => {
        announce(occupied);
        const icon = await roomIcon();

        expect(card['_alarmRoomIcon']).to.be.undefined;
        expect(icon.entity).to.equal(card['_roomEntity']);
      });

      it('should re-render only when the icon or tap action changes', async () => {
        document.body.appendChild(card);
        try {
          await card.updateComplete;
          announce(doorOpen);
          expect(card.isUpdatePending).to.be.true;
          await card.updateComplete;

          // Same icon and tap, different colors: no re-render.
          announce({ ...doorOpen, vars: occupied.vars });
          expect(card.isUpdatePending).to.be.false;
        } finally {
          card.remove();
        }
      });
    });

    it('should apply the alarm from a mounted room-alarm to the card', async () => {
      const hass = {
        ...mockHass,
        states: {
          ...mockHass.states,
          'binary_sensor.motion': s('binary_sensor', 'motion', 'on'),
        },
        connection: { subscribeMessage: stub().resolves(() => {}) },
        // A new formatter makes the card adopt this hass object.
        formatEntityState: () => 'alarm state',
      } as any as HomeAssistant;
      card.setConfig({
        area: 'living_room',
        occupancy: { entities: ['binary_sensor.motion'] },
      });
      card.hass = hass;

      document.body.appendChild(card);
      try {
        await card.updateComplete;
        const roomAlarm = card.shadowRoot!.querySelector('room-alarm') as any;
        await roomAlarm.updateComplete;

        expect(card.getAttribute('alarm')).to.equal('occupied');
        expect(card.style.getPropertyValue('--alarm-card-border')).to.equal(
          '3px solid var(--success-color)',
        );
      } finally {
        card.remove();
      }
    });
  });

  describe('styles', () => {
    it('should return expected styles', () => {
      expect(RoomSummaryCard.styles).to.deep.equal(styles);
    });
  });

  describe('rendering', () => {
    it('should render nothing if no hass', () => {
      (card as any)._hass = undefined;
      expect(card.render()).to.equal(nothing);
    });

    it('should render the basic card structure', async () => {
      const el = await fixture(card.render() as TemplateResult);
      expect(el.tagName).to.equal('HA-CARD');
      expect(el.querySelector('.grid')).to.exist;
      expect(el.querySelector('room-background-image')).to.exist;
    });

    it('should render problem entities correctly', async () => {
      card['_sensors'].problemSensors = [
        e('light', 'living_room', 'on', {}),
        e('sensor', 'humidity', '45', {}),
      ];
      const el = await fixture(card.render() as TemplateResult);
      const problemIndicator = el.querySelector('.status-entities')!;
      expect(problemIndicator).to.exist;
      expect(problemIndicator.textContent).to.equal('2');
    });

    it('should render room icon using room-state-icon component', async () => {
      const el = await fixture(card.render() as TemplateResult);
      const roomStateIcon = el.querySelector('room-state-icon');

      expect(roomStateIcon).to.exist;
      expect((roomStateIcon as any).isMainRoomEntity).to.be.true;
    });

    it('should render entity-slider when slider feature is enabled', async () => {
      card.setConfig({ area: 'living_room', features: ['slider'] });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      const entitySlider = el.querySelector('entity-slider');
      const entityCollection = el.querySelector('entity-collection');

      expect(entitySlider).to.exist;
      expect(entityCollection).to.not.exist;
    });

    it('should render entity-collection when slider feature is not enabled', async () => {
      card.setConfig({ area: 'living_room' });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      const entitySlider = el.querySelector('entity-slider');
      const entityCollection = el.querySelector('entity-collection');

      expect(entityCollection).to.exist;
      expect(entitySlider).to.not.exist;
    });

    it('should render card overlay when full_card_actions feature is enabled', async () => {
      card.setConfig({ area: 'living_room', features: ['full_card_actions'] });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      const overlay = el.querySelector('.card-overlay');

      expect(overlay).to.exist;
    });

    it('should not render card overlay when full_card_actions feature is not enabled', async () => {
      card.setConfig({ area: 'living_room' });
      card.hass = mockHass;
      const el = await fixture(card.render() as TemplateResult);
      const overlay = el.querySelector('.card-overlay');

      expect(overlay).to.not.exist;
    });

    it('should call renderHorizontalSlider with hass and config', () => {
      card.render();

      expect(renderHorizontalSliderStub.calledOnce).to.be.true;
      expect(renderHorizontalSliderStub.calledWith(mockHass, card['_config']))
        .to.be.true;
    });

    it('should pass isActive to room-background-image', async () => {
      const el = await fixture(card.render() as TemplateResult);
      const bg = el.querySelector('room-background-image') as any;
      expect(bg.isActive).to.equal(card['_isActive']);
    });
  });

  describe('getConfigElement()', () => {
    it('should return a room-summary-card-editor element', () => {
      const element = RoomSummaryCard.getConfigElement();
      expect(element.tagName.toLowerCase()).to.equal(
        'room-summary-card-editor',
      );
    });
  });

  describe('getStubConfig()', () => {
    it('should return first area with matching entities', async () => {
      const config = await RoomSummaryCard.getStubConfig(mockHass);
      expect(config.area).to.equal('living_room');
    });

    it('should return empty string if no areas have matching entities', async () => {
      const emptyHass = {
        ...mockHass,
        entities: {},
        areas: { kitchen: { area_id: 'kitchen', name: 'Kitchen' } },
      };
      const config = await RoomSummaryCard.getStubConfig(emptyHass as any);
      expect(config.area).to.equal('');
    });
  });
});
