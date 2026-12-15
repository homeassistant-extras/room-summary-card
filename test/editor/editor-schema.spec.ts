import {
  areaEntities,
  deviceClasses,
  entityFeaturesSchema,
  getAlarmEntrySchema,
  getEntitiesStylesSchema,
  getMainSchemaRest,
  getSensorsSchema,
  getSensorsSchemaRest,
} from '@editor/editor-schema';
import * as sensorModule from '@homeassistant-extras/hass/data/sensor';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import * as localizeModule from '@localize/localize';
import { expect } from 'chai';
import { stub, type SinonStub } from 'sinon';

describe('editor-schema.ts', () => {
  let mockHass: HomeAssistant;
  let getSensorNumericDeviceClassesStub: SinonStub;
  let localizeStub: SinonStub;

  beforeEach(() => {
    mockHass = {
      states: {
        'sensor.living_room_temperature': {
          entity_id: 'sensor.living_room_temperature',
          state: '72',
          attributes: {
            device_class: 'temperature',
            unit_of_measurement: '°F',
          },
        },
        'sensor.living_room_humidity': {
          entity_id: 'sensor.living_room_humidity',
          state: '45',
          attributes: {
            device_class: 'humidity',
            unit_of_measurement: '%',
          },
        },
        'sensor.living_room_pressure': {
          entity_id: 'sensor.living_room_pressure',
          state: '1013',
          attributes: {
            device_class: 'pressure',
            unit_of_measurement: 'hPa',
          },
        },
        'light.living_room': {
          entity_id: 'light.living_room',
          state: 'on',
          attributes: {},
        },
      },
      entities: {
        'sensor.living_room_temperature': {
          entity_id: 'sensor.living_room_temperature',
          device_id: 'device_1',
          area_id: 'living_room',
          labels: [],
        },
        'sensor.living_room_humidity': {
          entity_id: 'sensor.living_room_humidity',
          device_id: 'device_2',
          area_id: 'living_room',
          labels: [],
        },
        'sensor.living_room_pressure': {
          entity_id: 'sensor.living_room_pressure',
          device_id: 'device_3',
          area_id: 'living_room',
          labels: [],
        },
        'light.living_room': {
          entity_id: 'light.living_room',
          device_id: 'device_4',
          area_id: 'living_room',
          labels: [],
        },
      },
      devices: {
        device_1: { area_id: 'living_room' },
        device_2: { area_id: 'living_room' },
        device_3: { area_id: 'living_room' },
        device_4: { area_id: 'living_room' },
      },
      areas: {
        living_room: {
          area_id: 'living_room',
          name: 'Living Room',
          icon: 'mdi:sofa',
        },
      },
      language: 'en',
    } as any as HomeAssistant;

    getSensorNumericDeviceClassesStub = stub(
      sensorModule,
      'getSensorNumericDeviceClasses',
    );
    getSensorNumericDeviceClassesStub.resolves({
      numeric_device_classes: [
        'temperature',
        'humidity',
        'pressure',
        'battery',
        'illuminance',
      ],
    });

    localizeStub = stub(localizeModule, 'localize').callsFake(
      (hass: HomeAssistant, key: string) => key,
    );
  });

  afterEach(() => {
    getSensorNumericDeviceClassesStub.restore();
    localizeStub.restore();
  });

  describe('areaEntities', () => {
    it('should return entity IDs for entities in the specified area', () => {
      const entities = areaEntities(mockHass, 'living_room');
      expect(entities).to.deep.equal([
        'sensor.living_room_temperature',
        'sensor.living_room_humidity',
        'sensor.living_room_pressure',
        'light.living_room',
      ]);
    });

    it('should return empty array when area has no entities', () => {
      const entities = areaEntities(mockHass, 'non_existent_area');
      expect(entities).to.deep.equal([]);
    });
  });

  describe('deviceClasses', () => {
    it('should return unique device classes for sensors in the area', async () => {
      const classes = await deviceClasses(mockHass, 'living_room');
      expect(classes).to.deep.equal(['temperature', 'humidity', 'pressure']);
    });

    it('should return empty array when area has no sensors', async () => {
      const classes = await deviceClasses(mockHass, 'non_existent_area');
      expect(classes).to.deep.equal([]);
    });
  });

  describe('getEntitiesStylesSchema', () => {
    it('should return schema array with entity styles grid and slider style', () => {
      const schema = getEntitiesStylesSchema(mockHass);

      expect(schema).to.be.an('array');
      expect(schema).to.have.lengthOf(2);
      expect(schema[0]).to.deep.equal({
        name: 'styles',
        label: 'editor.styles.css_styles',
        type: 'grid',
        column_min_width: '100%',
        schema: [
          {
            name: 'entities',
            label: 'editor.styles.entities_container_styles',
            required: false,
            selector: { object: {} },
          },
          {
            name: 'entity_icon',
            label: 'editor.styles.entity_icon_styles',
            required: false,
            selector: { object: {} },
          },
          {
            name: 'room_entity_icon',
            label: 'editor.styles.room_entity_icon_styles',
            required: false,
            selector: { object: {} },
          },
        ],
      });
      expect(schema[1]).to.deep.equal({
        name: 'slider_style',
        label: 'editor.slider.slider_style',
        required: false,
        selector: {
          select: {
            mode: 'dropdown',
            options: [
              {
                label: 'editor.slider.minimalist',
                value: 'minimalist',
              },
              {
                label: 'editor.slider.track',
                value: 'track',
              },
              {
                label: 'editor.slider.line',
                value: 'line',
              },
              {
                label: 'editor.slider.filled',
                value: 'filled',
              },
              {
                label: 'editor.slider.gradient',
                value: 'gradient',
              },
              {
                label: 'editor.slider.dual_rail',
                value: 'dual-rail',
              },
              {
                label: 'editor.slider.dots',
                value: 'dots',
              },
              {
                label: 'editor.slider.notched',
                value: 'notched',
              },
              {
                label: 'editor.slider.grid',
                value: 'grid',
              },
              {
                label: 'editor.slider.glow',
                value: 'glow',
              },
              {
                label: 'editor.slider.shadow_trail',
                value: 'shadow-trail',
              },
              {
                label: 'editor.slider.outlined',
                value: 'outlined',
              },
              {
                label: 'editor.slider.bar',
                value: 'bar',
              },
              {
                label: 'editor.slider.bar_filled',
                value: 'bar-filled',
              },
            ],
          },
        },
      });
    });
  });

  describe('getSensorsSchema', () => {
    it('should return schema with sensors, sensor classes, and sensor layout', () => {
      const entities = Object.keys(mockHass.entities);
      const sensorClasses = ['temperature', 'humidity', 'pressure'];
      const schema = getSensorsSchema(mockHass, sensorClasses, entities);

      expect(schema).to.deep.equal([
        {
          name: 'sensors',
          label: 'editor.sensor.individual_sensor_entities',
          required: false,
          selector: { entity: { multiple: true, include_entities: entities } },
        },
        {
          name: 'sensor_classes',
          label: 'editor.sensor.sensor_classes',
          selector: {
            select: {
              reorder: true,
              multiple: true,
              custom_value: true,
              options: sensorClasses,
            },
          },
        },
        {
          name: 'sensor_layout',
          label: 'editor.layout.sensor_layout',
          required: false,
          selector: {
            select: {
              mode: 'dropdown',
              options: [
                {
                  label: 'editor.layout.default_in_label_area',
                  value: 'default',
                },
                {
                  label: 'editor.layout.bottom',
                  value: 'bottom',
                },
                {
                  label: 'editor.layout.vertical_stack',
                  value: 'stacked',
                },
              ],
            },
          },
        },
      ]);
    });
  });

  describe('getSensorsSchemaRest', () => {
    it('should return schema with sensor classes, sensor layout, sensor styles, and sensor features', () => {
      const sensorClasses = ['temperature', 'humidity', 'pressure'];
      const schema = getSensorsSchemaRest(mockHass, sensorClasses);

      expect(schema).to.have.lengthOf(3);
      expect(schema[0]).to.deep.equal({
        name: 'sensor_classes',
        label: 'editor.sensor.sensor_classes',
        selector: {
          select: {
            reorder: true,
            multiple: true,
            custom_value: true,
            options: sensorClasses,
          },
        },
      });
      expect(schema[1]).to.deep.equal({
        name: 'sensor_layout',
        label: 'editor.layout.sensor_layout',
        required: false,
        selector: {
          select: {
            mode: 'dropdown',
            options: [
              {
                label: 'editor.layout.default_in_label_area',
                value: 'default',
              },
              {
                label: 'editor.layout.bottom',
                value: 'bottom',
              },
              {
                label: 'editor.layout.vertical_stack',
                value: 'stacked',
              },
            ],
          },
        },
      });
      expect(schema[2]).to.deep.equal({
        name: 'styles',
        label: 'editor.styles.css_styles',
        type: 'grid',
        column_min_width: '100%',
        schema: [
          {
            name: 'sensors',
            label: 'editor.styles.sensor_styles',
            required: false,
            selector: { object: {} },
          },
        ],
      });
    });
  });

  describe('entityFeaturesSchema', () => {
    it('should return schema with entity-specific features including slider', () => {
      const schema = entityFeaturesSchema(mockHass);

      expect(schema).to.deep.equal({
        name: 'features',
        label: 'editor.features.features',
        required: false,
        selector: {
          select: {
            multiple: true,
            mode: 'list',
            options: [
              {
                label: 'editor.entity.show_entity_labels',
                value: 'show_entity_labels',
              },
              {
                label: 'editor.features.exclude_default_entities',
                value: 'exclude_default_entities',
              },
              {
                label: 'editor.entity.ignore_entity',
                value: 'ignore_entity',
              },
              {
                label: 'editor.features.sticky_entities',
                value: 'sticky_entities',
              },
              {
                label: 'editor.features.slider',
                value: 'slider',
              },
              {
                label: 'editor.features.hide_hidden_entities',
                value: 'hide_hidden_entities',
              },
            ],
          },
        },
      });
    });
  });

  describe('getMainSchemaRest', () => {
    it('should offer display and left/right position in the problem section', () => {
      const problem = (getMainSchemaRest(mockHass) as any[]).find(
        (section) => section.name === 'problem',
      );

      expect(
        problem.schema.map((field: { name: string }) => field.name),
      ).to.deep.equal(['display', 'position']);
      expect(problem.schema[1].label).to.equal(
        'editor.problem.problem_position',
      );
      expect(
        problem.schema[1].selector.select.options.map(
          (o: { value: string }) => o.value,
        ),
      ).to.deep.equal(['left', 'right']);
    });
  });

  describe('getAlarmEntrySchema', () => {
    const schema = () => getAlarmEntrySchema(mockHass) as any[];

    it('should list the alarm entry fields in order', () => {
      expect(schema().map((field) => field.name)).to.deep.equal([
        'type',
        'entities',
        'trigger',
        'conditions_section',
        'room_icon_section',
        'color',
        'card_border_color',
        'icon_color',
        'options',
      ]);
    });

    it('should offer custom first, then every preset', () => {
      const [type] = schema();

      expect(type.required).to.be.true;
      expect(
        type.selector.select.options.map((o: { value: string }) => o.value),
      ).to.deep.equal([
        'custom',
        'smoke',
        'gas',
        'water',
        'opening',
        'occupancy',
      ]);
    });

    it('should let entities be any entity', () => {
      const entities = schema()[1];

      expect(entities.required).to.be.true;
      expect(entities.selector).to.deep.equal({
        entity: { multiple: true },
      });
    });

    it('should group the optional match fields in a flattened section', () => {
      const trigger = schema()[2];

      expect(trigger.type).to.equal('expandable');
      expect(trigger.flatten).to.be.true;
      expect(trigger.schema.map((f: any) => f.name)).to.deep.equal([
        'attribute',
        'state',
        'threshold',
        'operator',
      ]);
      expect(trigger.schema[1].selector.select).to.include({
        multiple: true,
        custom_value: true,
      });
      expect(
        trigger.schema[3].selector.select.options.map(
          (o: { value: string }) => o.value,
        ),
      ).to.deep.equal(['eq', 'ne', 'gt', 'gte', 'lt', 'lte']);
    });

    it('should take conditions as YAML in a flattened section', () => {
      const section = schema()[3];

      expect(section.type).to.equal('expandable');
      expect(section.flatten).to.be.true;
      expect(section.schema).to.have.length(1);
      expect(section.schema[0].name).to.equal('conditions');
      expect(section.schema[0].selector).to.deep.equal({ object: {} });
    });

    it('should offer an icon, tap action and full card for the room icon', () => {
      const section = schema()[4];

      expect(section.type).to.equal('expandable');
      expect(section.flatten).to.be.true;
      expect(
        section.schema.map((f: any) => [f.name, f.selector]),
      ).to.deep.equal([
        ['icon', { icon: {} }],
        ['tap_action', { ui_action: {} }],
        ['full_card', { boolean: {} }],
      ]);
    });

    it('should use color pickers for the three colors', () => {
      for (const field of schema().slice(5, 8)) {
        expect(field.selector).to.deep.equal({ ui_color: {} });
      }
    });

    it('should offer the four disable options', () => {
      const options = schema()[8];

      expect(
        options.selector.select.options.map((o: { value: string }) => o.value),
      ).to.deep.equal([
        'disabled_card_styles',
        'disabled_card_styles_animation',
        'disable_icon_styles',
        'disable_icon_animation',
      ]);
    });
  });
});
