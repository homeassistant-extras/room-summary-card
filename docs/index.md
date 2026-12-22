<p align="center">
    <img src="assets/room-cards.webp" align="center" width="50%">
</p>
<p align="center"><h1 align="center">Room Summary Card</h1></p>
<p align="center">
  <em>Room Data at Your Fingertips</em>
</p>

![Home Assistant](https://img.shields.io/badge/home%20assistant-%2341BDF5.svg?style=for-the-badge&logo=home-assistant&logoColor=white)
[![hacs_badge](https://img.shields.io/badge/HACS-Default-orange.svg?style=for-the-badge)](https://github.com/hacs/integration)

![GitHub Release](https://img.shields.io/github/v/release/homeassistant-extras/room-summary-card?style=for-the-badge&logo=github)
![GitHub Pre-Release](https://img.shields.io/github/v/release/homeassistant-extras/room-summary-card?include_prereleases&style=for-the-badge&logo=github&label=PRERELEASE)
![GitHub Tag](https://img.shields.io/github/v/tag/homeassistant-extras/room-summary-card?style=for-the-badge&color=yellow)
![GitHub branch status](https://img.shields.io/github/checks-status/homeassistant-extras/room-summary-card/main?style=for-the-badge)

![stars](https://img.shields.io/github/stars/homeassistant-extras/room-summary-card.svg?style=for-the-badge)
![home](https://img.shields.io/github/last-commit/homeassistant-extras/room-summary-card.svg?style=for-the-badge)
![commits](https://img.shields.io/github/commit-activity/y/homeassistant-extras/room-summary-card?style=for-the-badge)
![license](https://img.shields.io/github/license/homeassistant-extras/room-summary-card?style=for-the-badge&logo=opensourceinitiative&logoColor=white&color=0080ff)

<p align="center">Built with the tools and technologies:</p>
<p align="center">
  <img src="https://img.shields.io/badge/npm-CB3837.svg?style=for-the-badge&logo=npm&logoColor=white" alt="npm">
  <img src="https://img.shields.io/badge/Prettier-F7B93E.svg?style=for-the-badge&logo=Prettier&logoColor=black" alt="Prettier">
  <img src="https://img.shields.io/badge/TypeScript-3178C6.svg?style=for-the-badge&logo=TypeScript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/GitHub%20Actions-2088FF.svg?style=for-the-badge&logo=GitHub-Actions&logoColor=white" alt="GitHub%20Actions">
  <img src="https://img.shields.io/badge/Lit-324FFF.svg?style=for-the-badge&logo=Lit&logoColor=white" alt="Lit">
</p>
<br>

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Documentation](#documentation)
- [Themes and Styling](#themes-and-styling)
- [Project Roadmap](#project-roadmap)
- [Contributing](#contributing)

## Overview

A custom card for Home Assistant that provides a comprehensive room overview, including climate information, device states, and problem indicators. The card displays room temperature, humidity, connected devices, and entity states in an organized flexible layout.

## Features

### Sensor Averaging

Automatically calculates and displays averaged sensor readings by device class:

- **Individual sensors**: Display specific sensors in your preferred order
- **Averaged sensors**: Show area-wide averages for device classes (temperature, humidity, etc.)
- **Room totals**: Power, energy, and similar sensors are added together
- **Smart grouping**: Groups sensors by unit of measurement for accurate averaging

### Climate Information

The card can display climate-related information and apply visual styling based on temperature and humidity thresholds.

#### Climate Thresholds

You can configure temperature, humidity, and mold thresholds to trigger visual indicators:

```yaml
thresholds:
  temperature:
    - value: 80 # °F (optional - defaults to 80) or entity ID (e.g., sensor.temp_threshold)
      operator: gt # Comparison operator (optional - default: gt)
      # entity_id is optional - if omitted, uses averaged temperature sensor
  humidity:
    - value: 60 # % (optional - defaults to 60) or entity ID (e.g., sensor.humidity_threshold)
      operator: gt # Comparison operator (optional - default: gt)
      # entity_id is optional - if omitted, uses averaged humidity sensor
  mold: 50 # % (no default - shows whenever mold sensor is present)
```

**Simple Configuration**: All fields are optional! You can skip properties or the whole section to use all defaults (80°F for temperature, 60% for humidity, `gt` operator, averaged sensor). Or specify only the fields you want to customize.

**Specific Sensors**: If you need to check a specific sensor instead of the average, add `entity_id` to the threshold entry.

**Dynamic Thresholds**: The `value` field can be either a numeric value or an entity ID. When using an entity ID, the threshold value is read from the entity's state, allowing for dynamic threshold configuration.

**Multiple Thresholds**: You can configure multiple threshold entries for temperature and humidity, each checking different sensors with different values and operators.

**Comparison Operators**: Use `gt` (>), `gte` (>=), `lt` (<), `lte` (<=), or `eq` (=) to control when thresholds trigger. Perfect for heating scenarios (use `lt` for temperature) or medical conditions (use `lt` for low humidity).

**Mold Indicator**: When mold levels exceed the threshold, an animated indicator appears in the bottom left area near problem entities with pulsing effects and warning symbols.

#### Example: Using Multiple Thresholds

```yaml
thresholds:
  temperature:
    - value: 75 # Uses averaged temperature sensor
      operator: gt
    - entity_id: sensor.bedroom_temp # Also check specific sensor
      value: 70
      operator: gt
  humidity:
    - value: 50 # Uses averaged humidity sensor
      operator: gt
```

In this example, the card will trigger the hot border if either the averaged temperature exceeds 75°F or the bedroom temperature exceeds 70°F.

### Entity Status

- Color-coded icons indicating entity states
- Interactive icons with tap/double tap/hold actions
- Climate entity colors with automatic state detection
- RGB color support for accurate light representation

![Entity Icons](assets/icons.webp)

📖 **See [Entity Icons Example](advanced/README-EXAMPLES.md#entity-icons) for configuration details.**

### Entity Badges

Small overlay icons that appear on entity icons to provide additional visual information:

- **Multiple Badges**: Up to 4 badges per entity, positioned at any corner
- **Display Modes**: Always visible, Home Assistant style, or state-based matching
- **Flexible Configuration**: Show entity state icons or custom icons based on conditions
- **Related Entities**: Badges can display information from different entities
- **State Matching**: Supports attribute-based matching for advanced use cases

![Entity Badges](assets/badges.webp)

📖 **See [Badge Configuration](configuration/BADGE-CONFIGURATION.md) for complete documentation.**

### Mode Select

Switch climate and water heater modes right from the entity column:

- **Stacked buttons**: one button per mode, using Home Assistant's icons and colors
- **Menu**: keep a single icon and tap it for a list of modes
- **Pick and order** which modes show

| Stacked buttons                     | Menu                                  |
| ----------------------------------- | ------------------------------------- |
| ![Buttons](assets/mode-select.webp) | ![Menu](assets/mode-select-menu.webp) |

📖 **See [Mode Select](configuration/MODE-SELECT-CONFIGURATION.md) for configuration details.**

### Entity and sensor labels

Optional captions under entity icons (`show_entity_labels`) or beside climate sensors:

- **Plain text** — fixed captions such as `Kitchen` or `Door`
- **Jinja templates** — any `label` on entities, sensors, **states**, or **thresholds** (e.g. show another sensor’s temperature under a light)
- **Priority** — state/threshold label → entity/sensor `label` → attribute → name or formatted state

📖 **See [Label templates (Jinja)](configuration/LABEL-TEMPLATES.md)** · [Entity labels](configuration/ENTITY-CONFIGURATION.md#entity-labels) · [Sensor labels](configuration/SENSOR-CONFIGURATION.md#labels-for-sensors)

### Problem Detection

- Automatically detects entities labeled as "problem" in the area
- Shows count of problem entities with color-coded indicators
- Red for active problems, green for no active problems
- **Clickable Indicator**: Click the problem indicator to view a detailed dialog listing all problem entities with their names, states, and active/inactive status
- **Entity Details**: Click any entity in the dialog to open its more-info dialog for detailed information
- **Mold Indicator**: Animated warning appears in the bottom left area when mold levels exceed thresholds

![Problem Detection](assets/problems.webp)

![Problem Dialog](assets/problem-dialog.webp)

![Problem Dialog Mobile](assets/problem-dialog-mobile.webp)

📖 **See [Problem Detection Example](advanced/README-EXAMPLES.md#problem-detection) for configuration details.**

### Alarm Detection

- **Any entity**: motion, doors, windows, smoke, gas, leaks, phones, input booleans
- **Presets** with default colors: `smoke`, `gas`, `water`, `occupancy`, `opening`, or a custom color
- **Match a state or value**: fire on a specific state, an attribute, or a number over a threshold
- **Conditions**: only fire when something else is true too, e.g. motion while nobody is home
- **Show what fired**: swap the room icon, tap to open the entity that set it off, or take over the whole card
- **Priority**: list order (the first active alarm wins)
- Per-alarm colors, and options to turn off the border, icon color or animations

![Alarms](assets/alarms-showcase.webp)

📖 **See [Alarm Configuration](configuration/OCCUPANCY-CONFIGURATION.md) for configuration details.**

### Room Statistics

- Shows total number of devices and entities in the room
- Automatic entity discovery based on area assignment
- Configurable display options

### Multiple Sensor Layouts

Choose from different sensor display options:

- **Default**: In the label area alongside room statistics
- **Stacked**: Vertically stacked in the label area
- **Bottom**: At the bottom of the card for maximum visibility

![Sensor Layouts](assets/sensors-styles.webp)

📖 **See [Sensor Layouts Examples](advanced/README-EXAMPLES.md#sensor-layouts) for configuration details.**

### Background Images

Multiple background image sources with automatic fallbacks:

- **Area Pictures**: Automatically uses area pictures from Home Assistant
- **Custom Images**: Static image files from local storage or URLs
- **Dynamic Entities**: Live images from camera, person, or image entities
- **Opacity Control**: Customizable transparency levels
- **Icon Background**: Apply background to room icon only for subtle effects
- **Disable Option**: Complete background image control

| area picture                      | entity picture                        | background picture                          |
| --------------------------------- | ------------------------------------- | ------------------------------------------- |
| ![area](assets/area-picture.webp) | ![entity](assets/entity-picture.webp) | ![background](assets/background-image.webp) |

📖 **See [Background Images Examples](advanced/README-EXAMPLES.md#background-images) for configuration details.**

📖 **See [Background Configuration](configuration/BACKGROUND-CONFIGURATION.md) for detailed examples and advanced usage.**

### RGB Color Support

Direct RGB color values from entities with `rgb_color` attributes for accurate color representation.

![RGB Light Colors](assets/light-rgb.webp)

📖 **See [RGB Color Support Example](advanced/README-EXAMPLES.md#rgb-color-support) for configuration details.**

### Custom Icon Color Integration

Support for the [custom-icon-color integration](https://github.com/Mariusthvdb/custom-icon-color):

- **Hex Colors**: Direct hex color specification (`#FF5733`)
- **Theme Colors**: Use theme color names (`red`, `blue`, `yellow`)
- **Color Priority**: Intelligent color precedence system
- **Cross-Theme Support**: Works with multiple theme systems

![Custom Icon Colors](assets/icon-color.webp)

📖 **See [Custom Icon Colors Example](advanced/README-EXAMPLES.md#custom-icon-colors) for configuration details.**

### Climate Entity Styling

Special styling for climate entities with automatic state detection:

- **State-Based Icons**: Automatic icons based on climate state (heat, cool, auto, etc.)
- **Color Coding**: Dynamic colors based on current operation mode
- **Border Indicators**: Visual climate threshold warnings
- **Skip Option**: Can be disabled for custom styling

### Advanced Feature Flags

Extensive customization options:

- **Hide Components**: Area stats, climate labels, room icons, sensor icons
- **Exclude Defaults**: Skip default entity discovery
- **Style Control**: Disable climate styling, entity styling
- **Layout Options**: Multiple sensor display layouts
- **Sticky Entities**: Keep entity positions stable even when state is unavailable (prevents UI layout shifts)

### Custom Styling

Customize the appearance with CSS styles the way you like.

- **Custom Styling**: Apply custom CSS styles to different card areas (title, stats, sensors, card container)
- **Precise Control**: Override theme defaults with specific colors, fonts, and layout properties
- **CSS Variables**: Support for CSS custom properties for advanced customization
- **Theme Integration**: Works alongside existing themes while allowing complete visual override

![styles](assets/custom-styles.webp)

📖 **See [Custom Styling Example](advanced/README-EXAMPLES.md#custom-styling) for configuration details.**

### Card Editor

Visual configuration interface:

- **Drag & Drop**: Easy entity management
- **Live Preview**: Real-time configuration preview
- **Schema Validation**: Built-in configuration validation
- **Auto-Discovery**: Automatic sensor and entity detection

![Card Editor](assets/editor.webp)

## Installation

### HACS (Recommended)

[![HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=homeassistant-extras&repository=room-summary-card&category=dashboard)

1. Open HACS in your Home Assistant instance
2. Click the menu icon and select "Custom repositories"
3. Add: `https://github.com/homeassistant-extras/room-summary-card`
4. Select "Dashboard" as the category
5. Click "Install"

### Manual Installation

1. Download `room-summary-card.js` from the [latest release](https://github.com/homeassistant-extras/room-summary-card/releases)
2. Copy to `www/community/room-summary-card/`
3. Add to your `configuration.yaml`:

```yaml
lovelace:
  resources:
    - url: /local/community/room-summary-card/room-summary-card.js
      type: module
```

## Quick Start

### Minimal Configuration

```yaml
type: custom:room-summary-card
area: living_room
```

### Card Editor

Use the visual editor for easy configuration:

![Card Editor Interface](assets/editor.webp)

The card automatically discovers and displays:

- Room light and fan entities (based on area naming)
- Problem entities (labeled with "problem")
- Individual temperature and humidity sensors (via `sensors` config)
- Averaged sensor readings by device class (via `sensor_classes` config)
- Device and entity counts

## Documentation

📚 **Detailed Documentation:**

- **[Configuration Guide](CONFIGURATION.md)** - Complete configuration options and examples
- **[Label templates (Jinja)](configuration/LABEL-TEMPLATES.md)** - Dynamic entity and sensor labels with Home Assistant templates
- **[Release notes](RELEASE_NOTES.md)** - What’s new (e.g. label templates)
- **[Theming Guide](THEMING.md)** - Theme support and color customization
- **[Advanced Usage](ADVANCED.md)** - Advanced features and entity attributes
- **[Troubleshooting](TROUBLESHOOTING.md)** - Common issues and solutions
- **[Build](BUILD.md)** - Build and Code Quality statistics

## Themes and Styling

The card supports multiple themes out of the box:

- **Default Home Assistant** themes
- **[UI Minimalist](https://ui-lovelace-minimalist.github.io/UI/)** theme
- **[iOS Themes](https://github.com/basnijholt/lovelace-ios-themes)**
- **[Frosted Glass](https://github.com/wessamlauf/homeassistant-frosted-glass-themes)** theme

### Theme Examples

| Theme         | Light                                             | Dark                                            |
| ------------- | ------------------------------------------------- | ----------------------------------------------- |
| Default HA    | ![HA Light](assets/default-light.webp)            | ![HA Dark](assets/default-dark.webp)            |
| UI Minimalist | ![Minimalist Light](assets/minimalist-light.webp) | ![Minimalist Dark](assets/minimalist-dark.webp) |
| Frosted Glass | ![Frosted Light](assets/frosted-light.webp)       | ![Frosted Dark](assets/frosted-dark.webp)       |

See the [Theming Guide](THEMING.md) for detailed color configuration and custom theme support.

## Contributing

- **💬 [Join the Discussions](https://github.com/homeassistant-extras/room-summary-card/discussions)**: Share your insights, provide feedback, or ask questions.
- **🐛 [Report Issues](https://github.com/homeassistant-extras/room-summary-card/issues)**: Submit bugs found or log feature requests for the `room-summary-card` project.
- **💡 [Submit Pull Requests](https://github.com/homeassistant-extras/room-summary-card/blob/main/CONTRIBUTING.md)**: Review open PRs, and submit your own PRs.
- **📣 [Check out discord](https://discord.gg/NpH4Pt8Jmr)**: Need further help, have ideas, want to chat?
- **🃏 [Check out my other cards!](https://github.com/orgs/homeassistant-extras/repositories)** Maybe you have an integration that I made cards for.

## License

This project is protected under the MIT License. For more details, refer to the [LICENSE](https://github.com/homeassistant-extras/room-summary-card/blob/main/LICENSE) file.

## Acknowledgments

- Built using [LitElement](https://lit.dev/)
- Inspired by Home Assistant's chip design
- Button-Card and Auto-Entities were a huge inspo
- Thanks to all contributors!

[![contributors](https://contrib.rocks/image?repo=homeassistant-extras/room-summary-card)](https://github.com/homeassistant-extras/room-summary-card/graphs/contributors)

[![ko-fi](https://img.shields.io/badge/buy%20me%20a%20coffee-72A5F2?style=for-the-badge&logo=kofi&logoColor=white)](https://ko-fi.com/N4N71AQZQG)

## Build & Code Quality

## Check out **[Build Documentation](BUILD.md)**!

<p align="center">
    <em>Built and maintained by <a href="https://curiouscat.consulting/projects/ha-room-summary-card?utm_source=github-room-summary-card&utm_medium=docs-site&utm_campaign=oss-presence&utm_content=footer">Curious Cat Consulting</a></em>
</p>
