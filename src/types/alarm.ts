/**
 * @file Alarm TypeScript type definitions
 * @description Runtime alarm state shared by the card, its icon and the
 * `room-alarm` component.
 */

import type { HASSDomEvent } from '@homeassistant-extras/hass/common/dom/fire_event';
import type { ActionConfig } from '@homeassistant-extras/hass/data/lovelace/config/action';

/**
 * The alarm a room can be in. Set as the card's `alarm` attribute.
 * `occupied` is the occupancy preset (kept for existing card-mod styles);
 * `alarm` is a generic entry with no `type`.
 */
export type AlarmType =
  'smoke' | 'gas' | 'water' | 'occupied' | 'opening' | 'alarm';

/**
 * The resolved alarm for a room: which alarm won, and the CSS variables that
 * style the card border and room icon for it.
 */
export interface AlarmState {
  /** The active alarm, or undefined when nothing is detected */
  alarm?: AlarmType;

  /**
   * The `--alarm-*` CSS variables for the active alarm. A variable that does
   * not apply is present but undefined, so it gets cleared when applied.
   */
  vars: Record<string, string | undefined>;

  /** The entity that set the alarm off (the first match in its list) */
  entity?: string;

  /** Room icon to show while the alarm fires, from the alarm's `icon` */
  icon?: string;

  /**
   * Room icon tap action while the alarm fires, from the alarm's
   * `tap_action`, already pointed at `entity` when it named none
   */
  tap_action?: ActionConfig;

  /** The alarm takes over the whole card (from the alarm's `full_card`) */
  full_card?: true;
}

/** Fired by `room-alarm` whenever the resolved alarm state changes. */
export type RoomAlarmChangedEvent = HASSDomEvent<AlarmState>;
