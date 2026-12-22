/**
 * @file Mode select
 * @description Works out the vertical mode selector for an entity with
 * `mode_select`: which modes to show, the current one, and the HA service
 * that changes it. Rendering is left to HA's own `ha-control-select`.
 */

import { computeDomain } from '@homeassistant-extras/hass/common/entity/compute_domain';
import {
  compareClimateHvacModes,
  type HvacMode,
} from '@homeassistant-extras/hass/data/climate';
import {
  compareWaterHeaterOperationMode,
  type OperationMode,
} from '@homeassistant-extras/hass/data/water_heater';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import type { ModeSelectStyle } from '@type/config/entity';
import type { EntityInformation, EntityState } from '@type/room';

interface ModeDomain {
  /** Attribute listing the available modes. */
  listAttribute: string;
  /** Attribute holding the current mode; the entity state when omitted. */
  valueAttribute?: string;
  /** Service (in the entity's domain) that sets the mode. */
  service: string;
  /** Service data key for the new mode. */
  dataKey: string;
  /** HA's mode ordering (the tile card features show it reversed). */
  compare: (a: string, b: string) => number;
}

/** Same attributes, services and ordering as HA's tile card features. */
const MODE_DOMAINS: Record<string, ModeDomain> = {
  climate: {
    listAttribute: 'hvac_modes',
    service: 'set_hvac_mode',
    dataKey: 'hvac_mode',
    compare: (a, b) => compareClimateHvacModes(a as HvacMode, b as HvacMode),
  },
  water_heater: {
    listAttribute: 'operation_list',
    valueAttribute: 'operation_mode',
    service: 'set_operation_mode',
    dataKey: 'operation_mode',
    compare: (a, b) =>
      compareWaterHeaterOperationMode(a as OperationMode, b as OperationMode),
  },
};

/** The vertical mode selector for one entity. */
export interface ModeSelect {
  /** Modes to show, in display order. */
  modes: string[];
  /** `icons` (stacked buttons) or `menu` (one icon that opens a list). */
  style: ModeSelectStyle;
  /** The entity's current mode. */
  value: string | undefined;
  /** Calls the HA service that sets the mode. */
  setMode: (hass: HomeAssistant, mode: string) => Promise<unknown>;
}

/** Whether an entity's domain can show a mode selector. */
export const supportsModeSelect = (entityId: string): boolean =>
  computeDomain(entityId) in MODE_DOMAINS;

/**
 * Every mode an entity offers, in HA's tile card order (empty when the
 * domain isn't supported).
 */
export const getAvailableModes = (
  state: Pick<EntityState, 'entity_id' | 'attributes'> | undefined,
): string[] => {
  if (!state) return [];
  const def = MODE_DOMAINS[computeDomain(state.entity_id)];
  if (!def) return [];
  const modes = (state.attributes[def.listAttribute] as string[]) ?? [];
  return [...modes].sort(def.compare).reverse();
};

/**
 * Returns the mode selector for an entity, or `undefined` when the entity
 * has no `mode_select`, isn't a supported domain, or offers no modes.
 */
export const getModeSelect = (
  entity: EntityInformation,
): ModeSelect | undefined => {
  const { config, state } = entity;
  if (!config.mode_select || !state) return undefined;

  const domain = computeDomain(state.entity_id);
  const def = MODE_DOMAINS[domain];
  if (!def) return undefined;

  const available = getAvailableModes(state);
  const opts =
    typeof config.mode_select === 'object' ? config.mode_select : undefined;
  const wanted = opts?.modes;
  // User-picked modes keep the user's order; unknown ones are dropped
  const modes = wanted?.length
    ? wanted.filter((m) => available.includes(m))
    : available;
  if (!modes.length) return undefined;

  return {
    modes,
    style: opts?.style ?? 'icons',
    value: def.valueAttribute
      ? (state.attributes[def.valueAttribute] as string | undefined)
      : state.state,
    setMode: (hass, mode) =>
      hass.callService(domain, def.service, {
        entity_id: state.entity_id,
        [def.dataKey]: mode,
      }),
  };
};
