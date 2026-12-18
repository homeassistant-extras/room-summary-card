import type { ModeSelect } from '@delegates/entities/mode-select';
import { computeDomain } from '@homeassistant-extras/hass/common/entity/compute_domain';
import { climateHvacModeIcon } from '@homeassistant-extras/hass/data/climate';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import type { HassEntity } from '@homeassistant-extras/hass/ws/types';
import type { EntityInformation } from '@type/room';
import { html, type TemplateResult } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';

/**
 * Renders HA's `ha-control-select` vertically, one option per mode, spanning
 * `span` rows of the entity column. Icons match HA: the climate HVAC mode
 * icon map (as the tile feature uses) or `ha-attribute-icon` (water heater
 * `operation_mode`, as its more-info dialog uses).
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
    icon:
      domain === 'water_heater'
        ? html`<ha-attribute-icon
            .hass=${hass}
            .stateObj=${stateObj}
            attribute="operation_mode"
            .attributeValue=${mode}
          ></ha-attribute-icon>`
        : html`<ha-icon .icon=${climateHvacModeIcon(mode)}></ha-icon>`,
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
    .label=${(stateObj.attributes.friendly_name as string) ?? stateObj.entity_id}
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
