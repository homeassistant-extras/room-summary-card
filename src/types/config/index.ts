/**
 * @file Card Configuration TypeScript type definitions
 * @description Core type definitions for card configuration.
 */

import type { ActionConfig } from '@homeassistant-extras/hass/data/lovelace/config/action';
import type { ComparisonOperator } from '../comparison';
import type { EntityConfig } from './entity';
import type { LightConfig } from './light';
import type { SensorConfig } from './sensor';

/**
 * Configuration settings for entity display and behavior within Home Assistant.
 */
export interface Config {
  /** The area identifier where the entity is located */
  area: string;

  /** The custom area name */
  area_name?: string;

  /** Single entity configuration or entity ID */
  entity?: EntityConfig | string;

  /** Array of entity configurations or entity IDs */
  entities?: (EntityConfig | string)[];

  /**
   * Shorthand navigation path for the main room entity’s default tap behavior.
   *
   * @deprecated Prefer `actions.tap_action` with `action: navigate` and `navigation_path` set to the same path. The visual editor no longer exposes `navigate`; existing YAML continues to work. This property may be removed in a future major version.
   */
  navigate?: string;

  /**
   * Actions merged over the main room entity’s tap/hold/double-tap config for the **info** area
   * (room name, area statistics), for the **`full_card_actions`** overlay when that feature is on,
   * and for the hidden icon box when **`hide_room_icon`** is enabled.
   * The visible main room **icon** still uses `entity` actions only (split-tap pattern).
   */
  actions?: {
    /** Action to perform on tap */
    tap_action?: ActionConfig;

    /** Action to perform on double tap */
    double_tap_action?: ActionConfig;

    /** Action to perform on hold */
    hold_action?: ActionConfig;
  };

  /** Problem indicator configuration */
  problem?: {
    /** Display mode for problem indicator */
    display?: 'always' | 'active_only' | 'never';

    /** Which side of the card the problem indicator sits on (default: left) */
    position?: 'left' | 'right';
  };

  /** Array of sensor entity IDs or sensor configurations to display in the label area */
  sensors?: (string | SensorConfig)[];

  /** Array of sensor device classes to automatically find and average (default: ['temperature', 'humidity']) */
  sensor_classes?: string[];

  /** Layout of the sensors */
  sensor_layout?: 'default' | 'bottom' | 'stacked';

  /** Visual style of the slider control */
  slider_style?:
    | 'track'
    | 'minimalist'
    | 'line'
    | 'filled'
    | 'gradient'
    | 'dual-rail'
    | 'dots'
    | 'notched'
    | 'grid'
    | 'glow'
    | 'shadow-trail'
    | 'outlined'
    | 'bar'
    | 'bar-filled';

  /**
   * Alarms that style the card border and room icon, in priority order: the
   * first entry with an active entity wins.
   */
  alarms?: AlarmEntry[];

  /**
   * Occupancy detection configuration
   *
   * @deprecated Use an `alarms` entry with `type: occupancy`. Still works; checked after `alarms`.
   */
  occupancy?: AlarmConfig;

  /**
   * Smoke detection configuration
   *
   * @deprecated Use an `alarms` entry with `type: smoke`. Still works; checked after `alarms`.
   */
  smoke?: AlarmConfig;

  /**
   * Gas detection configuration
   *
   * @deprecated Use an `alarms` entry with `type: gas`. Still works; checked after `alarms`.
   */
  gas?: AlarmConfig;

  /**
   * Water detection configuration
   *
   * @deprecated Use an `alarms` entry with `type: water`. Still works; checked after `alarms`.
   */
  water?: AlarmConfig;

  /** Custom thresholds for temperature and humidity */
  thresholds?: {
    /** Temperature threshold configurations (array format) */
    temperature?: ThresholdEntry[];

    /** Humidity threshold configurations (array format) */
    humidity?: ThresholdEntry[];

    /** Mold threshold value (percentage) */
    mold?: number;
  };

  background?: {
    /** URL of the background image or media source object */
    image?:
      | string
      | {
          media_content_id: string;
          media_content_type?: string;
          metadata?: Record<string, unknown>;
        };

    /** Entity ID for dynamic background images */
    image_entity?: string;

    /**
     * Opacity level for the background.
     *
     * - `number`: static percentage (0–100).
     * - `string`: an entity_id; state is applied whenever the entity updates
     *   (subscription on the card). The sensor range is auto-detected: a `%`
     *   unit_of_measurement or a value above 1 is treated as 0–100, otherwise
     *   the value is used directly as 0–1.
     */
    opacity?: number | string;

    /** Background options */
    options?: (
      'disable' | 'icon_background' | 'hide_icon_only' | 'hide_gradient'
    )[];
  };

  /** Light entities to track for multi-light background (overrides automatic discovery) */
  lights?: LightConfig[];

