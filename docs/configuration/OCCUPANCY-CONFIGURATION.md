# Alarm Configuration

Alarms change the card border and room icon color when a sensor turns on: someone is in the room, a door is open, smoke is detected, and so on. List them under `alarms:`. Each entry watches one or more entities and has its own colors.

![Alarms: smoke taking over the card, an open door, a leak, motion, motion while away, and gas](../assets/alarms-showcase.webp)

## Overview

- **Any entity**: motion, occupancy, doors, windows, smoke, gas, leaks, device trackers, input booleans. An alarm is on when any of its entities is active.
- **Presets**: `type: smoke` (and others) gives an entry a default color.
- **Custom alarms**: leave `type` off and pick a `color`.
- **Match a state or value**: fire on `heating`, `unlocked`, `triggered`, or a number over a threshold, not just "on".
- **Priority = list order**: when several alarms are on, the first one in the list wins.

> Upgrading? The old root-level `occupancy`, `smoke`, `gas` and `water` keys still work. See [Migrating from the old keys](#migrating-from-the-old-keys).

## Basic Configuration

```yaml
type: custom:room-summary-card
area: living_room
alarms:
  - type: occupancy
    entities:
      - binary_sensor.living_room_motion
      - binary_sensor.living_room_occupancy
```

When either sensor turns on, the card gets a pulsing green border and the room icon turns green.

## Presets

| `type`      | Default color               | Typical sensors                       |
| ----------- | --------------------------- | ------------------------------------- |
| `smoke`     | theme error color (red)     | smoke detectors                       |
| `gas`       | orange `#FF9800`            | gas / CO detectors                    |
| `water`     | blue `#2196F3`              | leak / moisture sensors               |
| `occupancy` | theme success color (green) | motion, occupancy, presence, trackers |
| `opening`   | amber `#FFC107`             | doors, windows, garage doors          |
| _(none)_    | theme primary color         | anything else                         |

The preset only sets the default color and the card's `alarm` attribute (see [Styling with card-mod](#styling-with-card-mod)). It does not filter entities, so any entity works with any preset.

## Custom Alarms

Leave out `type` and set a `color`:

```yaml
type: custom:room-summary-card
area: office
alarms:
  - entities:
      - binary_sensor.office_door
      - binary_sensor.office_window
    color: orange
```

## Doors and Windows

Use the `opening` preset, or a custom entry if you want your own color:

```yaml
type: custom:room-summary-card
area: shed
alarms:
  - type: opening
    entities:
      - binary_sensor.shed_door
```

## Priority

Only one alarm shows at a time: the first entry in the list with an active entity. Put the most important alarm first.

```yaml
type: custom:room-summary-card
area: office
alarms:
  - type: smoke # red, wins over everything below
    entities:
      - binary_sensor.office_smoke
  - type: opening # amber when the door is open
    entities:
      - binary_sensor.office_door
  - type: occupancy # green when someone is in the room
    entities:
      - binary_sensor.office_motion
```

With motion, door and smoke all on, this card is red. Turn smoke off and it goes amber; close the door and it goes green.

## Match a State or Value

By default an alarm fires when an entity is active (on, open, home, ...). Set `state` or `threshold` to fire on something else.

### A specific state

```yaml
alarms:
  - entities:
      - alarm_control_panel.home
    state: triggered
    color: red
  - type: opening
    entities:
      - lock.front_door
    state: # any one of these
      - unlocked
      - open
```

With `operator: ne`, the alarm fires when the state is **none** of the listed values:

```yaml
alarms:
  - entities:
      - lock.front_door
    state: locked
    operator: ne # unlocked, open, jammed, ... all fire
```

An `unavailable` or `unknown` entity never fires, unless you list that state yourself.

### An attribute

Add `attribute` to compare an attribute instead of the state. Red while heating, blue while cooling:

```yaml
alarms:
  - entities:
      - climate.office
    attribute: hvac_action
    state: heating
    color: red
  - entities:
      - climate.office
    attribute: hvac_action
    state: cooling
    color: blue
```

Use dot notation (`specific_states.hvac_off_reason`) to compare a nested attribute. See [Nested Attributes](ENTITY-CONFIGURATION.md#nested-attributes).

### A number

`threshold` compares a numeric state (or `attribute`). The default operator is `gte` (≥):

```yaml
alarms:
  - entities:
      - sensor.office_co2
    threshold: 1000 # CO₂ at or above 1000 ppm
    color: orange
  - entities:
      - sensor.freezer_temperature
    threshold: -10
    operator: gt # warmer than -10°
    color: blue
```

Operators: `eq` (=), `ne` (≠), `gt` (>), `gte` (≥), `lt` (<), `lte` (≤). If both `state` and `threshold` are set, `threshold` is used.

## Only When (Conditions)

`conditions` hold an alarm back until something else is true too. Every condition must match. Each one names an `entity` and tests it with the same fields as above: `state`, `attribute`, `threshold` and `operator`. A condition with only an `entity` matches while that entity is on (active).

![Same motion sensor: the living room shows it either way, the garage only while away](../assets/alarm-conditions.webp)

Motion while nobody is home:

```yaml
alarms:
  - entities:
      - binary_sensor.office_motion
    color: red
    conditions:
      - entity: zone.home
        state: '0' # number of people home
```

Front door open while the alarm is armed and it's dark:

```yaml
alarms:
  - type: opening
    entities:
      - binary_sensor.front_door
    conditions:
      - entity: alarm_control_panel.house
        state: disarmed
        operator: ne
      - entity: sun.sun
        attribute: elevation
        threshold: 0
        operator: lt
```

While a condition fails, the alarm is skipped and the next one in the list can show. A condition entity that is missing or not loaded counts as failed.

## Show What Fired

Give an alarm an `icon` and the room icon swaps to it while the alarm fires, in the alarm's color. Give it a `tap_action` and tapping the room icon does that instead of its usual action. A `more-info` tap with no `entity` opens the entity that set the alarm off, so with two doors you see the one that's open.

![Office before and after the door opens: the room icon becomes a door](../assets/alarm-icon-swap.webp)

```yaml
alarms:
  - type: opening
    entities:
      - binary_sensor.front_door
      - binary_sensor.back_door
    icon: mdi:door-open
    tap_action:
      action: more-info # opens whichever door is open
```

Other actions (`navigate`, `perform-action`, ...) run as written. When the alarm clears, the room icon and its tap go back to normal. Both are optional: without them the room icon keeps its own icon and actions.

### Full Card

`full_card: true` makes the alarm take over the whole card while it fires. The name, stats, entities and problem badge are hidden, and the room icon fills the card over a background tinted with the alarm color. Pair it with `icon` to show what's wrong at a glance. It's best kept for alarms that need attention, like smoke, gas or a leak.

![Smoke alarm taking over the kitchen card](../assets/alarm-full-card.webp)

```yaml
alarms:
  - type: smoke
    entities:
      - binary_sensor.kitchen_smoke
    icon: mdi:fire-alert
    full_card: true
    tap_action:
      action: more-info
```

The card goes back to normal when the alarm clears. Tweak it with card-mod: `--alarm-full-card-icon-size` (default `80%` of the card width) and `--alarm-full-card-tint` (default `25%`).

## Configuration Options

Each entry in `alarms` takes:

| Option              | Type           | Default            | Description                                                                                     |
| ------------------- | -------------- | ------------------ | ----------------------------------------------------------------------------------------------- |
| `entities`          | array          | **Required**       | Entities that trigger the alarm when any of them is on                                          |
| `type`              | string         | none               | Preset: `smoke`, `gas`, `water`, `occupancy`, `opening`                                         |
| `color`             | string         | the preset's color | Border and icon color together                                                                  |
| `card_border_color` | string         | `color`            | Border color only; overrides `color`                                                            |
| `icon_color`        | string         | `color`            | Room icon color only; overrides `color`                                                         |
| `options`           | array          | `[]`               | Effects to turn off (see [Disable effects](#disable-effects))                                   |
| `state`             | string or list | none               | Fire when the state (or `attribute`) is this value or one of the list                           |
| `threshold`         | number         | none               | Fire when the numeric state (or `attribute`) meets this threshold                               |
| `attribute`         | string         | none               | Compare this attribute instead of the state                                                     |
| `operator`          | string         | `eq` / `gte`       | `eq` or `ne` for `state`; `gt`, `gte`, `lt`, `lte`, `eq` for `threshold`                        |
| `icon`              | string         | none               | Room icon while this alarm fires (see [Show What Fired](#show-what-fired))                      |
| `full_card`         | boolean        | `false`            | Show only the room icon, filling the card, while this alarm fires (see [Full Card](#full-card)) |
| `tap_action`        | action         | none               | Room icon tap while this alarm fires; `more-info` opens what fired                              |
| `conditions`        | list           | none               | Only fire while every condition matches (see [Only When](#only-when-conditions))                |

Colors can be any CSS color (`'#FF5722'`, `rgb(...)`) or a Home Assistant color name (`red`, `teal`, `deep-purple`, `accent`), which becomes `var(--<name>-color)`.

### Color resolution

For the border: `card_border_color`, then `color`, then the preset's color. The icon works the same with `icon_color`.

```yaml
alarms:
  - type: opening
    entities:
      - binary_sensor.office_door
    color: pink # icon is pink
    card_border_color: '#00E676' # border is green
```

## Disable Effects

By default an active alarm pulses the card border and breathes the room icon:

![Border pulse and icon animation](../assets/alarm-pulse.webp)

```yaml
alarms:
  - type: occupancy
    entities:
      - binary_sensor.bedroom_motion
    options:
      - disabled_card_styles # no border
      - disabled_card_styles_animation # border, but no pulse
      - disable_icon_styles # no icon color
      - disable_icon_animation # icon color, but no breathing
```

| Option                           | Effect                              |
| -------------------------------- | ----------------------------------- |
| `disabled_card_styles`           | No card border                      |
| `disabled_card_styles_animation` | Card border without the pulse       |
| `disable_icon_styles`            | No room icon color                  |
| `disable_icon_animation`         | Room icon color without the breathe |

### Icon only

```yaml
alarms:
  - type: occupancy
    entities:
      - binary_sensor.bathroom_motion
    icon_color: '#FF9800'
    options:
      - disabled_card_styles
```

### Border only

```yaml
alarms:
  - type: occupancy
    entities:
      - binary_sensor.study_motion
    card_border_color: '#2196F3'
    options:
      - disable_icon_styles
```

## Examples

### Every preset on one card

```yaml
type: custom:room-summary-card
area: basement
alarms:
  - type: smoke
    entities:
      - binary_sensor.basement_smoke
  - type: gas
    entities:
      - binary_sensor.basement_gas
  - type: water
    entities:
      - binary_sensor.basement_leak
  - type: opening
    entities:
      - binary_sensor.basement_door
  - type: occupancy
    entities:
      - binary_sensor.basement_motion
```

### Presence from phones

```yaml
type: custom:room-summary-card
area: home_office
alarms:
  - type: occupancy
    entities:
      - device_tracker.phone_john
      - device_tracker.phone_jane
      - binary_sensor.office_motion
```

### Two custom alarms

```yaml
type: custom:room-summary-card
area: living_room
alarms:
  - entities:
      - input_boolean.movie_mode
    color: purple
  - entities:
      - binary_sensor.patio_door
    color: teal
```

### With other features

```yaml
type: custom:room-summary-card
area: bedroom
alarms:
  - type: occupancy
    entities:
      - binary_sensor.bedroom_motion
    icon_color: '#FF9800'
background:
  image: /local/images/bedroom.jpg
  opacity: 30
features:
  - hide_area_stats
```

## Styling with card-mod

While an alarm is on, the card has an `alarm` attribute and these CSS variables. A `full_card` alarm also adds an `alarm-full-card` attribute.

| Attribute value | Set by                            |
| --------------- | --------------------------------- |
| `smoke`         | `type: smoke`                     |
| `gas`           | `type: gas`                       |
| `water`         | `type: water`                     |
| `occupied`      | `type: occupancy`                 |
| `opening`       | `type: opening`                   |
| `alarm`         | an entry without a (known) `type` |

| Variable                      | Value                                                                 |
| ----------------------------- | --------------------------------------------------------------------- |
| `--alarm-card-border`         | e.g. `3px solid var(--success-color)`                                 |
| `--alarm-card-border-color`   | the border color                                                      |
| `--alarm-card-animation`      | `alarm-pulse 2s ease-in-out infinite alternate`                       |
| `--alarm-icon-color`          | the icon color                                                        |
| `--alarm-icon-animation`      | `icon-breathe 3s ease-in-out infinite alternate`                      |
| `--alarm-full-card-icon-size` | room icon width in full-card mode (default `80%`)                     |
| `--alarm-full-card-tint`      | how much alarm color tints the card in full-card mode (default `25%`) |

```yaml
card_mod:
  style: |
    :host([alarm='opening']) ha-card {
      border-style: dashed;
    }
```

> Earlier versions named these variables per type (`--occupancy-card-border`, `--smoke-icon-color`, ...) with per-type keyframes (`occupancy-pulse`, ...). Rename any card-mod or theme overrides to the `--alarm-*` names and `alarm-pulse`.

## Migrating from the old keys

The root-level `occupancy`, `smoke`, `gas` and `water` keys are deprecated but still work. Each becomes an `alarms` entry with the matching `type`, added **after** your `alarms` list in the old order (smoke, gas, water, occupancy).

```yaml
# Before
smoke:
  entities:
    - binary_sensor.office_smoke
gas: # a door sensor borrowing the gas slot for an orange border
  entities:
    - binary_sensor.office_door
occupancy:
  entities:
    - binary_sensor.office_motion
  card_border_color: '#4CAF50'

# After
alarms:
  - type: smoke
    entities:
      - binary_sensor.office_smoke
  - type: opening
    entities:
      - binary_sensor.office_door
  - type: occupancy
    entities:
      - binary_sensor.office_motion
    card_border_color: '#4CAF50'
```

All options (`card_border_color`, `icon_color`, `options`) carry over unchanged. See [Legacy Configuration](../advanced/LEGACY.md#legacy-alarm-keys-deprecated) for the old format.

## Troubleshooting

### No visual change

1. Check the entity actually changes state in **Developer Tools → States**.
2. Check the entity ID is spelled correctly.
3. Check an earlier entry in the list isn't already on: only the first active alarm shows.

### Wrong color shows

The first active entry wins. Move the alarm you care about most to the top of the list.

### Turn off a single effect

Use `options`, see [Disable effects](#disable-effects).

## Related Documentation

- [Configuration Guide](../CONFIGURATION.md) - Complete configuration options
- [Custom Styles Configuration](CUSTOM-STYLES.md) - Advanced styling options
- [Legacy Configuration](../advanced/LEGACY.md) - Deprecated options
- [Examples](EXAMPLES.md) - More configuration examples
