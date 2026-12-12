import { ALARM_PRESETS } from '@delegates/checks/alarm';
import { getAlarmEntrySchema } from '@editor/editor-schema';
import { computeLabel } from '@editor/utils/compute-label';
import { ensureArray } from '@homeassistant-extras/hass/common/array/ensure-array';
import { fireEvent } from '@homeassistant-extras/hass/common/dom/fire_event';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { localize, type LocalizedHaFormSchema } from '@localize/localize';
import { processHomeAssistantColors } from '@theme/colors';
import type { AlarmEntry, AlarmPreset } from '@type/config';
import {
  css,
  html,
  LitElement,
  nothing,
  type CSSResult,
  type TemplateResult,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from 'lit/directives/style-map.js';
import memoizeOne from 'memoize-one';

declare global {
  interface HASSDomEvents {
    'alarm-entries-value-changed': {
      value: AlarmEntry[];
    };
  }
}

/** Form value for an entry without a preset (the select needs a value). */
const CUSTOM_TYPE = 'custom';

/** Header icon for each preset; custom alarms use `CUSTOM_ICON`. */
const PRESET_ICONS: Record<AlarmPreset, string> = {
  smoke: 'mdi:smoke-detector',
  gas: 'mdi:gas-cylinder',
  water: 'mdi:water-alert',
  occupancy: 'mdi:motion-sensor',
  opening: 'mdi:door-open',
};
const CUSTOM_ICON = 'mdi:alert-circle-outline';

const isPreset = (type: unknown): type is AlarmPreset =>
  typeof type === 'string' && Object.hasOwn(ALARM_PRESETS, type);

/**
 * Turns an alarm entry into ha-form data: a missing type shows as `custom`,
 * and `state` is always a list for the multi-value state field.
 * @param alarm The alarm entry
 * @returns The form data
 */
export const toFormData = (alarm: AlarmEntry): Record<string, unknown> => ({
  ...alarm,
  type: alarm.type ?? CUSTOM_TYPE,
  ...(alarm.state === undefined ? {} : { state: ensureArray(alarm.state) }),
});

/**
 * Turns an ha-form value back into an alarm entry: drops the `custom` type
 * placeholder and any cleared (empty) fields, but always keeps `entities`.
 * @param value The form value
 * @returns The alarm entry to store in the config
 */
export const toAlarmEntry = (value: Record<string, unknown>): AlarmEntry => {
  const entry: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(value)) {
    if (key === 'type' && field === CUSTOM_TYPE) continue;
    if (field === undefined || field === null || field === '') continue;
    if (Array.isArray(field) && !field.length && key !== 'entities') continue;
    if (key === 'conditions') {
      // The YAML box also accepts one condition written without a list dash.
      const conditions = ensureArray(field).filter(
        (c) => c && typeof c === 'object' && Object.keys(c).length,
      );
      if (conditions.length) entry[key] = conditions;
      continue;
    }
    // One state reads better in YAML as a plain value than a one-item list.
    entry[key] =
      key === 'state' && Array.isArray(field) && field.length === 1
        ? field[0]
        : field;
  }
  return { ...entry, entities: (value.entities as string[]) ?? [] };
};

/**
 * Editor for the card's `alarms` list: one expandable row per alarm, in
 * priority order. Rows can be added, edited, removed and dragged to reorder.
 * Fires `alarm-entries-value-changed` with the whole updated list.
 */
export class RoomSummaryAlarmsRowEditor extends LitElement {
  @property({ attribute: false }) public hass?: HomeAssistant;

  @property({ attribute: false }) public alarms?: AlarmEntry[];

  /** Indexes of the rows that are open. */
  @state() private _expanded = new Set<number>();

  private readonly _schema = memoizeOne(getAlarmEntrySchema);

  private _fire(alarms: AlarmEntry[]): void {
    fireEvent(this, 'alarm-entries-value-changed', { value: alarms });
  }

  private _addAlarm(): void {
    const alarms = [...(this.alarms ?? []), { entities: [] }];
    this._expanded = new Set([...this._expanded, alarms.length - 1]);
    this._fire(alarms);
  }

  private _removeAlarm(index: number): void {
    const alarms = (this.alarms ?? []).filter((_, i) => i !== index);
    this._expanded = new Set(
      [...this._expanded]
        .filter((i) => i !== index)
        .map((i) => (i > index ? i - 1 : i)),
    );
    this._fire(alarms);
  }

  private _alarmChanged(index: number, ev: CustomEvent): void {
    ev.stopPropagation();
    const alarms = (this.alarms ?? []).concat();
    alarms[index] = toAlarmEntry(ev.detail.value ?? {});
    this._fire(alarms);
  }