  /** Icon opacity preset for better visibility */
  icon_opacity_preset?: 'default' | 'medium' | 'high_visibility';

  /** Custom styling configuration */
  styles?: {
    /** CSS properties for the card container */
    card?: Record<string, string>;

    /** CSS properties for the entities container */
    entities?: Record<string, string>;

    /** CSS properties for individual entity icons */
    entity_icon?: Record<string, string>;

    /** CSS properties for the main room entity icon */
    room_entity_icon?: Record<string, string>;

    /** Sensor CSS properties as an object */
    sensors?: Record<string, string>;

    /** CSS properties for the stats area */
    stats?: Record<string, string>;

    /** Title CSS properties as an object */
    title?: Record<string, string>;
  };

  /** Options to enable or disable features **/
  features?: Features[];

  /** Debug configuration. When present, enables scoped debug logging to console. */
  debug?: {
    /** Only log for these components (e.g. ['room-summary-card']). Omit = all components */
    scope?: string[];

    /** Only log these categories (e.g. ['render']). Omit = all categories */
    categories?: string[];
  };
}

/** Features to enable or disable functionality */
export type Features =
  | 'hide_area_stats'
  | 'hide_climate_label'
  | 'hide_room_icon'
  | 'hide_sensor_icons'
  | 'hide_sensor_labels'
  | 'ignore_entity'
  | 'exclude_default_entities'
  | 'skip_climate_styles'
  | 'skip_entity_styles'
  | 'skip_mold_styles'
  | 'show_entity_labels'
  | 'multi_light_background'
  | 'sticky_entities'
  | 'slider'
  | 'full_card_actions'
  | 'hide_hidden_entities';

/**
 * Built-in alarm kinds. Each sets a default color; leaving `type` off makes a
 * generic alarm in the theme's primary color.
 */
export type AlarmPreset = 'smoke' | 'gas' | 'water' | 'occupancy' | 'opening';

/**
 * How an entity is tested, shared by alarm triggers and conditions. With no
 * `state` or `threshold`, the entity matches while it is active (on, open,
 * home, ...).
 */
export interface AlarmMatch {
  /**
   * Fire when the state (or `attribute`) equals this value, or any value in
   * the list. With `operator: ne`, fire when it equals none of them.
   */
  state?: string | string[];

  /**
   * Fire when the numeric state (or `attribute`) meets this threshold, using
   * `operator` (default `gte`).
   */
  threshold?: number;

  /** Compare this attribute instead of the entity state */
  attribute?: string;

  /**
   * How `state` (`eq` default, `ne`) or `threshold` (`gte` default, `gt`,
   * `lt`, `lte`, `eq`) is compared
   */
  operator?: ComparisonOperator;
}

/**
 * Something else that must be true for an alarm to fire, e.g. "nobody home".
 */
export interface AlarmCondition extends AlarmMatch {
  /** Entity to test */
  entity: string;
}

/**
 * Configuration for alarm-based visual indicators
 */
export interface AlarmConfig extends AlarmMatch {
  /**
   * Entities that trigger the alarm (required). Any one of them matching is
   * enough.
   */
  entities: string[];

  /** The alarm only fires while every condition matches */
  conditions?: AlarmCondition[];

  /** Color for both the card border and the room icon (shorthand) */
  color?: string;

  /** Color for card border when the alarm is active (overrides `color`) */
  card_border_color?: string;

  /** Color for room icon background when the alarm is active (overrides `color`) */
  icon_color?: string;

  /** Array of features to disable */
  options?: (
    | 'disabled_card_styles'
    | 'disabled_card_styles_animation'
    | 'disable_icon_styles'
    | 'disable_icon_animation'
  )[];
}

/**
 * One entry of the `alarms` list
 */
export interface AlarmEntry extends AlarmConfig {
  /** Preset that supplies the default color; omit for a generic alarm */
  type?: AlarmPreset;

  /** Room icon to show while this alarm fires */
  icon?: string;

  /**
   * Room icon tap action while this alarm fires. Without an `entity`, it
   * acts on the entity that fired (e.g. `more-info` opens that door).
   */
  tap_action?: ActionConfig;

  /**
   * While this alarm fires, the card shows only the room icon, filling the
   * card over a background tinted with the alarm color
   */
  full_card?: boolean;
}

/**
 * Configuration for a single threshold entry
 */
export interface ThresholdEntry {
  /** Entity ID to check for this threshold (optional - if omitted, uses averaged sensor) */
  entity_id?: string;

  /** Threshold value to compare against (number) or entity ID to lookup threshold value from (optional - defaults to 80°F for temperature, 60% for humidity) */
  value?: number | string;

  /** Comparison operator (optional - default: 'gt' for greater than) */
  operator?: ComparisonOperator;

  /** Custom color for border when threshold is triggered (optional - if omitted, uses default red for temperature, blue for humidity) */
  color?: string;
}
