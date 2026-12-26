# Floorplan 3D Card

A lightweight, phone-first, raised-wall SVG floor plan card for Home Assistant.

![Floorplan 3D Card preview](docs/preview.png)

## Features

- **Configurable angled 3D view:** Tune `rotation`, `tilt`, `wall_height`, and `lower_offset` in YAML or the visual card editor.
- **Live room layers:** Switch between **Lights**, **Temperature**, and **Security** locally on each device without touching Home Assistant state.
- **Accurate state handling:**
  - Lights scale room glow by brightness and reflect `rgb_color` when reported.
  - Occupancy pulses softly; `unknown` / `unavailable` sensors render as **no data** (hatched), never as empty.
  - Openings (doors, windows, garage doors) highlight when open.
  - Vehicles render only when their presence entity reports `home` (or your configured state), with an optional charging indicator.
- **Architectural detail:** Optional panelled interior doors (`single` or `double` French doors), static architectural windows, open-concept room transitions, and semi-real vehicle silhouettes (`color`, `body_style`, `facing`).
- **Tap & hold:** Tap opens a room action (defaults to `#<room-id>` for pop-up sheets); hold toggles that room's lights only.
- **Accessible & smooth:** Uses SVG gradients (no blur filters), honours `prefers-reduced-motion`, provides keyboard focus and screen-reader labels, and ensures ≥44 px tap targets on small rooms.

## Installation

Install through the Home Assistant **Marketplace** (or HACS) by adding this repository as a custom frontend repository.

## Example configuration

```yaml
type: custom:floorplan-3d-card
view:
  rotation: -9
  tilt: 46
  wall_height: 28
  lower_offset: 46
default_layer: lights
show_legend: true
rooms:
  - id: living
    name: Living Room
    icon: mdi:sofa
    polygon: [[0, 140], [240, 140], [240, 280], [0, 280]]
    lights:
      - light.living_room_main
    occupancy:
      - binary_sensor.living_room_occupancy
    temperature: sensor.living_room_temperature
    tap_action:
      action: navigate
      navigation_path: "#living"
  - id: kitchen
    name: Kitchen
    icon: mdi:stove
    polygon: [[0, 0], [140, 0], [140, 140], [0, 140]]
    lights:
      - light.kitchen_lights
  - id: bedroom
    name: Bedroom
    icon: mdi:bed
    polygon: [[140, 0], [280, 0], [280, 140], [140, 140]]
    lights:
      - light.bedroom_lights
edges:
  - rooms: [kitchen, living]
    kind: open
openings:
  - id: front_door
    name: Front door
    entity: binary_sensor.front_door
    segment: [[100, 280], [140, 280]]
    kind: door
```

## Development

```bash
npm install
npm run typecheck
npm test
npm run build
```
