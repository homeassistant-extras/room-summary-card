import { renderRoomIcon } from '@/html/icon';
import type { ModeSelect } from '@delegates/entities/mode-select';
import { computeDomain } from '@homeassistant-extras/hass/common/entity/compute_domain';
import { climateHvacModeIcon } from '@homeassistant-extras/hass/data/climate';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import type { HassEntity } from '@homeassistant-extras/hass/ws/types';
import type { Config } from '@type/config';
import type { EntityInformation } from '@type/room';
import { html, type TemplateResult } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';

/**
 * HA's icon for a mode: the climate HVAC mode icon map (as the tile feature
 * uses) or `ha-attribute-icon` (water heater `operation_mode`, as its
 * more-info dialog uses).
 */
const modeIcon = (
  hass: HomeAssistant,
  stateObj: HassEntity,
  mode: string,
): TemplateResult =>
  computeDomain(stateObj.entity_id) === 'water_heater'
    ? html`<ha-attribute-icon
        .hass=${hass}
        .stateObj=${stateObj}
        attribute="operation_mode"
        .attributeValue=${mode}
      ></ha-attribute-icon>`
    : html`<ha-icon .icon=${climateHvacModeIcon(mode)}></ha-icon>`;

const entityName = (stateObj: HassEntity): string =>
  (stateObj.attributes.friendly_name as string) ?? stateObj.entity_id;

/**
 * Renders HA's `ha-control-select` vertically, one option per mode, spanning
 * `span` rows of the entity column.
 */
export const renderModeSelect = (
  hass: HomeAssistant,
  entity: EntityInformation,
  select: ModeSelect,
  span: number,
): TemplateResult => {
  const stateObj = entity.state as unknown as HassEntity;
  const domain = computeDomain(stateObj.entity_id);

  const options = select.modes.map((mode) => ({
    value: mode,
    label: hass.formatEntityState(stateObj, mode),
    icon: modeIcon(hass, stateObj, mode),
  }));

  // HA's state color for the active mode, e.g. --state-climate-cool-color
  const color = select.value
    ? `var(--state-${domain}-${select.value}-color, var(--state-${domain}-active-color, var(--primary-color)))`
    : 'var(--primary-color)';

  return html`<ha-control-select
    class="mode-select"
    vertical
    hide-option-label
    .options=${options}
    .value=${select.value}
    .label=${entityName(stateObj)}
    .disabled=${stateObj.state === 'unavailable'}
    style=${styleMap({
      'grid-row': `span ${span}`,
      '--control-select-color': color,
    })}
    @value-changed=${(ev: CustomEvent<{ value: string }>) => {
      const mode = ev.detail.value;
      if (mode && mode !== select.value) void select.setMode(hass, mode);
    }}
  ></ha-control-select>`;
};

/**
 * `style: menu`: the entity's normal icon in one slot; tapping it opens HA's
 * `ha-dropdown` listing every mode (icon + name, current one selected).
 * Same pattern as HA's own mode dropdown (`ha-control-select-menu`): a plain
 * button trigger, and the dropdown handles open, close and outside clicks.
 * The icon is display-only here (no tap/hold actions), like HA's dropdowns.
 */
export const renderModeMenu = (
  hass: HomeAssistant,
  entity: EntityInformation,
  select: ModeSelect,
  config: Config,
): TemplateResult => {
  const stateObj = entity.state as unknown as HassEntity;

  return html`<ha-dropdown
    class="mode-menu"
    placement="bottom-end"
    @wa-select=${(ev: CustomEvent<{ item: { value: string } }>) => {
      const mode = ev.detail.item.value;
      if (mode && mode !== select.value) void select.setMode(hass, mode);
    }}
  >
    <button
      slot="trigger"
      class="mode-menu-trigger"
      aria-label=${entityName(stateObj)}
      ?disabled=${stateObj.state === 'unavailable'}
    >
      ${renderRoomIcon(hass, entity, config)}
    </button>
    ${select.modes.map(
      (mode) =>
        html`<ha-dropdown-item .value=${mode} .selected=${mode === select.value}
          ><span slot="icon">${modeIcon(hass, stateObj, mode)}</span
          >${hass.formatEntityState(stateObj, mode)}</ha-dropdown-item
        >`,
    )}
  </ha-dropdown>`;
};