  private _alarmMoved(ev: CustomEvent): void {
    ev.stopPropagation();
    const { oldIndex, newIndex } = ev.detail as {
      oldIndex: number;
      newIndex: number;
    };
    const alarms = (this.alarms ?? []).concat();
    const [moved] = alarms.splice(oldIndex, 1);
    if (!moved) return;
    alarms.splice(newIndex, 0, moved);

    // Keep each open row open after it moves.
    const order = (this.alarms ?? []).map((_, i) => i);
    const [movedIndex] = order.splice(oldIndex, 1);
    order.splice(newIndex, 0, movedIndex!);
    this._expanded = new Set(
      order.flatMap((was, now) => (this._expanded.has(was) ? [now] : [])),
    );
    this._fire(alarms);
  }

  private _toggleExpanded(index: number, ev: CustomEvent): void {
    const expanded = new Set(this._expanded);
    if (ev.detail.value) expanded.add(index);
    else expanded.delete(index);
    this._expanded = expanded;
  }

  /** Row title: the type, then the entities' names. */
  private _title(alarm: AlarmEntry): string {
    const hass = this.hass!;
    const type = localize(
      hass,
      `editor.alarm.type_${isPreset(alarm.type) ? alarm.type : CUSTOM_TYPE}`,
    );
    const names = (alarm.entities ?? []).map(
      (id) => hass.states[id]?.attributes?.friendly_name ?? id,
    );
    return names.length ? `${type}: ${names.join(', ')}` : type;
  }

  /** The border color the alarm shows, for the row icon. */
  private _color(alarm: AlarmEntry): string {
    return (
      processHomeAssistantColors(alarm.card_border_color ?? alarm.color) ??
      (isPreset(alarm.type)
        ? ALARM_PRESETS[alarm.type].color
        : 'var(--primary-color)')
    );
  }

  override render(): TemplateResult | typeof nothing {
    if (!this.hass) return nothing;
    const hass = this.hass;
    const alarms = this.alarms ?? [];

    return html`
      <ha-sortable handle-selector=".handle" @item-moved=${this._alarmMoved}>
        <div class="alarms">
          ${repeat(
            alarms,
            (_, index) => `alarm-${index}`,
            (alarm, index) => html`
              <div class="alarm">
                <div class="handle">
                  <ha-icon icon="mdi:drag"></ha-icon>
                </div>
                <ha-expansion-panel
                  outlined
                  .expanded=${this._expanded.has(index)}
                  @expanded-changed=${(ev: CustomEvent) =>
                    this._toggleExpanded(index, ev)}
                >
                  <div slot="header" class="alarm-header">
                    <ha-icon
                      class="alarm-icon"
                      style=${styleMap({ color: this._color(alarm) })}
                      .icon=${
                        alarm.icon ??
                        (isPreset(alarm.type)
                          ? PRESET_ICONS[alarm.type]
                          : CUSTOM_ICON)
                      }
                    ></ha-icon>
                    <div class="alarm-title">${this._title(alarm)}</div>
                    <ha-icon-button
                      class="remove-icon"
                      .label=${hass.localize(
                        'ui.components.entity.entity-picker.clear',
                      )}
                      @click=${(ev: Event) => {
                        ev.stopPropagation();
                        this._removeAlarm(index);
                      }}
                    >
                      <ha-icon icon="mdi:close"></ha-icon>
                    </ha-icon-button>
                  </div>
                  <div class="alarm-content">
                    <ha-form
                      .hass=${hass}
                      .data=${toFormData(alarm)}
                      .schema=${this._schema(hass)}
                      .computeLabel=${(schema: LocalizedHaFormSchema) =>
                        computeLabel(schema, hass)}
                      @value-changed=${(ev: CustomEvent) =>
                        this._alarmChanged(index, ev)}
                    ></ha-form>
                  </div>
                </ha-expansion-panel>
              </div>
            `,
          )}
        </div>
      </ha-sortable>
      <mwc-button class="add-alarm" outlined @click=${this._addAlarm}>
        <ha-icon icon="mdi:plus" slot="icon"></ha-icon>
        ${localize(hass, 'editor.alarm.add_alarm')}
      </mwc-button>
    `;
  }

  static override readonly styles: CSSResult = css`
    :host {
      display: block;
      margin-bottom: 20px;
    }

    .alarms {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 16px;
    }

    .alarm {
      display: flex;
      align-items: flex-start;
    }

    .handle {
      padding-top: 14px;
      padding-inline-end: 8px;
      cursor: move; /* fallback if grab cursor is unsupported */
      cursor: grab;
      color: var(--secondary-text-color);
    }

    .handle > * {
      pointer-events: none;
    }

    ha-expansion-panel {
      flex-grow: 1;
      min-width: 0;
      --expansion-panel-summary-padding: 0 8px 0 16px;
      --expansion-panel-content-padding: 0;
    }

    .alarm-header {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      min-width: 0;
    }

    .alarm-title {
      flex-grow: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 500;
    }

    .remove-icon {
      --mdc-icon-button-size: 32px;
      color: var(--secondary-text-color);
    }

    .alarm-content {
      padding: 16px;
    }

    .add-alarm {
      cursor: pointer;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'room-summary-alarms-row-editor': RoomSummaryAlarmsRowEditor;
  }
}
