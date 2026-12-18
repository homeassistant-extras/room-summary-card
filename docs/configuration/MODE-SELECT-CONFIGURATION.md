# Mode Select Configuration

<!-- TODO: screenshot — mode select with all climate modes in the entity column (docs/assets/mode-select.webp) -->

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

## Pick and order the modes

List `modes` to show only some of them, in your order. Modes the entity
doesn't offer are skipped.

<!-- TODO: screenshot — two modes plus two regular icons in one column (docs/assets/mode-select-modes.webp) -->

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

In the visual editor, open the entity and pick modes under **Mode Select**
(drag to reorder). Clearing every mode turns it off. `mode_select: true`
(every mode) is YAML only.

## Styling

<!-- TODO: screenshot — styled mode select (smaller icons, square corners) (docs/assets/mode-select-styled.webp) -->

Under `styles.entities`:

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

- Entities with more modes than rows per column squeeze into one column. Use
  `modes` to show fewer.
- The selector replaces the entity's icon, so the entity's tap/hold actions,
  badges and state label don't apply to it.
- Only entities in the entity column; not the room's main `entity`.
