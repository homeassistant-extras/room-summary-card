import type {} from '@cards/components/editor/alarms-row-editor';
import { fireEvent } from '@homeassistant-extras/hass/common/dom/fire_event';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { renderOccupancyTab } from '@html/editor/occupancy-tab';
import * as localizeModule from '@localize/localize';
import { fixture } from '@open-wc/testing-helpers';
import type { Config } from '@type/config';
import { expect } from 'chai';
import { html, type TemplateResult } from 'lit';
import { stub } from 'sinon';

describe('occupancy-tab.ts', () => {
  let mockHass: HomeAssistant;
  let mockConfig: Config;
  let localizeStub: sinon.SinonStub;
  let onValueChanged: sinon.SinonStub;

  beforeEach(() => {
    mockHass = {
      entities: {},
      devices: {},
      areas: {},
      states: {},
      localize: (key: string) => key,
    } as any as HomeAssistant;

    mockConfig = {
      area: 'living_room',
      alarms: [{ type: 'occupancy', entities: ['binary_sensor.occupancy'] }],
    };

    localizeStub = stub(localizeModule, 'localize').callsFake(
      (hass: HomeAssistant, key: string) => key,
    );

    onValueChanged = stub();
  });

  afterEach(() => {
    localizeStub.restore();
  });

  it('should render occupancy tab with correct structure', async () => {
    const result = renderOccupancyTab({
      hass: mockHass,
      config: mockConfig,
      entities: ['binary_sensor.occupancy'],
      onValueChanged,
    });

    const el = await fixture(result as TemplateResult);

    expect(el).to.exist;
  });

  it('should render info header', async () => {
    const result = renderOccupancyTab({
      hass: mockHass,
      config: mockConfig,
      entities: ['binary_sensor.occupancy'],
      onValueChanged,
    });

    // Wrap in a container div since template has multiple root elements
    const el = await fixture(html`<div>${result}</div>`);
    const infoHeader = el.querySelector('.info-header');

    expect(infoHeader).to.exist;
  });

  it('should render the alarms editor with the alarms list', async () => {
    const result = renderOccupancyTab({
      hass: mockHass,
      config: mockConfig,
      entities: ['binary_sensor.occupancy'],
      onValueChanged,
    });

    const el = await fixture(html`<div>${result}</div>`);
    const editor = el.querySelector('room-summary-alarms-row-editor') as any;

    expect(editor).to.exist;
    expect(editor.hass).to.equal(mockHass);
    expect(editor.alarms).to.equal(mockConfig.alarms);
  });

  it('should pass an empty list when there are no alarms', async () => {
    const result = renderOccupancyTab({
      hass: mockHass,
      config: { area: 'living_room' },
      entities: [],
      onValueChanged,
    });

    const el = await fixture(html`<div>${result}</div>`);
    const editor = el.querySelector('room-summary-alarms-row-editor') as any;

    expect(editor.alarms).to.deep.equal([]);
  });

  it('should put a changed alarms list into the config', async () => {
    const result = renderOccupancyTab({
      hass: mockHass,
      config: mockConfig,
      entities: [],
      onValueChanged,
    });
    const el = await fixture(html`<div>${result}</div>`);
    const editor = el.querySelector<HTMLElement>(
      'room-summary-alarms-row-editor',
    )!;
    const alarms = [
      { type: 'opening' as const, entities: ['binary_sensor.door'] },
    ];

    fireEvent(editor, 'alarm-entries-value-changed', { value: alarms });

    expect(onValueChanged.calledOnce).to.be.true;
    expect(onValueChanged.firstCall.args[0].detail.value).to.deep.equal({
      area: 'living_room',
      alarms,
    });
  });

  it('should localize info text', () => {
    renderOccupancyTab({
      hass: mockHass,
      config: mockConfig,
      entities: ['binary_sensor.occupancy'],
      onValueChanged,
    });

    expect(localizeStub.called).to.be.true;
    expect(localizeStub.firstCall.args[1]).to.equal('editor.alarm.alarm_info');
  });

  it('should render thresholds-row-editor components', async () => {
    const result = renderOccupancyTab({
      hass: mockHass,
      config: mockConfig,
      entities: ['binary_sensor.occupancy', 'sensor.temperature'],
      onValueChanged,
    });

    const el = await fixture(html`<div>${result}</div>`);
    const thresholdsEditors = el.querySelectorAll(
      'room-summary-thresholds-row-editor',
    );

    expect(thresholdsEditors.length).to.equal(2);
  });

  it('should render temperature thresholds editor with correct props', async () => {
    const configWithThresholds: Config = {
      ...mockConfig,
      thresholds: {
        temperature: [{ value: 75, operator: 'gt' }],
      },
    };

    const result = renderOccupancyTab({
      hass: mockHass,
      config: configWithThresholds,
      entities: ['sensor.temperature'],
      onValueChanged,
    });

    const el = await fixture(html`<div>${result}</div>`);
    const thresholdsEditors = el.querySelectorAll(
      'room-summary-thresholds-row-editor',
    );

    // Temperature editor is the first one
    const temperatureEditor = thresholdsEditors[0];

    expect(temperatureEditor).to.exist;
    expect((temperatureEditor as any).thresholds).to.deep.equal([
      { value: 75, operator: 'gt' },
    ]);
    expect((temperatureEditor as any).thresholdType).to.equal('temperature');
  });

  it('should render humidity thresholds editor with correct props', async () => {
    const configWithThresholds: Config = {
      ...mockConfig,
      thresholds: {
        humidity: [{ value: 60, operator: 'gt' }],
      },
    };

    const result = renderOccupancyTab({
      hass: mockHass,
      config: configWithThresholds,
      entities: ['sensor.humidity'],
      onValueChanged,
    });

    const el = await fixture(html`<div>${result}</div>`);
    const thresholdsEditors = el.querySelectorAll(
      'room-summary-thresholds-row-editor',
    );

    // Humidity editor is the second one
    const humidityEditor = thresholdsEditors[1];

    expect(humidityEditor).to.exist;
    expect((humidityEditor as any).thresholds).to.deep.equal([
      { value: 60, operator: 'gt' },
    ]);
    expect((humidityEditor as any).thresholdType).to.equal('humidity');
  });

  it('should render mold threshold form', async () => {
    const configWithMold: Config = {
      ...mockConfig,
      thresholds: {
        mold: 70,
      },
    };

    const result = renderOccupancyTab({
      hass: mockHass,
      config: configWithMold,
      entities: [],
      onValueChanged,
    });

    const el = await fixture(html`<div>${result}</div>`);
    const forms = el.querySelectorAll('ha-form');

    // Find the mold form
    const moldForm = Array.from(forms).find(
      (form) => (form as any).data?.mold !== undefined,
    );
    expect(moldForm).to.exist;
    expect((moldForm as any).data.mold).to.equal(70);
  });
});
