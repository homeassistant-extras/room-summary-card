import {
  getAlarmEntityIds,
  getAlarmState,
  NO_ALARM,
} from '@delegates/checks/alarm';
import { fireEvent } from '@homeassistant-extras/hass/common/dom/fire_event';
import { HassConfigMixin } from '@homeassistant-extras/hass/mixins/hass-config-mixin';
import { SubscribeEntityStateMixin } from '@homeassistant-extras/hass/mixins/subscribe-entity-state-mixin';
import type { AlarmState } from '@type/alarm';
import type { Config } from '@type/config';
import { d } from '@util/debug';
import equal from 'fast-deep-equal';
import { css, LitElement, nothing, type CSSResult } from 'lit';
import { customElement } from 'lit/decorators.js';

declare global {
  interface HASSDomEvents {
    'room-alarm-changed': AlarmState;
  }
}

/**
 * Room Alarm Component
 *
 * Owns the room's alarm state. It subscribes to every entity that can
 * trigger an alarm, resolves which alarm wins, and tells the card through a
 * `room-alarm-changed` event carrying the alarm and its CSS variables.
 *
 * It renders nothing: the card puts the alarm and its variables on its own
 * host element, where the card and icon styles pick them up. Keeping the
 * state here means the card neither recomputes alarms on every `hass` update
 * nor re-renders when one changes — this component only wakes when one of its
 * own entities changes.
 */
@customElement('room-alarm')
export class RoomAlarm extends SubscribeEntityStateMixin(
  HassConfigMixin<typeof LitElement, Config>(LitElement),
) {
  private _config?: Config;

  /**
   * The last alarm state announced to the card
   */
  private _alarmState: AlarmState = NO_ALARM;

  /**
   * Returns the component's styles
   */
  static override get styles(): CSSResult {
    return css`
      :host {
        display: none;
      }
    `;
  }

  override get config(): Config {
    return this._config as Config;
  }

  override set config(config: Config) {
    this._config = config;

    const wanted = getAlarmEntityIds(config);
    if (!equal(wanted, this.entities ?? [])) {
      this.entities = wanted;
    }
  }

  /**
   * Resolves the alarm from the subscribed states and announces it to the
   * card when it changed.
   */
  protected override updated(): void {
    if (!this._config) return;

    const alarmState = getAlarmState(this._config, this.states);
    if (equal(alarmState, this._alarmState)) return;

    d(this._config, 'room-alarm', 'alarm changed', alarmState.alarm);
    this._alarmState = alarmState;

    // Only the card listens, directly on this element — keep the event out
    // of the rest of the dashboard.
    fireEvent(this, 'room-alarm-changed', alarmState, {
      bubbles: false,
      composed: false,
    });
  }

  override render(): typeof nothing {
    return nothing;
  }
}
