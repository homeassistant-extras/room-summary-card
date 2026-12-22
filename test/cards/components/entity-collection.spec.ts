import { EntityCollection } from '@cards/components/entity-collection/entity-collection';
import { styles } from '@cards/components/entity-collection/styles';
import * as iconEntitiesModule from '@delegates/entities/icon-entities';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import * as iconModule from '@html/icon';
import { fixture } from '@open-wc/testing-helpers';
import { createStateEntity as s } from '@test/test-helpers';
import * as styleConverterModule from '@theme/util/style-converter';
import type { Config } from '@type/config';
import type { EntityConfig } from '@type/config/entity';
import type { EntityInformation, EntityState } from '@type/room';
import { expect } from 'chai';
import { html, nothing, type TemplateResult } from 'lit';
import { stub } from 'sinon';

if (!customElements.get('entity-collection')) {
  customElements.define('entity-collection', EntityCollection);
}

describe('entity-collection.ts', () => {
  let element: EntityCollection;
  let mockHass: HomeAssistant;
  let getIconEntitiesStub: sinon.SinonStub;
  let renderRoomIconStub: sinon.SinonStub;
  let stylesToHostCssStub: sinon.SinonStub;

  const mockEntityStates: EntityState[] = [
    s('light', 'living_room', 'on', { friendly_name: 'Living Room Light' }),
    s('switch', 'living_room_fan', 'off', {
      friendly_name: 'Living Room Fan',
    }),
    s('sensor', 'temperature', '72', {
      friendly_name: 'Temperature',
      unit_of_measurement: '°F',
    }),
  ];

  const mockEntityConfigs: EntityConfig[] = [
    { entity_id: 'light.living_room' },
    { entity_id: 'switch.living_room_fan' },
    { entity_id: 'sensor.temperature' },
  ] as EntityConfig[];

  const mockEntities: EntityInformation[] = [
    {
      config: mockEntityConfigs[0]!,
      state: mockEntityStates[0],
    },
    {
      config: mockEntityConfigs[1]!,
      state: mockEntityStates[1],
    },
    {
      config: mockEntityConfigs[2]!,
      state: mockEntityStates[2],
    },
  ];

  beforeEach(() => {
    getIconEntitiesStub = stub(iconEntitiesModule, 'getIconEntities').returns(
      mockEntities,
    );
    renderRoomIconStub = stub(iconModule, 'renderRoomIcon').returns(
      html`<room-state-icon></room-state-icon>`,
    );
    stylesToHostCssStub = stub(styleConverterModule, 'stylesToHostCss').returns(
      html`<style>
        :host {
          display: grid;
        }
      </style>`,
    );

    mockHass = {
      states: {
        'light.living_room': mockEntityStates[0],
        'switch.living_room_fan': mockEntityStates[1],
        'sensor.temperature': mockEntityStates[2],
      },
      formatEntityState: () => 'formatted state',
    } as any as HomeAssistant;

    element = new EntityCollection();
    element.config = {
      area: 'living_room',
      entities: ['light.living_room', 'switch.living_room_fan'],
    } as Config;
  });

  afterEach(() => {
    getIconEntitiesStub.restore();
    renderRoomIconStub.restore();
    stylesToHostCssStub.restore();
  });

  describe('hass property setter', () => {
    it('should set internal hass and update entities', () => {
      element.hass = mockHass;

      expect(element['_hass']).to.equal(mockHass);
      expect(getIconEntitiesStub.calledWith(mockHass, element.config)).to.be
        .true;
      expect(element['_entities']).to.deep.equal(mockEntities);
    });

    it('should not update entities if they have not changed', () => {
      // Set initial entities
      element.hass = mockHass;
      const initialEntities = element['_entities'];

      // Reset stub call count
      getIconEntitiesStub.resetHistory();

      // Set hass again with same entities
      element.hass = mockHass;

      expect(getIconEntitiesStub.calledWith(mockHass, element.config)).to.be
        .true;
      expect(element['_entities']).to.equal(initialEntities);
    });

    it('should update entities when they change', () => {
      // Set initial entities
      element.hass = mockHass;

      // Create new entities array
      const newEntities: EntityInformation[] = [
        {
          config: { entity_id: 'light.bedroom' } as EntityConfig,
          state: s('light', 'bedroom', 'off', {
            friendly_name: 'Bedroom Light',
          }),
        },
      ];

      getIconEntitiesStub.returns(newEntities);

      // Set hass again with different entities
      element.hass = mockHass;

      expect(element['_entities']).to.deep.equal(newEntities);
    });
  });

  describe('render', () => {
    beforeEach(() => {
      element.hass = mockHass;
    });

    it('should render nothing when hass is not set', () => {
      element['_hass'] = undefined as any;
      expect(element.render()).to.equal(nothing);
    });

    it('should render nothing when entities are not set', () => {
      element['_entities'] = undefined as any;
      expect(element.render()).to.equal(nothing);
    });

    it('should render entities when both hass and entities are available', () => {
      const result = element.render() as TemplateResult;
      expect(result).to.not.equal(nothing);

      // Verify stylesToHostCss is called
      expect(stylesToHostCssStub.called).to.be.true;

      // Verify renderRoomIcon is called for each entity
      expect(renderRoomIconStub.callCount).to.equal(mockEntities.length);

      // Verify each entity is rendered with correct parameters
      mockEntities.forEach((entity, index) => {
        const call = renderRoomIconStub.getCall(index);
        expect(call.args[0]).to.equal(mockHass); // hass instance
        expect(call.args[1]).to.equal(entity); // entity
        expect(call.args[2]).to.equal(element.config); // config
      });
    });

    it('should call stylesToHostCss with config styles', async () => {
      element.config = {
        styles: { entities: { 'grid-template-columns': 'repeat(3, 1fr)' } },
      } as any as Config;

      await fixture(element.render() as TemplateResult);

      expect(
        stylesToHostCssStub.calledWith({
          'grid-template-columns': 'repeat(3, 1fr)',
        }),
      ).to.be.true;
    });

    it('should handle config without styles', async () => {
      element.config = { area: 'living_room' } as Config;

      await fixture(element.render() as TemplateResult);

      expect(stylesToHostCssStub.calledWith(undefined)).to.be.true;
    });

    it('should render empty array when no entities', () => {
      element['_entities'] = [];

      const result = element.render() as TemplateResult;
      expect(result).to.not.equal(nothing);

      // Should still call stylesToHostCss
      expect(stylesToHostCssStub.called).to.be.true;
      // But renderRoomIcon should not be called
      expect(renderRoomIconStub.called).to.be.false;
    });
  });

  describe('integration with getIconEntities', () => {
    it('should pass correct parameters to getIconEntities', () => {
      const customConfig = {
        area: 'bedroom',
        entities: ['light.bedroom'],
        entity_types: ['light', 'switch'],
      } as Config;
      element.config = customConfig;

      element.hass = mockHass;

      expect(getIconEntitiesStub.calledWith(mockHass, customConfig)).to.be.true;
    });

    it('should handle empty entities from getIconEntities', () => {
      getIconEntitiesStub.returns([]);

      element.hass = mockHass;

      expect(element['_entities']).to.deep.equal([]);
    });
  });

  describe('wrap layout', () => {
    it('should expose the entity count as a host CSS variable', () => {
      element.hass = mockHass;

      expect(element.style.getPropertyValue('--entity-count')).to.equal(
        `${mockEntities.length}`,
      );
    });

    it('should update the entity count variable when entities change', () => {
      element.hass = mockHass;

      const newEntities: EntityInformation[] = [
        {
          config: { entity_id: 'light.bedroom' } as EntityConfig,
          state: s('light', 'bedroom', 'off', {
            friendly_name: 'Bedroom Light',
          }),
        },
      ];
      getIconEntitiesStub.returns(newEntities);
      element.hass = mockHass;

      expect(element.style.getPropertyValue('--entity-count')).to.equal('1');
      expect(
        element.style.getPropertyValue('--entity-columns-fallback'),
      ).to.equal('1');
    });

    it('should precompute fallback columns for browsers without CSS round()', () => {
      getIconEntitiesStub.returns(
        Array.from({ length: 5 }, (_, i) => ({
          config: { entity_id: `light.l${i}` } as EntityConfig,
          state: s('light', `l${i}`, 'on'),
        })),
      );
      element.hass = mockHass;

      expect(
        element.style.getPropertyValue('--entity-columns-fallback'),
      ).to.equal('2');
    });

    it('should give a mode select one slot per mode, capped at a column, and render it in place of the icon', async () => {
      getIconEntitiesStub.returns([
        mockEntities[0]!,
        {
          config: { entity_id: 'climate.living_room', mode_select: true },
          state: s('climate', 'living_room', 'cool', {
            hvac_modes: ['heat', 'cool', 'heat_cool', 'off'],
          }),
        },
      ]);
      element.config = {
        ...element.config,
        styles: { entities: { '--user-entities-wrap': '3' } },
      } as Config;
      element.hass = mockHass;

      // 1 icon + 4 modes capped to the 3-row column
      expect(element.style.getPropertyValue('--entity-count')).to.equal('4');
      expect(
        element.style.getPropertyValue('--entity-columns-fallback'),
      ).to.equal('2');

      const el = await fixture(html`<div>${element.render()}</div>`);
      const select = el.querySelector('ha-control-select') as HTMLElement;
      expect(select.style.gridRow).to.equal('span 3');
      expect(renderRoomIconStub.calledOnce).to.be.true;
    });

    it('should give a menu mode select a single slot', async () => {
      getIconEntitiesStub.returns([
        {
          config: {
            entity_id: 'climate.living_room',
            mode_select: { style: 'menu' },
          },
          state: s('climate', 'living_room', 'cool', {
            hvac_modes: ['heat', 'cool', 'off'],
          }),
        },
      ]);
      element.hass = mockHass;

      expect(element.style.getPropertyValue('--entity-count')).to.equal('1');
      const el = await fixture(html`<div>${element.render()}</div>`);
      expect(el.querySelector('ha-dropdown room-state-icon')).to.exist;
      expect(el.querySelector('ha-control-select')).to.not.exist;
    });

    it('should gate round() behind @supports with a fallback', () => {
      const cssText = styles.cssText;

      expect(cssText).to.include(
        '--entity-columns: var(--entity-columns-fallback, 1)',
      );
      expect(cssText).to.include(
        '@supports (width: calc(round(up, 1.5) * 1px))',
      );
    });

    it('should derive strip width from entity columns in CSS', () => {
      const cssText = styles.cssText;

      expect(cssText).to.include('--entity-columns');
      expect(cssText).to.include('grid-auto-flow: column');
      expect(cssText).to.include('grid-auto-columns: 1fr');
      expect(cssText).to.include(
        'aspect-ratio: calc(0.23 * var(--entity-columns)) / 1',
      );
      expect(cssText).to.include('var(--user-entities-wrap, 4)');
      expect(cssText).to.include('var(--user-entities-max-columns, 99)');
      expect(cssText).to.include('var(--user-entity-column-width)');
      expect(cssText).to.include('justify-self: end');
      expect(cssText).to.include('min-width: 0');
    });

    it('should wrap columns leftward via rtl grid with ltr content', () => {
      const cssText = styles.cssText;

      expect(cssText).to.include('direction: rtl');
      expect(cssText).to.include('direction: ltr');
    });
  });

  describe('deep equality check', () => {
    it('should not trigger update when entities are deeply equal', () => {
      // Set initial entities
      element.hass = mockHass;
      const updateSpy = stub(element, 'requestUpdate');

      // Create a new array with same content (different reference)
      const sameEntities: EntityInformation[] = mockEntities.map((entity) => ({
        config: { ...entity.config },
        state: entity.state ? { ...entity.state } : undefined,
      }));
      getIconEntitiesStub.returns(sameEntities);

      // Set hass again
      element.hass = mockHass;

      // Should not have triggered an update since entities are deeply equal
      expect(element['_entities']).to.not.equal(sameEntities); // Different reference
      expect(element['_entities']).to.deep.equal(mockEntities); // Same content

      updateSpy.restore();
    });
  });

  describe('styles', () => {
    it('should return entityStyles', () => {
      expect(EntityCollection.styles).to.equal(styles);
    });
  });
});
