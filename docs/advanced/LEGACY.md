# Legacy Configuration Support

The card maintains backward compatibility with older configuration formats:

### Legacy Sensor Configuration (Deprecated)

```yaml
# Old way (still works but deprecated)
temperature_sensor: sensor.custom_temperature
humidity_sensor: sensor.custom_humidity

# New way (recommended)
sensors:
  - sensor.custom_temperature
  - sensor.custom_humidity
```

### Migration Notes

- Legacy `temperature_sensor` and `humidity_sensor` properties still work
- They will be combined with the new `sensors` array if both are present
- Plan to migrate to `sensors` array as legacy properties may be removed in future versions

### Legacy Alarm Keys (Deprecated)

```yaml
# Old way (still works but deprecated)
smoke:
  entities:
    - binary_sensor.kitchen_smoke
gas:
  entities:
    - binary_sensor.kitchen_gas
water:
  entities:
    - binary_sensor.kitchen_leak
occupancy:
  entities:
    - binary_sensor.kitchen_motion
  card_border_color: '#4CAF50'

# New way (recommended)
alarms:
  - type: smoke
    entities:
      - binary_sensor.kitchen_smoke
  - type: gas
    entities:
      - binary_sensor.kitchen_gas
  - type: water
    entities:
      - binary_sensor.kitchen_leak
  - type: occupancy
    entities:
      - binary_sensor.kitchen_motion
    card_border_color: '#4CAF50'
```

- Each old key becomes an `alarms` entry with the matching `type`; `card_border_color`, `icon_color` and `options` carry over unchanged
- Old keys are checked after the `alarms` list, in their old priority order: smoke, gas, water, occupancy
- If you put a door or window on `gas:` for its orange border, use `type: opening` (amber) or a custom entry with `color: orange` instead
- See [Alarm Configuration](../configuration/OCCUPANCY-CONFIGURATION.md) for the full `alarms` format
