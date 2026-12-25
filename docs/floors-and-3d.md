# Floors and 3D

The floor buttons, the 3D view, roofs, and the whole house in one view.

Back to the [README](../README.md).

- [Floor switcher](#floor-switcher): its [look](#floor-button-appearance),
  [position](#where-the-floor-switcher-sits) and [summaries](#floor-summaries)
- [3D view](#3d-view): [wall height](#wall-height) and
  [detailed furniture](#detailed-3d-furniture)
- [Roofs](#roofs)
- [The whole house in 3D](#the-whole-house-in-3d)

To add a floor, see [Add a floor](editor-tasks.md#add-a-floor). For the settings of a floor, see
[Floor](configuration.md#floor).

## Floor switcher

A plan with more than one floor shows a button for each. The buttons use each floor's `short`
name if it has one, and its `color` while it is the floor on show.

### Floor button appearance

**Project → Plan → Floor switcher → Style → Dashboard buttons** gives larger buttons in your Home
Assistant theme's colors. The default, *Classic*, keeps small labels in the plan's skin.
**Layout** is a row or a column. *Automatic* is a column, or a row with
[`compactHeader`](appearance.md#compact-header).

![The same floorplan with classic floor labels and dashboard buttons](../assets/issue-353/comparison.jpg)

```yaml
type: custom:easy-floorplan-card
floorSwitcher:
  style: buttons
  layout: horizontal
```

For a custom look, set the switcher variables through your theme or
[card-mod](https://github.com/thomasloven/lovelace-card-mod). They affect only floor
buttons, leaving device badges and the rest of the plan's skin alone:

```yaml
card_mod:
  style: |
    ha-card {
      --fp-floor-switcher-background: var(--secondary-background-color);
      --fp-floor-switcher-color: var(--primary-text-color);
      --fp-floor-switcher-active-background: #00695c;
      --fp-floor-switcher-active-color: white;
      --fp-floor-switcher-border-radius: 24px;
      --fp-floor-switcher-border-width: 0px;
      --fp-floor-switcher-padding: 12px 20px;
      --fp-floor-switcher-gap: 8px;
      --fp-floor-switcher-box-shadow: none;
    }
```

All variables below start with `--fp-floor-switcher-`. Unset values come from the
selected preset; explicit values override the preset and per-floor active color.

| Suffix | Controls |
| --- | --- |
| `background`, `color`, `border-color` | Resting button colors |
| `active-background`, `active-color`, `active-border-color` | Selected button colors; active border defaults to the active background |
| `border-width`, `border-radius`, `box-shadow` | Outline, corners and shadow |
| `padding`, `gap` | Space inside and between buttons |
| `font-size`, `font-weight` | Label typography |
| `min-height`, `max-width` | Button dimensions; dashboard buttons default to at least 44px high, both styles limit labels to 120px wide |

For CSS beyond these variables, card-mod can target `.floor-switcher`, `.floor-button`,
`.floor-button.active`, or `[data-floor-id="your-floor-id"]`. For example:

```yaml
card_mod:
  style: |
    .floor-switcher .floor-button {
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .floor-switcher [data-floor-id="ground"].active {
      background: linear-gradient(120deg, #00695c, #0277bd);
      color: white;
      border-color: transparent;
    }
```

Stylesheets outside the card can use the CSS parts `floor-switcher`, `floor-button` and
`floor-button-active`, for example
`easy-floorplan-card::part(floor-button) { border-radius: 0; }`.

### Where the floor switcher sits

The buttons start in the plan's top-right corner. To move them, drag the switcher in the editor,
or set X and Y under **Project → Plan → Floor switcher**. **Back to the corner** resets it.

![The same plan twice: the switcher over the bedroom, and moved down into the empty hall](img/floor-switcher-position.png)

```yaml
type: custom:easy-floorplan-card
floorSwitcher: { 'x': 200, 'y': 152 }
```

The position is in canvas units, so it stays in the same part of the house on every screen and
turns with `rotation`. It can be outside the plan. The switcher stays put when you zoom into a
room.

### Floor summaries

Each floor button can show its floor's climate, presence, lights that are on and open windows.

```yaml
type: custom:easy-floorplan-card
floorSummary:
  enabled: true
  decimals: 1
  metrics:
    - temperature
    - humidity
    - presence
    - lights
    - windows
floors:
  - id: ground
    name: Ground Floor
    summary:
      enabled: true
      temperatureEntity: sensor.ground_floor_mean_temp # optional helper override
      humidityEntity: sensor.ground_floor_humidity     # optional helper override
      presenceEntity: binary_sensor.ground_presence    # optional helper override
```

In the editor, open the gear beside the floor name and turn on **Summary enabled**. The optional
**Temp helper**, **Humidity helper** and **Presence helper** then appear.

![Floor Settings Popover](img/floor-summary-popover.png)

A plan with one floor has no switcher, but shows a single button when its summary is on.

<a name="automatic-sensor-discovery"></a>
**Where the figures come from.** A helper entity you set always wins. A Min/Max helper that
averages the floor's thermometers is the best choice for temperature. Without one, the card uses
the sensors it finds in three places:

- entities on that floor of the plan;
- the Home Assistant areas linked to its rooms;
- the areas on its linked Home Assistant floor (`haFloor`).

| Figure | Entities counted |
| --- | --- |
| Temperature | Sensors with device class `temperature` or a °C/°F unit, and `climate` entities. Mixed units are converted to the first one found |
| Humidity | Sensors with device class `humidity`, and `climate` entities that report humidity |
| Presence | Occupancy, motion and presence sensors, people and device trackers. The number counts people only |
| Lights | Lights that are on |
| Windows | Openings on the plan, and door, window, garage door and opening sensors, that are open |

| Key | Where | Description |
| --- | --- | --- |
| `floorSummary.enabled` | card | Show summaries on every floor (default `false`). |
| `floorSummary.metrics` | card | Which of `temperature`, `humidity`, `presence`, `lights`, `windows` to show (default: all five). |
| `floorSummary.decimals` | card | Decimal places for temperature (default `1`). |
| `summary.enabled` | floor | Turn this floor's summary on or off, whatever the card setting. |
| `summary.temperatureEntity` / `humidityEntity` / `presenceEntity` | floor | Use this entity instead of the sensors found. Setting one also turns the summary on for that floor. |
| `summary.excludeEntities` | floor | Entity ids to leave out, such as a garage thermometer. |
| `summary.customText` | floor | Your own text, with `{temp}`, `{humidity}`, `{presence}`, `{lights}` and `{windows}` as placeholders. Setting it also turns the summary on for that floor. |

## 3D view

Choose **Project → View → View → View: 3D isometric** to see the plan from a corner. The editor
stays flat, and nothing in your plan changes.

```yaml
view: 3d          # 2d is the default
wallHeight: 60    # canvas units, from 0 to 400
wallOpacity: 0.65 # 0 = invisible, 1 = solid (default)
rotation: 90      # optional: choose the viewing corner
```

<a name="isometric-rendering"></a>

- Doors, windows and shutters stand in the walls and move with their entities. Taps work as in
  2D.
- Room colors, light and background images lie on the floor.
- Furniture is a plain block unless you turn on [detailed models](#detailed-3d-furniture).
- To see more of a room, lower **Wall height** or **Wall opacity**. A height of `0` draws the
  walls flat on the floor.
- A window's [`sill`](configuration.md#opening-door--window--skylight--passage) sets how high its
  glass starts: `0` at the floor, `0.6` for a high window.

To let people switch between 2D and 3D and turn the plan on the card itself, see
[view controls](appearance.md#live-appearance-and-view-controls).

| Doors and windows closed | Doors and windows open |
| --- | --- |
| ![3D view with closed doors and windows](img/3d-view-closed.png) | ![3D view with open doors and windows](img/3d-view-open.png) |

![Night view with a lit reading lamp](img/3d-view-night.png)

Two roof windows, one with its blind down and one open:

![The demo plan in 3D](img/3d-view-demo.png)

Where objects cross each other, one may be drawn in front of the other by mistake. Sharp wall
corners can show a faint darker patch when the walls are see-through.

### Wall height

Select a wall and set its **Height** to make it higher or lower than the rest, for a half-wall or
a counter:

```yaml
walls:
  - id: wall_bar
    x1: 100
    y1: 150
    x2: 180
    y2: 150
    height: 30
```

`height` is from `0` to `400` canvas units. Doors and windows on the wall follow its height.

### Detailed 3D furniture

Turn on **3D furniture** under **Project → View → View**, shown once the view is 3D. Awnings,
curtains and custom symbols without a 3D model stay plain blocks.

```yaml
view: 3d
wallHeight: 60
furniture3d: true
furnitureSeparateSection: true
furnitureSectionHeight: 180
```

Models are cut off at the wall height. To show more of them, turn on **Separate furniture cut
height** and set **Furniture cut height** (0 to 400 canvas units, default 180).

| Default blocks | Detailed models, cut 220 | Separate cut 100 |
| --- | --- | --- |
| ![Default block furniture](img/furniture-3d-off.png) | ![Four detailed furniture models](img/furniture-3d-full.png) | ![Models with a separate cut at 100](img/furniture-3d-cut.png) |

![Bed, bunk bed, vanity and indoor palm from two angles](img/furniture-3d-complex.png)

More models: [air handler, rug, water heater and stairs](img/furniture-3d-details.png) and a
[corner shower](img/furniture-3d-corner-shower.png).

Each piece can set its own **3D height** (`height3d`) and
[height above the floor](configuration.md#per-piece-mounting-height). To give your own symbol a
model, see the [symbol guide](../furniture/README.md#optional-3d-models-version-1).

## Roofs

![A stacked house with cross-gable roofs and a courtyard](img/3D_house_rendering.png)

Roofs are drawn on the floor they cover and appear in [the whole house in 3D](#the-whole-house-in-3d).

```yaml
floors:
  - id: 2nd
    walls: [...]
    areas: [...]
    roofs:
      - id: house_roof
        type: gable            # flat | gable | hip | shed
        points:
          - { 'x': 100, 'y': 120 }
          - { 'x': 700, 'y': 120 }
          - { 'x': 700, 'y': 420 }
          - { 'x': 100, 'y': 420 }
        height: 60             # ridge height above eaves
        overhang: 10           # optional eaves overhang
        color: "#8d6e63"       # optional color
      - id: shed_roof
        type: shed
        points: [...]
        highSide: top          # top | right | bottom | left (shed only)
```

<a name="drawing-and-editing-roofs"></a>
**Drawing.** Choose the **Roof** tool and hold, then drag a rectangle, or click each corner and
then the first one again to close the shape. **Backspace** removes the last point and **Escape**
cancels. To cover a room, select it and choose **Create roof from room**.

**Editing.** Drag a roof to move it, or a corner to reshape it. The inspector links a roof to the
rooms under it, and a room to the roofs above it.

<a name="roof-types-and-options"></a>

| Type | Shape |
| --- | --- |
| `gable` | Two slopes meeting at a ridge |
| `hip` | Four slopes |
| `shed` | One slope |
| `flat` | A flat slab |

| Setting | What it does |
| --- | --- |
| `height` | Height of the ridge above the eaves, in canvas units (default 60% of the wall height). For a flat roof, its thickness (default `8`) |
| `overhang` | How far the roof extends past its outline (default `0`) |
| `ridge` | `horizontal` or `vertical`, for a gable or hip roof. By default it follows the longer side |
| `highSide` | The high edge of a shed roof: `top`, `right`, `bottom` or `left` |
| `elevation` | Height of the eaves. By default the roof rests on the walls |
| `color` | Roof color (default `#8d6e63`) |

For an L- or T-shaped house, draw overlapping rectangular roofs for the wings.
Use two gables or two hips. For hips, use the same eaves elevation on both wings.
The card trims the hidden slopes and draws a valley where the visible slopes meet.
The ridge heights can differ. The intersection includes each roof's overhang.
Roofs at different eaves elevations stay separate.

## The whole house in 3D

Add an outdoor floor and the 3D view shows every storey stacked, with roofs, ground and the
shadow of the building.

1. Add a floor and turn on **Project → Plan → Storey → Outdoor courtyard floor** (`isOutdoor`).
2. Set each floor's **Storey level**: `0` for the ground floor, `1` above it, `-1` for a basement.
   Without it, the card uses the level of the linked Home Assistant floor, then the order of
   your floors.
3. Give the outdoor floor the level it is at, normally that of the ground floor.
4. Draw the garden with the **Room** tool and set each area's **Room type**: lawn, patio, pool,
   terrace, driveway, garden or courtyard.
5. Draw [roofs](#roofs) on the floors they cover.
6. Set the view to **3D isometric** and choose the outdoor floor in the floor switcher.

Tap a roof to zoom into the room under it. The roof over that room is hidden until you zoom out.

- Walls and roofs are drawn 2.5 times higher here than on a single floor. A wall with its own
  **Height** keeps that height.
- Parts of a basement under the floors above are hidden. A ramp or garage door outside them stays
  visible.
- An SVG export of the outdoor floor contains that floor only, not the stacked house.

<a name="example-house"></a>
A ground floor with one roof over two rooms, and a garden with a covered patio:

```yaml
floors:
  - id: ground
    name: Ground floor
    level: 0              # Same level as the outdoor floor
    walls:
      - { id: w1, x1: 100, y1: 100, x2: 900, y2: 100 }
      - { id: w2, x1: 900, y1: 100, x2: 900, y2: 500 }
      - { id: w3, x1: 900, y1: 500, x2: 100, y2: 500 }
      - { id: w4, x1: 100, y1: 500, x2: 100, y2: 100 }
      - { id: w_div, x1: 500, y1: 100, x2: 500, y2: 500 } # Interior partition wall
    roofs:
      - id: whole_house_roof
        type: hip          # hip, gable, shed, or flat
        height: 40
        elevation: 60
        overhang: 12
        color: '#8d6e63'
        points:
          - { x: 100, 'y': 100 }
          - { x: 900, 'y': 100 }
          - { x: 900, 'y': 500 }
          - { x: 100, 'y': 500 }

    areas:
      - id: living_room
        name: Living Room
        showName: true
        color: var(--fp-color-living)
        opacity: 0.15
        points:
          - { x: 100, 'y': 100 }
          - { x: 500, 'y': 100 }
          - { x: 500, 'y': 500 }
          - { x: 100, 'y': 500 }

      - id: kitchen
        name: Kitchen
        showName: true
        color: var(--fp-color-kitchen)
        opacity: 0.15
        points:
          - { x: 500, 'y': 100 }
          - { x: 900, 'y': 100 }
          - { x: 900, 'y': 500 }
          - { x: 500, 'y': 500 }

  - id: outside
    name: Outside & Courtyard
    level: 0              # Base level
    isOutdoor: true       # draws the whole house in 3D
    walls:
      - { id: fence_1, x1: 0, y1: 0, x2: 1000, y2: 0 }
    roofs:
      - id: patio_roof
        type: shed             # Patio can have its own shed/pergola roof
        highSide: top
        height: 20
        elevation: 60
        color: '#a1887f'
        points:
          - { x: 800, 'y': 460 }
          - { x: 1000, 'y': 460 }
          - { x: 1000, 'y': 600 }
          - { x: 800, 'y': 600 }
    areas:
      - id: patio_zone
        name: Patio
        showName: true
        zoneKind: patio
        points:
          - { x: 800, 'y': 460 }
          - { x: 1000, 'y': 460 }
          - { x: 1000, 'y': 600 }
          - { x: 800, 'y': 600 }

      - id: lawn_zone
        name: Garden Lawn
        showName: true
        zoneKind: lawn
        points:
          - { x: 0, 'y': 0 }
          - { x: 1000, 'y': 0 }
          - { x: 1000, 'y': 460 }
          - { x: 0, 'y': 460 }
```

For a larger example with a basement, cross-gable roofs and a gazebo, see
[`3floorHouse.yaml`](../src/fixtures/3floorHouse.yaml).
