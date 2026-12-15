import * as actionHandlerModule from '@delegates/action-handler-delegate';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { renderProblemIndicator, renderRoomIcon } from '@html/icon';
import { fixture } from '@open-wc/testing-helpers';
import { createStateEntityForEntityId as s } from '@test/test-helpers';
import type { Config } from '@type/config';
import type { EntityInformation, EntityState } from '@type/room';
import { expect } from 'chai';
import { nothing, type TemplateResult } from 'lit';
import { stub } from 'sinon';

describe('icon.ts', () => {
  let mockHass: HomeAssistant;
  let mockElement: HTMLElement;

  beforeEach(() => {
    mockHass = {
      entities: {},
      devices: {},
      areas: {},
      states: {},
      themes: {
        theme: 'minimalist-foo',
      },
    } as any as HomeAssistant;
    mockElement = document.createElement('div');
  });

  describe('renderProblemIndicator', () => {
    const mockConfig: Config = { area: 'test' };

    it('should return empty problems div when problemSensors array is empty', async () => {
      const result = renderProblemIndicator(
        mockHass,
        mockConfig,
        {
          individual: [],
          averaged: [],
          problemSensors: [],
          lightEntities: [],
          ambientLightEntities: [],
          thresholdSensors: [],
        },
        mockElement,
      );
      const el = await fixture(result as TemplateResult);

      expect(el).to.exist;
      expect(el.className).to.equal('problems');
      expect(el.children.length).to.equal(0);
    });

    it('should set the position attribute from problem.position, defaulting to left', async () => {
      const sensors = {
        individual: [],
        averaged: [],
        problemSensors: [s('entity1', 'on')],
        lightEntities: [],
        ambientLightEntities: [],
        thresholdSensors: [],
      };

      const left = await fixture(
        renderProblemIndicator(
          mockHass,
          mockConfig,
          sensors,
          mockElement,
        ) as TemplateResult,
      );
      const right = await fixture(
        renderProblemIndicator(
          mockHass,
          { area: 'test', problem: { position: 'right' } },
          sensors,
          mockElement,
        ) as TemplateResult,
      );

      expect(left.getAttribute('position')).to.equal('left');
      expect(right.getAttribute('position')).to.equal('right');
      expect(right.querySelector('.status-entities')).to.exist;
    });

    it('should render text with correct number when one problem entity exists', async () => {
      const result = renderProblemIndicator(
        mockHass,
        mockConfig,
        {
          individual: [],
          averaged: [],
          problemSensors: [s('entity1', 'on')],
          lightEntities: [],
          ambientLightEntities: [],
          thresholdSensors: [],
        },
        mockElement,
      );
      const el = await fixture(result as TemplateResult);

      expect(el).to.exist;
      const indicator = el.querySelector('.status-entities');
      expect(indicator).to.exist;
      expect(indicator?.textContent).to.equal('1');
      expect((indicator as any).className).to.include('status-entities');
    });

    it('should render text with correct number for multiple problem entities', async () => {
      const result = renderProblemIndicator(
        mockHass,
        mockConfig,
        {
          individual: [],
          averaged: [],
          problemSensors: [
            s('entity1', 'on'),
            s('entity2', 'on'),
            s('entity3', 'on'),
          ],
          lightEntities: [],
          ambientLightEntities: [],
          thresholdSensors: [],
        },
        mockElement,
      );
      const el = await fixture(result as TemplateResult);

      expect(el).to.exist;
      const indicator = el.querySelector('.status-entities');
      expect(indicator).to.exist;
      expect(indicator?.textContent).to.equal('3');
    });

    it('should not have has-problems attribute when no problem entities are active', async () => {
      const result = renderProblemIndicator(
        mockHass,
        mockConfig,
        {
          individual: [],
          averaged: [],
          problemSensors: [s('entity1', 'off')],
          lightEntities: [],
          ambientLightEntities: [],
          thresholdSensors: [],
        },
        mockElement,
      );
      const el = await fixture(result as TemplateResult);

      expect(el).to.exist;
      const indicator = el.querySelector('.status-entities');
      expect(indicator).to.exist;
      expect((indicator as any).hasAttribute('has-problems')).to.be.false;
    });

    it('should have has-problems attribute when problem entities are active', async () => {
      const result = renderProblemIndicator(
        mockHass,
        mockConfig,
        {
          individual: [],
          averaged: [],
          problemSensors: [s('entity1', 'on')],
          lightEntities: [],
          ambientLightEntities: [],
          thresholdSensors: [],
        },
        mockElement,
      );
      const el = await fixture(result as TemplateResult);

      expect(el).to.exist;
      const indicator = el.querySelector('.status-entities');
      expect(indicator).to.exist;
      expect((indicator as any).hasAttribute('has-problems')).to.be.true;
    });

    // Edge cases
    it('should handle large numbers of entities correctly', async () => {
      const manyEntities = Array(10)
        .fill(null)
        .map((_, i) => s(`entity${i}`, 'on'));
      const result = renderProblemIndicator(
        mockHass,
        mockConfig,
        {
          individual: [],
          averaged: [],
          problemSensors: manyEntities,
          lightEntities: [],
          ambientLightEntities: [],
          thresholdSensors: [],
        },
        mockElement,
      );
      const el = await fixture(result as TemplateResult);

      expect(el).to.exist;
      const indicator = el.querySelector('.status-entities');
      expect(indicator).to.exist;
      expect(indicator?.textContent).to.equal('10');
    });

    it('should handle numbers greater than 10 correctly', async () => {
      const manyEntities = Array(34)
        .fill(null)
        .map((_, i) => s(`entity${i}`, 'on'));
      const result = renderProblemIndicator(
        mockHass,
        mockConfig,
        {
          individual: [],
          averaged: [],
          problemSensors: manyEntities,
          lightEntities: [],
          ambientLightEntities: [],
          thresholdSensors: [],
        },
        mockElement,
      );
      const el = await fixture(result as TemplateResult);

      expect(el).to.exist;
      const indicator = el.querySelector('.status-entities');
      expect(indicator).to.exist;
      expect(indicator?.textContent).to.equal('34');
    });

    it('should handle entities with special characters', async () => {
      const result = renderProblemIndicator(
        mockHass,
        mockConfig,
        {
          individual: [],
          averaged: [],
          problemSensors: [
            s('entity/with/slashes', 'on'),
            s('entity.with.dots', 'on'),
          ],
          lightEntities: [],
          ambientLightEntities: [],
          thresholdSensors: [],
        },
        mockElement,
      );
      const el = await fixture(result as TemplateResult);

      expect(el).to.exist;
      const indicator = el.querySelector('.status-entities');
      expect(indicator).to.exist;
      expect(indicator?.textContent).to.equal('2');
    });

    it('should properly combine multiple CSS classes', async () => {
      const result = renderProblemIndicator(
        mockHass,
        mockConfig,
        {
          individual: [],
          averaged: [],
          problemSensors: [s('entity1', 'on')],
          lightEntities: [],
          ambientLightEntities: [],
          thresholdSensors: [],
        },
        mockElement,
      );
      const el = await fixture(result as TemplateResult);

      const indicator = el.querySelector('.status-entities');
      expect(indicator).to.exist;
      expect((indicator as any).className).to.include('status-entities');
    });

    it('should show mold indicator when mold sensor exists and should be shown', async () => {
      const moldSensor = s('sensor.mold', '75');
      const configWithThreshold: Config = {
        area: 'test',
        thresholds: { mold: 50 },
      };
      const sensorData = {
        individual: [],
        averaged: [],
        problemSensors: [],
        lightEntities: [],
        ambientLightEntities: [],
        mold: moldSensor,
        thresholdSensors: [],
      };
      const result = renderProblemIndicator(
        mockHass,
        configWithThreshold,
        sensorData,
        mockElement,
      );
      const el = await fixture(result as TemplateResult);

      expect(el).to.exist;
      expect(el.querySelector('ha-state-icon')).to.exist;
    });

    it('should hide mold indicator when mold sensor should not be shown', async () => {
      const moldSensor = s('sensor.mold', '25');
      const configWithThreshold: Config = {
        area: 'test',
        thresholds: { mold: 50 },
      };
      const sensorData = {
        individual: [],
        averaged: [],
        problemSensors: [],
        lightEntities: [],
        ambientLightEntities: [],
        mold: moldSensor,
        thresholdSensors: [],
      };
      const result = renderProblemIndicator(
        mockHass,
        configWithThreshold,
        sensorData,
        mockElement,
      );
      const el = await fixture(result as TemplateResult);

      expect(el).to.exist;
      expect(el.querySelector('ha-state-icon')).to.not.exist;
    });

    describe('problem.display configuration', () => {
      it('should show indicator in always mode when problem entities exist but are not active', async () => {
        const configAlways: Config = {
          area: 'test',
          problem: { display: 'always' },
        };
        const result = renderProblemIndicator(
          mockHass,
          configAlways,
          {
            individual: [],
            averaged: [],
            problemSensors: [s('entity1', 'off')],
            lightEntities: [],
            ambientLightEntities: [],
            thresholdSensors: [],
          },
          mockElement,
        );
        const el = await fixture(result as TemplateResult);

        expect(el).to.exist;
        const indicator = el.querySelector('.status-entities');
        expect(indicator).to.exist;
        expect(indicator?.textContent).to.equal('1');
      });

      it('should show indicator in always mode when problem entities are active', async () => {
        const configAlways: Config = {
          area: 'test',
          problem: { display: 'always' },
        };
        const result = renderProblemIndicator(
          mockHass,
          configAlways,
          {
            individual: [],
            averaged: [],
            problemSensors: [s('entity1', 'on')],
            lightEntities: [],
            ambientLightEntities: [],
            thresholdSensors: [],
          },
          mockElement,
        );
        const el = await fixture(result as TemplateResult);

        expect(el).to.exist;
        const indicator = el.querySelector('.status-entities');
        expect(indicator).to.exist;
        expect(indicator?.textContent).to.equal('1');
        expect((indicator as any).hasAttribute('has-problems')).to.be.true;
      });

      it('should hide indicator in active_only mode when no problems are active', async () => {
        const configActiveOnly: Config = {
          area: 'test',
          problem: { display: 'active_only' },
        };
        const result = renderProblemIndicator(
          mockHass,
          configActiveOnly,
          {
            individual: [],
            averaged: [],
            problemSensors: [s('entity1', 'off')],
            lightEntities: [],
            ambientLightEntities: [],
            thresholdSensors: [],
          },
          mockElement,
        );
        const el = await fixture(result as TemplateResult);

        expect(el).to.exist;
        const indicator = el.querySelector('.status-entities');
        expect(indicator).to.not.exist;
      });

      it('should show indicator in active_only mode when problems are active', async () => {
        const configActiveOnly: Config = {
          area: 'test',
          problem: { display: 'active_only' },
        };
        const result = renderProblemIndicator(
          mockHass,
          configActiveOnly,
          {
            individual: [],
            averaged: [],
            problemSensors: [s('entity1', 'on')],
            lightEntities: [],
            ambientLightEntities: [],
            thresholdSensors: [],
          },
          mockElement,
        );
        const el = await fixture(result as TemplateResult);

        expect(el).to.exist;
        const indicator = el.querySelector('.status-entities');
        expect(indicator).to.exist;
        expect(indicator?.textContent).to.equal('1');
        expect((indicator as any).hasAttribute('has-problems')).to.be.true;
      });

      it('should hide indicator in never mode even when problems exist', async () => {
        const configNever: Config = {
          area: 'test',
          problem: { display: 'never' },
        };
        const result = renderProblemIndicator(
          mockHass,
          configNever,
          {
            individual: [],
            averaged: [],
            problemSensors: [s('entity1', 'on')],
            lightEntities: [],
            ambientLightEntities: [],
            thresholdSensors: [],
          },
          mockElement,
        );
        const el = await fixture(result as TemplateResult);

        expect(el).to.exist;
        const indicator = el.querySelector('.status-entities');
        expect(indicator).to.not.exist;
      });

      it('should still show mold indicator when problem.display is never', async () => {
        const moldSensor = s('sensor.mold', '75');
        const configNever: Config = {
          area: 'test',
          problem: { display: 'never' },
          thresholds: { mold: 50 },
        };
        const sensorData = {
          individual: [],
          averaged: [],
          problemSensors: [s('entity1', 'on')],
          lightEntities: [],
          ambientLightEntities: [],
          mold: moldSensor,
          thresholdSensors: [],
        };
        const result = renderProblemIndicator(
          mockHass,
          configNever,
          sensorData,
          mockElement,
        );
        const el = await fixture(result as TemplateResult);

        expect(el).to.exist;
        const indicator = el.querySelector('.status-entities');
        expect(indicator).to.not.exist;
        expect(el.querySelector('ha-state-icon')).to.exist;
      });

      it('should default to always mode when problem.display is not specified', async () => {
        const configDefault: Config = {
          area: 'test',
        };
        const result = renderProblemIndicator(
          mockHass,
          configDefault,
          {
            individual: [],
            averaged: [],
            problemSensors: [s('entity1', 'off')],
            lightEntities: [],
            ambientLightEntities: [],
            thresholdSensors: [],
          },
          mockElement,
        );
        const el = await fixture(result as TemplateResult);

        expect(el).to.exist;
        const indicator = el.querySelector('.status-entities');
        expect(indicator).to.exist;
        expect(indicator?.textContent).to.equal('1');
      });
    });
  });

  describe('renderRoomIcon', () => {
    // Common test variables
    let entity: EntityInformation;
    let mockState: EntityState;
    let config: Config;
    let actionHandlerStub: sinon.SinonStub;
    let handleClickActionStub: sinon.SinonStub;

    beforeEach(() => {
      actionHandlerStub = stub(actionHandlerModule, 'actionHandler').returns(
        () => {},
      );
      handleClickActionStub = stub(
        actionHandlerModule,
        'handleClickAction',
      ).returns({
        handleEvent: () => {},
      });
      // Mock state object
      mockState = s('light.living_room', 'on', {
        icon: 'mdi:light',
      });

      // Mock entity information
      entity = {
        config: {
          entity_id: 'light.living_room',
          icon: 'mdi:light',
        },
        state: mockState,
      };

      // Mock config object
      config = {
        area: 'living_room',
        area_name: 'Living Room',
        navigate: '/lovelace/living-room',
      };
    });

    afterEach(() => {
      actionHandlerStub.restore();
      handleClickActionStub.restore();
    });

    it('should return nothing when state is not present and sticky entities is not enabled', () => {
      entity.state = undefined;
      config.features = [];
      const result = renderRoomIcon(mockHass, entity, config, {
        isMainRoomEntity: true,
        isActive: true,
      });

      expect(result).to.equal(nothing);
    });

    it('should return sticky-entity div when state is not present and sticky entities is enabled', async () => {
      entity.state = undefined;
      config.features = ['sticky_entities'];
      const result = renderRoomIcon(mockHass, entity, config, {
        isMainRoomEntity: true,
        isActive: true,
      });

      expect(result).to.not.equal(nothing);
      const el = await fixture(result as TemplateResult);
      expect(el.tagName.toLowerCase()).to.equal('div');
      expect(el.className).to.equal('sticky-entity');
    });

    it('should return template with room-state-icon element and pass isActive parameter', async () => {
      const result = renderRoomIcon(mockHass, entity, config, {
        isMainRoomEntity: true,
        isActive: true,
      });
      const el = await fixture(result as TemplateResult);

      expect(result).to.not.equal(nothing);
      expect(result).to.be.instanceOf(Object);

      // The fixture creates the room-state-icon element directly
      expect(el.tagName.toLowerCase()).to.equal('room-state-icon');
      // Verify that the isActive property is set correctly
      expect((el as any).isActive).to.be.true;
      expect((el as any).isMainRoomEntity).to.be.true;
    });
  });
});
