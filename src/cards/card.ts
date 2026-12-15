/**
 * Room Summary Card Component
 *
 * A custom element that displays a summary of room information in Home Assistant.
 * This card shows room state, climate information, and various entity states in a
 * grid layout with interactive elements.
 *
 * @version See package.json
 */

import {
  LitElement,
  html,
  nothing,
  type CSSResult,
  type TemplateResult,
} from 'lit';
import { property, state } from 'lit/decorators.js';

import { renderProblemIndicator, renderRoomIcon } from '@/html/icon';
import '@cards/components/room-alarm/room-alarm';
import '@cards/components/room-background-image/room-background-image';
import {
  actionHandler,
  handleClickAction,
} from '@delegates/action-handler-delegate';
import {
  applyAlarmToRoomEntity,
  getAlarmRoomIcon,
  type AlarmRoomIcon,
} from '@delegates/checks/alarm';
import type { ClimateThresholds } from '@delegates/checks/thresholds';
import { mergeActions } from '@delegates/utils/merge-actions';
import { getRoomProperties } from '@delegates/utils/setup-card';
import { hasFeature } from '@homeassistant-extras/hass/common/config/feature';
import { HassConfigMixin } from '@homeassistant-extras/hass/mixins/hass-config-mixin';
import type { HassUpdateEvent } from '@homeassistant-extras/hass/mixins/hass-update-mixin';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { info } from '@html/info';
import { renderHorizontalSlider } from '@html/render-horizontal-slider';
import { renderCardStyles } from '@theme/render/card-styles';
import { styles } from '@theme/styles';
import type { RoomAlarmChangedEvent } from '@type/alarm';
import type { Config } from '@type/config';
import type { EntityInformation, RoomInformation } from '@type/room';
import type { SensorData } from '@type/sensor';
import { d } from '@util/debug';
import equal from 'fast-deep-equal';

