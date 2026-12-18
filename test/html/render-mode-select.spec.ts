import type { ModeSelect } from '@delegates/entities/mode-select';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { renderModeSelect } from '@html/render-mode-select';
import { fixture } from '@open-wc/testing-helpers';
import { createStateEntity as s } from '@test/test-helpers';
import type { EntityInformation } from '@type/room';
import { expect } from 'chai';
import { html } from 'lit';
import { stub } from 'sinon';

type ControlSelect = HTMLElement & {
  options: { value: string; label: string }[];
  value?: string;
  label?: string;
  disabled?: boolean;
};

describe('render-mode-select.ts', () => {
  const hass = {
    formatEntityState: (_: unknown, mode: string) => `fmt ${mode}`,
  } as any as HomeAssistant;

  const render = async (entity: EntityInformation, select: ModeSelect) =>
    (
      await fixture(
        html`<div>${renderModeSelect(hass, entity, select, 2)}</div>`,
      )
    ).querySelector('ha-control-select') as ControlSelect;

  it('renders a vertical HA select with one option per mode, spanning its rows', async () => {
    const setMode = stub().resolves();
    const el = await render(
      {
        config: { entity_id: 'climate.living_room' },
        state: s('climate', 'living_room', 'cool', {
          friendly_name: 'Living Room',
        }),
      },
      { modes: ['off', 'cool', 'heat'], value: 'cool', setMode },
    );

    expect(el.hasAttribute('vertical')).to.be.true;
    expect(el.options.map((o) => [o.value, o.label])).to.deep.equal([
      ['off', 'fmt off'],
      ['cool', 'fmt cool'],
      ['heat', 'fmt heat'],
    ]);
    expect(el.value).to.equal('cool');
    expect(el.label).to.equal('Living Room');
    expect(el.disabled).to.be.false;
    expect(el.style.gridRow).to.equal('span 2');
    expect(el.style.getPropertyValue('--control-select-color')).to.include(
      '--state-climate-cool-color',
    );

    // Picking the active mode is a no-op; another mode calls the service
    const view = el.ownerDocument.defaultView!;
    for (const value of ['cool', 'heat']) {
      el.dispatchEvent(
        new view.CustomEvent('value-changed', { detail: { value } }),
      );
    }
    expect(setMode.calledOnceWith(hass, 'heat')).to.be.true;
  });

  it('disables an unavailable water heater and uses HA attribute icons', async () => {
    const el = await render(
      {
        config: { entity_id: 'water_heater.tank' },
        state: s('water_heater', 'tank', 'unavailable'),
      },
      { modes: ['eco'], value: undefined, setMode: stub() },
    );

    expect(el.disabled).to.be.true;
    expect(el.label).to.equal('water_heater.tank');
    const icon = await fixture(
      html`<div>${(el.options[0] as unknown as { icon: unknown }).icon}</div>`,
    );
    expect(icon.querySelector('ha-attribute-icon')).to.exist;
  });
});
