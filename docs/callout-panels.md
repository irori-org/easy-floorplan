# Callout panels

Back to the [README](../README.md).

A callout panel is a small card on the plan that lists readings, with a line to the room, furniture or roof they belong to. It works in 2D and 3D.

![Callout panels on a 2D floorplan](img/2d-panels.png)

## Example configuration

```yaml
floors:
  - id: 1st
    name: First Floor
    panels:
      # Room climate panel, anchored to the living room
      - id: living_room_panel
        targetType: area
        targetId: living_room
        style: card
        x: 180
        'y': 140
        title: Living Room
        metrics:
          - entity: sensor.living_room_temp
            label: Temperature
            icon: mdi:thermometer
          - entity: sensor.living_room_humidity
            label: Humidity
            icon: mdi:water-percent
          - entity: sensor.living_room_co2
            label: Air Quality
            icon: mdi:molecule-co2
            unit: ppm

      # Compact workstation monitor, anchored to a furniture piece
      - id: workstation_panel
        targetType: furniture
        targetId: desk_pc
        style: hud
        color: "#ff9100"
        x: 680
        'y': 220
        title: Workstation
        metrics:
          - entity: sensor.workstation_power
            label: Power Draw
            icon: mdi:flash
          - entity: sensor.workstation_cpu_temperature
            label: CPU Temp
```

## Configuration reference

### Panel options

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `id` | `string` | *(required)* | Unique identifier for the panel. |
| `x` | `number` | *(required)* | Horizontal center coordinate on the canvas. |
| `y` | `number` | *(required)* | Vertical center coordinate on the canvas. |
| `title` | `string` | optional | Header title. Defaults to the linked area name, furniture type, or `Telemetry`. |
| `style` | `string` | `"card"` | `"card"` (follows your theme), `"minimal"` (rounded dark card), `"pill"` (one compact row) or `"hud"` (dark, with cut corners). |
| `color` | `string` | optional | Accent hex/CSS color for borders, leader line, icons, and indicator glow. |
| `targetType` | `string` | `"floor"` | What the panel points to: `"area"`, `"furniture"`, `"roof"`, `"fixed"`, or `"floor"`. |
| `targetId` | `string` | optional | Target ID of the referenced area, furniture piece, or roof. |
| `anchor` | `{ x: number, y: number }` | optional | Explicit canvas coordinates for the leader line anchor point (used with `fixed` or as an override). |
| `showTitle` | `boolean` | `true` | Set to `false` to hide the panel header title row. |
| `showIcons` | `boolean` | `true` | Set to `false` to hide icons across all metrics in this panel. |
| `showLabels` | `boolean` | `true` | Set to `false` to hide metric labels / friendly names and show only the numbers. |
| `showLeaderLine` | `boolean` | `true` | Set to `false` to hide the SVG connecting line to the anchor point. |
| `showIn2D` | `boolean` | `true` | Set to `false` to hide the panel in 2D top-down view. |
| `showIn3D` | `boolean` | `true` | Set to `false` to hide the panel in 3D perspective / stacked view. |
| `showOnlyWhenZoomed` | `boolean` | `false` | When `true`, only renders when zoomed into the associated room. |
| `metrics` | `FloorInfoPanelMetric[]` | `[]` | List of metric rows displayed inside the panel. |

### Metric options

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `entity` | `string` | *(required)* | Home Assistant entity ID providing state. Rows without an entity are omitted. |
| `attribute` | `string` | optional | Entity state attribute name to display instead of the primary state value. |
| `label` | `string` | optional | Row label. Defaults to the entity's name as Home Assistant's own cards show it, or the entity ID. |
| `unit` | `string` | optional | Unit override (e.g., `°C`, `W`, `%`). Defaults to entity `unit_of_measurement`. |
| `icon` | `string` | optional | MDI icon override (e.g., `mdi:thermometer`). Defaults to entity `icon`. Set to `"none"` to hide. |
| `showIcon` | `boolean` | `true` | Set to `false` to hide the icon for this specific metric row. |

### Anchor targets (`targetType`)

`targetType` sets what the panel's line points to:

| `targetType` | The line points to | Clicking the panel |
| --- | --- | --- |
| `area` | The room in `targetId`, or the room the panel is in or nearest to. | Zooms into the room. |
| `furniture` | The furniture piece, and follows it when you move it. | Zooms into the room around it, if any. |
| `roof` | The middle of the roof. | Zooms into the room under it, if any. |
| `fixed` | The point in `anchor: { x, y }`. | Does nothing. |
| `floor` | Nothing, unless you set an `anchor`. | Does nothing. |

## In the 3D view

<a name="3d-perspective--roof-stacking"></a>
Panels stand at the height of their floor. A panel on a roof shows only in the 3D view of an outdoor
floor, and hides together with its roof when you zoom into the room below. It suits solar output or
a weather station.

![Callout panels in the 3D view](img/3d-panels.png)

## Theming and CSS custom properties

<a name="theming--css-custom-properties"></a>
Set these variables with card-mod or in a theme:

| CSS Variable | Default | Description |
| --- | --- | --- |
| `--fp-panel-bg` | Chamfered dark navy / card background | Panel container background color |
| `--fp-panel-text` | Primary theme text (`var(--primary-text-color)`) for `card`; `#fff` for `hud`/`minimal`/`pill` | Primary text and reading value color |
| `--fp-panel-accent` | `#00e5ff` (or panel `color`) | Accent glow, borders, status dots, and leader lines |
| `--fp-panel-border` | Translucent border | Card border styling |

With `appearance: line-art`, panels get a white background and dark text; the leader line and
accents keep their color.

## Visual editor support

Choose **+ Add → Panel**. The new panel links to the room it is in. Drag it where you want it, then
set its title, style, color, target and readings in the inspector.

![A panel selected in the editor, with its settings in the inspector](img/panel-configuration.png)