export class RoomSummaryCard extends HassConfigMixin<typeof LitElement, Config>(
  LitElement,
) {
  /**
   * Card configuration object
   */
  @state()
  private _config!: Config;

  /**
   * The room state
   */
  @state()
  private _roomInformation!: RoomInformation;

  /**
   * Information about the room entity
   */
  @state()
  private _roomEntity!: EntityInformation;

  /**
   * The sensors to show state for
   */
  @state()
  private _sensors!: SensorData;

  /**
   * Whether the room is considered active (for card background styling)
   */
  @state()
  private _isActive: boolean = false;

  /**
   * Whether the icon should be styled as active (excludes ambient lights)
   */
  @state()
  private _isIconActive: boolean = false;

  /**
   * Climate thresholds result
   */
  @state()
  private _thresholds!: ClimateThresholds;

  /**
   * Icon and tap action of the active alarm, when it sets either
   */
  @state()
  private _alarmRoomIcon?: AlarmRoomIcon;

  /**
   * Flags for various states
   */
  @property({ type: Boolean, reflect: true })
  private dark!: boolean;
  @property({ type: Boolean, reflect: true })
  private hot!: boolean;
  @property({ type: Boolean, reflect: true })
  private humid!: boolean;
  @property({ type: Boolean, reflect: true, attribute: 'skip-mold-styles' })
  private skipMoldStyles!: boolean;

  /**
   * Whether to render the card with a frosted-glass overlay.
   * This is auto-detected from active HA theme name.
   */
  @property({ type: Boolean, reflect: true, attribute: 'frosted-glass' })
  private frostedGlass: boolean = false;
  @property({ type: String, reflect: true, attribute: 'icon-opacity-preset' })
  private iconOpacityPreset?: string;

  /**
   * Home Assistant instance
   * Marked as @state since we selectively update hass
   * to avoid unnecessary re-renders
   */
  @state()
  private _hass!: HomeAssistant;

  /**
   * Returns the component's styles
   */
  static override get styles(): CSSResult {
    return styles;
  }

  /**
   * Sets up the card configuration
   * @param {Config} config - The card configuration
   */
  setConfig(config: Config) {
    if (!equal(config, this._config)) {
      this.skipMoldStyles = hasFeature(config, 'skip_mold_styles');

      this._config = config;
    }
  }

  /**
   * Expose `_hass` / `_config` as `this.hass` / `this.config` for
   * `HassConfigMixin` and anything else that reads them generically.
   */
  override get hass(): HomeAssistant {
    return this._hass;
  }

  override get config(): Config {
    return this._config;
  }

  /**
   * Updates the card's state when Home Assistant state changes
   * @param {HomeAssistant} hass - The Home Assistant instance
   */
  override set hass(hass: HomeAssistant) {
    d(this._config, 'room-summary-card', 'set hass');
    const {
      roomInfo,
      roomEntity,
      sensors,
      isActive,
      isIconActive,
      thresholds,
      flags: { dark, frostedGlass },
    } = getRoomProperties(hass, this._config, this);

    this.dark = dark;
    this.frostedGlass = frostedGlass;
    this._isActive = isActive;
    this._isIconActive = isIconActive;
    this.iconOpacityPreset = this._config.icon_opacity_preset;

    // Update states only if they've changed
    let shouldRender = false;
    if (!equal(roomInfo, this._roomInformation)) {
      this._roomInformation = roomInfo;
      shouldRender = true;
    }
    if (!equal(roomEntity, this._roomEntity)) {
      this._roomEntity = roomEntity;
      shouldRender = true;
    }
    if (!equal(sensors, this._sensors)) {
      this._sensors = sensors;
      shouldRender = true;
    }
    if (!equal(thresholds, this._thresholds)) {
      this._thresholds = thresholds;
      this.hot = thresholds.hot;
      this.humid = thresholds.humid;
      shouldRender = true;
    }

    if (
      shouldRender ||
      hass.formatEntityState !== this._hass?.formatEntityState
    ) {
      // normally we wouldn't need to update the hass object this way,
      // but since state-display is using the formatEntityState function
      // we need to ensure it is updated when the new function is available
      // this is a workaround and prevents the need to re-render the card many times
      // https://github.com/home-assistant/frontend/issues/25648
      this._hass = hass;
    } else {
      // Dispatch on our own shadow root so only descendants in *this* card's
      // shadow tree receive it. Each card has a distinct shadow root, so this
      // isolates events between sibling cards on the dashboard.
      this.shadowRoot?.dispatchEvent(
        new CustomEvent<HassUpdateEvent>('hass-update', {
          detail: { hass },
        }),
      );
    }
  }

  /**
   * Applies the alarm resolved by `room-alarm` straight onto the host: the
   * `alarm` attribute and the `--alarm-*` variables are all the card and icon
   * styles key on, so colors change without a re-render. Only an alarm's own
   * `icon` or `tap_action` is kept as state, to swap the room icon.
   */
  private _handleAlarmChanged(ev: RoomAlarmChangedEvent): void {
    const { alarm, vars } = ev.detail;

    // Only an alarm with its own icon or tap action re-renders the room icon.
    const alarmRoomIcon = getAlarmRoomIcon(ev.detail);
    if (!equal(alarmRoomIcon, this._alarmRoomIcon)) {
      this._alarmRoomIcon = alarmRoomIcon;
    }

    if (alarm) {
      this.setAttribute('alarm', alarm);
    } else {
      this.removeAttribute('alarm');
    }
    this.toggleAttribute('alarm-full-card', !!ev.detail.full_card);

    for (const [name, value] of Object.entries(vars)) {
      if (value === undefined) {
        this.style.removeProperty(name);
      } else {
        this.style.setProperty(name, value);
      }
    }
  }

  // card configuration
  static getConfigElement() {
    return document.createElement('room-summary-card-editor');
  }

  public static getStubConfig(hass: HomeAssistant): Config {
    // Get all area IDs and their friendly names
    const areas = Object.entries(hass.areas);

    // Find the first area that has matching entities
    const matchingArea = areas.find(([, area]) => {
      const areaName = area.area_id.toLowerCase().replaceAll(/\s+/g, '_');

      // Check if either entity exists for this area
      const hasLight =
        `light.${areaName}_light` in hass.entities ||
        `light.${areaName}` in hass.entities;
      const hasFan =
        `switch.${areaName}_fan` in hass.entities ||
        `fan.${areaName}` in hass.entities;

      // Return true if either entity exists
      return hasLight || hasFan;
    });

    // Return the matching area ID or empty string if none found
    return {
      area: matchingArea ? matchingArea[0] : '',
    };
  }

  /**
   * renders the lit element card
   * @returns {TemplateResult} The rendered HTML template
   */
  override render(): TemplateResult | typeof nothing {
    d(this._config, 'room-summary-card', 'render');
    if (!this._hass) {
      return nothing;
    }

    const roomEntity = renderRoomIcon(
      this._hass,
      applyAlarmToRoomEntity(this._roomEntity, this._alarmRoomIcon),
      this._config,
      {
        isMainRoomEntity: true,
        isActive: this._isIconActive,
      },
    );

    const cardStyle = renderCardStyles(
      this._hass,
      this._config,
      this._roomEntity,
      this._isActive,
      this._thresholds,
      this._sensors?.ambientLightEntities,
    );

    const problems = renderProblemIndicator(
      this._hass,
      this._config,
      this._sensors,
      this,
    );

    const actions = mergeActions(this._roomEntity, this._config);

    return html`
      <ha-card style="${cardStyle}">
        <room-background-image
          .isActive=${this._isActive}
          .hass=${this._hass}
          .config=${this._config}
        ></room-background-image>

        <room-alarm
          .hass=${this._hass}
          .config=${this._config}
          @room-alarm-changed=${this._handleAlarmChanged}
        ></room-alarm>

        <div class="grid">
          ${info(
            this,
            this._hass,
            this._roomInformation,
            actions,
            this._config,
            this._sensors,
            this._isIconActive,
          )}

          <!-- Room Icon -->
          ${roomEntity}

          <!-- Entities Container -->
          ${
            hasFeature(this._config, 'slider')
              ? html`
                  <entity-slider
                    .config=${this._config}
                    .hass=${this._hass}
                  ></entity-slider>
                `
              : html`
                  <entity-collection
                    .config=${this._config}
                    .hass=${this._hass}
                  ></entity-collection>
                `
          }

          <!-- Problem Indicator -->
          ${problems}
        </div>

        ${renderHorizontalSlider(this._hass, this._config)}

        <!-- Full Card Action Overlay -->
        ${
          hasFeature(this._config, 'full_card_actions')
            ? html`
                <div
                  class="card-overlay"
                  @action=${handleClickAction(this, actions)}
                  .actionHandler=${actionHandler(actions)}
                ></div>
              `
            : nothing
        }
      </ha-card>
    `;
  }
}
