# Mode Select Configuration

![Climate modes stacked in the entity column](../assets/mode-select.webp)

Set `mode_select: true` on a climate or water heater entity. Its icon becomes
Home Assistant's own mode selector, stacked vertically. Each mode takes one
icon slot, so 4 modes fill a column and 2 modes leave room for 2 more icons.
Tap a mode to switch to it.

```yaml
type: custom:room-summary-card
area: living_room
entities:
  - entity_id: climate.living_room
    mode_select: true
```

## Menu style

Set `style: menu` to keep the entity's normal icon in one slot. Tapping it
opens a list of the modes, with the current one highlighted.

![Climate mode menu open under its icon](../assets/mode-select-menu.webp)

```yaml
entities:
  - entity_id: climate.living_room
    mode_select:
      style: menu
```

| Option  | Default   | What it does                                                       |
| ------- | --------- | ------------------------------------------------------------------ |
| `style` | `icons`   | `icons` stacks one button per mode; `menu` is one icon with a list |
| `modes` | all modes | Modes to show, in your order                                       |

## Pick and order the modes

List `modes` to show only some of them, in your order. Works with both styles. Modes the entity
doesn't offer are skipped.

![Two climate modes above a light and a fan](../assets/mode-select-modes.webp)

```yaml
entities:
  - entity_id: climate.living_room
    mode_select:
      modes: [cool, off]
  - light.living_room
  - fan.living_room
```

Water heaters work the same way with their operation modes:

```yaml
entities:
  - entity_id: water_heater.tank
    mode_select:
      modes: [eco, electric, off]
```

In the visual editor, open the entity and pick a style, modes (drag to
reorder), or both under **Mode Select**. With no modes picked, every mode
shows. Clear both to turn it off.

## Styling

![Water heater modes with smaller icons and squarer corners](../assets/mode-select-styled.webp)

For the stacked buttons, under `styles.entities`:

| Variable                       | Default             | What it does                                           |
| ------------------------------ | ------------------- | ------------------------------------------------------ |
| `--user-mode-select-icon-size` | half the icon width | Size of the mode icons                                 |
| `--user-mode-select-radius`    | `999px` (pill)      | Corner radius of the selector and its buttons          |
| `--user-entity-icon-size`      | `100%`              | Width, shared with the round entity icons              |
| `--user-entities-wrap`         | `4`                 | Rows per column; a selector never spans more than this |

```yaml
styles:
  entities:
    --user-mode-select-icon-size: 22px
    --user-mode-select-radius: 12px
```

The active mode uses Home Assistant's state color for it (e.g.
`--state-climate-cool-color`), like the tile card.

## Notes

- Stacked buttons with more modes than rows per column squeeze into one
  column. Use `modes` to show fewer, or `style: menu`.
- Stacked buttons replace the entity's icon, so its tap/hold actions, badges
  and state label don't apply.
- The menu keeps the icon with its styles, badges and label, but tapping always
  opens the list; hold and double tap do nothing.
- Only entities in the entity column; not the room's main `entity`.
