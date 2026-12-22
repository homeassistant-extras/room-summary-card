import type { ModeSelect } from '@delegates/entities/mode-select';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { renderModeMenu, renderModeSelect } from '@html/render-mode-select';
import { fixture } from '@open-wc/testing-helpers';
import { createStateEntity as s } from '@test/test-helpers';
import type { Config } from '@type/config';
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
      {
        modes: ['off', 'cool', 'heat'],
        style: 'icons',
        value: 'cool',
        setMode,
      },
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
      { modes: ['eco'], style: 'icons', value: undefined, setMode: stub() },
    );

    expect(el.disabled).to.be.true;
    expect(el.label).to.equal('water_heater.tank');
    const icon = await fixture(
      html`<div>${(el.options[0] as unknown as { icon: unknown }).icon}</div>`,
    );
    expect(icon.querySelector('ha-attribute-icon')).to.exist;
  });

  it('renders the menu as an HA dropdown around the entity icon', async () => {
    const setMode = stub().resolves();
    const renderMenu = async (state: string) =>
      (
        await fixture(
          html`<div>
            ${renderModeMenu(
              hass,
              {
                config: { entity_id: 'climate.living_room' },
                state: s('climate', 'living_room', state),
              },
              { modes: ['off', 'cool'], style: 'menu', value: state, setMode },
              {} as Config,
            )}
          </div>`,
        )
      ).querySelector('ha-dropdown') as HTMLElement;

    const el = await renderMenu('cool');
    const trigger = el.querySelector('button[slot="trigger"]')!;
    expect(trigger.querySelector('room-state-icon')).to.exist;
    expect(trigger.getAttribute('aria-label')).to.equal('climate.living_room');
    expect(trigger.hasAttribute('disabled')).to.be.false;

    const items = [
      ...el.querySelectorAll('ha-dropdown-item'),
    ] as (HTMLElement & {
      value: string;
      selected: boolean;
    })[];
    expect(
      items.map((i) => [i.value, i.selected, i.textContent!.trim()]),
    ).to.deep.equal([
      ['off', false, 'fmt off'],
      ['cool', true, 'fmt cool'],
    ]);
    expect(items[0]!.querySelector('[slot="icon"] ha-icon')).to.exist;

    // Picking the active mode is a no-op; another mode calls the service
    const view = el.ownerDocument.defaultView!;
    for (const item of [items[1], items[0]]) {
      el.dispatchEvent(new view.CustomEvent('wa-select', { detail: { item } }));
    }
    expect(setMode.calledOnceWith(hass, 'off')).to.be.true;

    const unavailable = await renderMenu('unavailable');
    expect(unavailable.querySelector('button')!.disabled).to.be.true;
  });
});
