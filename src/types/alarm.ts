/**
 * @file Alarm TypeScript type definitions
 * @description Runtime alarm state shared by the card, its icon and the
 * `room-alarm` component.
 */

import type { HASSDomEvent } from '@homeassistant-extras/hass/common/dom/fire_event';

/** The alarm a room can be in. Set as the card's `alarm` attribute. */
export type AlarmType = 'smoke' | 'gas' | 'water' | 'occupied';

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
}

/** Fired by `room-alarm` whenever the resolved alarm state changes. */
export type RoomAlarmChangedEvent = HASSDomEvent<AlarmState>;
