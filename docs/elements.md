# Elements and controls

Back to the [README](../README.md). For saving and locking your work, see the
[editor guide](editor.md); for every YAML key, see the [configuration reference](configuration.md).

Everything you place on the plan is an **element**: **devices**, **doors, windows,
skylights & passages**,
**furniture**, **text**, **areas** and **trackers**. Select, move, nudge, copy/paste,
duplicate and delete them; each floor holds its own set.

- [Devices](#devices), with [labels](#labels), [badges](#badges) and
  [more readings](#more-readings-per-device)
- [Doors, windows, skylights and passages](#doors-windows-skylights--passages)
- [Balcony railings](#balcony-railings)
- [Areas](#areas)
- [Furniture](#furniture)
- [Live position trackers](#live-position-trackers)
- [Animations](#animations): [press feedback](#press-feedback),
  [presence ripples](#presence-ripples), [profile pictures](#profile-pictures) and
  [fans](#fans)

<img width="1161" height="596" alt="Example floorplan with rooms, furniture and Home Assistant devices" src="https://github.com/user-attachments/assets/69c6c865-4eeb-4878-914b-182b2c31b63b" />

## Devices

A **device** puts a Home Assistant entity on the plan. Add one with **+ Add → Device**, then
pick its **Entity** in the **Selection** inspector. A device without an entity is a plain
badge that does nothing when tapped, for hardware Home Assistant does not know about.

**Tapping.** Lights, switches, fans and `input_boolean`s toggle. Everything else opens the
more-info dialog, covers included, so a stray tap cannot move a shutter. Set **Tap action** to
*Toggle* to change that.

**Look.** You can override the **icon**, **name**, **size** and rotation. Without an override,
the icon follows the entity's device class, so a lock shows `mdi:lock` or `mdi:lock-open`.

**Hiding.** **Only when active** hides the device on the card while its entity is off, idle or
unavailable. See [Visibility](behavior.md#visibility) for the other ways to hide one.

<img width="240" height="358" alt="Device labels and icons changing with entity state" src="https://github.com/user-attachments/assets/11d359b6-de8c-483c-8763-105ddf7d915b" />

### Labels

- **Show state** shows the value (on by default for sensors), formatted as Home Assistant does
  it. **Show name** adds the name: `Name · state`.
- **One line each** (`labelBreak`) puts the name, state and readings on their own centred lines
  instead of joining them with ` · `.
- **Label size** sets the font size.
- **Label position** is **Below** (default), **Above**, **Left**, **Right** or **Auto**. Auto
  picks the side that covers the least of the plan. In the 3D view it stays below.
- **Disable label color** keeps the text in the theme's color while the badge still changes.
  Turn on **Own color** underneath to pick a fixed one:

  | YAML key | Type | Description |
  | :--- | :--- | :--- |
  | `disableLabelColor` | boolean | Keep the label in the theme's default color. |
  | `useCustomLabelColor` | boolean | Use a fixed color instead. Only read when `disableLabelColor` is on. |
  | `labelCustomColor` | string | The fixed color, such as `#ff0000` or `red`. |

  ```yaml
  disableLabelColor: true
  useCustomLabelColor: true
  labelCustomColor: "#00ff00"
  ```

In the editor, a device with no label shows a dimmed one so you can tell it apart.

### Badges

**Badge shows** picks what the badge holds:

- **Icon**: still, spinning or pulsing. See [Fans](#fans).
- **Value**: the reading itself, such as `21°`. It falls back to the icon when there is no
  number.
- **Picture**: see [Profile pictures](#profile-pictures).
- **Nothing**: the label alone.

For a value badge, **Badge decimals** is *Rounded* (one decimal below 10, whole numbers above),
a fixed **0** to **3**, or *Entity's precision*, which follows the display precision set in
Home Assistant.

**Fill the icon by its reading** fills the icon from the bottom up, for a level such as
humidity or battery charge. The editor offers it when the reading is a number and the badge
shows an icon:

```yaml
- id: bath_humidity
  entity: sensor.bathroom_humidity
  icon: mdi:water
  fill: true                 # 0–100, for a percentage
- id: energy_today
  entity: sensor.energy_today
  icon: mdi:lightning-bolt
  fill: { min: 0, max: 12 }  # full at 12 kWh
```

Set `min` above `max` to fill as the reading falls. Without a number, the plain icon is drawn.

### Colors by state

**Active color** is the badge color while the entity is on. **Color & icon by state** rules
change the badge, label and icon from the reading, on or off:

```yaml
stateColor:
  - { state: open, color: "#4caf50", icon: mdi:blinds-open }
  - { above: 26, color: red }
  - { color: white }   # default
```

An exact `state` beats a threshold, the highest matching `above` wins, and a rule with neither
is the default. `icon` is optional.

If several colors apply, the order is: state rules, Active color, the bulb's own color, the
theme. For a color while a device is **off**, see
[Colors for on and off](behavior.md#colors-for-on-and-off).

### More readings per device

One device can show several readings. Under **Readings → Sensor readings**, press
**+ Add entity** for each one:

```yaml
items:
  - id: study
    entity: sensor.study_temperature
    kind: sensor
    showName: true
    showState: true
    readings:
      - { entity: sensor.study_humidity }
      - { entity: sensor.study_pressure }
```

The label reads `Study · 21.5 °C · 48% · 1013 hPa`, in the order written.

| `entity` | `attribute` | Shows |
| --- | --- | --- |
| set | not set | That entity's state |
| set | set | That attribute of that entity |
| not set | set | That attribute of the device's own entity |
| not set | not set | Nothing |

<a name="readings-ignore-the-devices-show-state"></a>
**Show state** covers only the device's own entity. Turn it off on a smart plug, whose badge
color already says on or off, and the label shows just the readings.

<a name="bound-but-not-printed"></a>
**Choosing the badge's reading.** A value badge shows the first reading with a number.
**Badge reads** (`badgeEntity`) picks one: `primary` for the device's own entity, or a position
in `readings` starting at `0`. Set `showState: false` on a reading to use it in the badge
without repeating it in the label:

```yaml
- id: desk_plug
  entity: switch.desk_plug
  kind: switch
  badgeContent: value
  badgeEntity: 0             # the badge shows the power
  readings:
    - { entity: sensor.desk_plug_power, showState: false }
```

Hidden readings still count in the numbering. To show tenths on a thermostat, set
`badgeDecimals: 1`, or point the badge at its temperature sensor and set `badgeDecimals: auto`.

<a name="one-list-not-two-mechanisms"></a>
**Older plans.** `secondaryEntity` and `secondaryAttribute` still work. The card reads them as
the first entry in `readings`, and the editor rewrites them when you change a device's
readings. `badgeEntity: secondary` means position `0`.

## Doors, windows, skylights & passages

Pick **Door**, **Window** or **Passage** in the toolbar and click on or near a wall; it snaps
into place. A click with no wall in reach places nothing. A **Skylight** is in the ceiling, so
click anywhere in a room.

| Type | What it is |
| --- | --- |
| Door | A leaf in a wall. A swing door without a sensor is drawn open |
| Window | Glass in a wall. Without a sensor it is drawn shut |
| [Passage](#passages) | A gap in a wall with nothing in it |
| [Skylight](#roof-windows) | A roof window, with a **Length** and a **Width** |

### Following a sensor

Bind an **Entity**, such as a contact `binary_sensor`, a `cover` or a
[lock](behavior.md#doors-on-locks), and the opening shows its real state. A cover that reports
`current_position` is drawn partly open.

When you bind an entity in the editor, its device class sets the type and motion: a `window` cover
becomes a window, a `blind` a slider, a `garage` or `shutter` a roll-up. Skylights and passages
are left alone. For any other opening, bind the entity first, then set the type and motion.

- **Second leaf** takes a second sensor for anything with two leaves, so each moves on its own.
  Left empty, both follow the first entity.
- **Invert door animation** or **Invert window animation** is for a sensor wired the other way
  round.
- **Tapping** toggles a cover that can open and close, and opens the more-info dialog for
  everything else. On an opening with two sensors, tapping acts on the first one.

### Motion

| Motion | How it opens |
| --- | --- |
| `swing` (default) | On hinges, with an arc |
| `slide` | Along the wall. See the styles below |
| `roll` | A slatted curtain, for a garage door or roller shutter |
| `awning` | A window [hinged at the top](#top-hinged-windows) |
| `fixed` | A window that does not open. It still lets daylight in |

Sliding openings take a **Style**:

| Style | Panels | Where they go | What clears |
| --- | --- | --- | --- |
| *single* | One moving | Into the wall | The whole opening |
| *bypass* | One moving, one fixed | Behind the fixed one | Half |
| *biparting (into the walls)* | Two moving | Each into its own wall, like a pocket door | The whole opening |
| *biparting (over fixed panels)* | Two moving, two fixed | Over the fixed panel at each side | The middle half |
| *converging* | Two moving | Together, stacking in the middle | A quarter at each side |

For a patio door, pick *biparting (over fixed panels)* if the outer panels are fixed glass, and
*converging* if every panel slides. **Slide** sets the direction of a style with one moving
panel.

### Leaves and hinges

- **Sashes** (`sash`) sets one leaf or two. A window has two by default and a door one.
- **Sash width** or **Leaf width** (`sashSpan`) is the share of the opening that moves, from
  `0.05` to `1`. The rest is drawn as a fixed pane, for a narrow casement in a wide frame or a
  door with a sidelight. Single-leaf swing openings only.
- **Hinge** and **Opens** set which side the leaf hangs on and which way it swings (`flipH`,
  `flipV`).

For windows with stacked panes and doors with glazed panels, see
[Multipane windows](window-multipane.md).

### Top-hinged windows

Set `motion: awning` for a window hinged at the top that swings out at the bottom:

![A top-hinged window shut, part open, wide open, and opening inward](img/awning-window.png)

<a name="a-motion-not-a-hinge-direction"></a>

```yaml
openings:
  - id: bath
    type: window
    motion: awning
    'x': 300
    'y': 500
    length: 120
    angle: 0
    entity: binary_sensor.bathroom_window
```

A cover with a position draws it part open. If you bind an entity in the editor, bind it first
and then set the motion. For a bottom-hinged window that tilts inward, set `flipV: true` in YAML
to put the sash on the other side of the wall. **Hinge** and **Sashes** do not apply.

### Tilt-and-turn windows

These open two ways: tilted in at the top, or swung open. Most contact sensors read open for
both, so bind the sensor that tells them apart as `tiltEntity`:

```yaml
- id: living_window
  type: window
  sash: single
  'x': 300
  'y': 40
  length: 90
  angle: 0
  entity: binary_sensor.living_window          # on when tilted or open
  tiltEntity: sensor.living_window_rotation    # 0° shut or swung, about 5° tilted
```

In the editor these are under **Sensors → Sensor readings**:

- **Tilt sensor** (`tiltEntity`): an angle in degrees, or an on/off contact.
- **Tilted from** (`tiltThreshold`, default 2°): the angle at which the window counts as tilted.
  Raise it if the sensor drifts.
- **Fully tilted at** (`tiltFull`, default 5°): what the sensor reads when tilted all the way.
  Below that, the sash is drawn part tilted.

The defaults suit a Shelly BLU Door/Window, which reads 0° shut, about 5° tilted and 0° again
swung open. The tilt sensor does not say how far the window is *swung* open; that comes from
`entity`. A handle sensor whose state is `tilted` needs no tilt sensor.

### Roof windows

A **skylight** is a window in the ceiling. It is drawn from below, with dashed diagonals to show
it is overhead and a thicker line on the hinged edge.

```yaml
openings:
  - id: velux
    type: skylight
    'x': 450
    'y': 220
    length: 100      # the long side
    width: 60        # the short side
    angle: 0
    entity: cover.velux            # the sash
    shutterEntity: cover.velux_blind   # the blind, which darkens the room
```

- It snaps to no wall and stays where you put it. **Hinged at** sets the hinged edge.
- It gets shorter as it opens, which is how a top-hinged window looks from below.

<a name="the-blind-is-the-switch-not-the-sash"></a>

- The **blind** controls the light, not the sash. Bind it as `shutterEntity`; it is drawn as far
  down as the cover reports.
- For a loft hatch or smoke vent with a solid flap, set `glazed: false`. Opening it then lets
  the light in.

See [Skylights](lighting.md#skylights) for where the light lands. In the
[3D view](appearance.md#3d-view) a skylight lies in the roof and tilts open.

### Passages

A **passage** is an open doorway or archway: a gap in a wall, with no door. Light always passes
through it, and it counts as a way into a [dead space](behavior.md#dead-spaces) just like a door.

```yaml
openings:
  - id: dining_arch
    type: passage
    'x': 428
    'y': 1532
    length: 82
    angle: -90
```

Pick **Passage** in the toolbar, or change the **Type** of an existing door. Changing the type
drops the settings only a door has, such as leaves, sliding style and glazing. In the editor a
dashed line marks the gap so you can select it.

An `entity` gives a passage a badge and tap actions but never closes it. A `shutterEntity` does
hang over it, for a roller grille across a hatch, and stops the light when it is down.

### Shutters

Bind a `cover` or contact as **Shutter** (`shutterEntity`) and it is drawn over the opening with
its own state, so an open window behind a closed shutter shows both.

- **Shutter type** is *Hinged* or *Roll-up*. The default comes from the entity.
- **Second shutter panel** takes a sensor for the other panel of a hinged pair.
- **Invert shutter animation** is for a sensor wired the other way round. It is separate from
  the opening's own invert setting.

### Colors and icons

- **Active color** is the leaf's color while open; the theme's primary color by default.
- **Show icon** adds a badge beside the opening that opens the entity's dialog. It is off by
  default. Turn it on for a roll-up, which leaves only a thin line on the plan when raised.
- **Shutter icon** does the same for the shutter. It is on when the opening has its own entity
  too, and off when only the shutter is bound.
  ![A shutter alone has no badge by default. Turning on Shutter icon shows the same badge as a shutter paired with a door.](img/shutter-icon-alone.png)

### Examples

```yaml
openings:
  # sliding window, patio-door style, driven by a cover
  - { id: patio, type: window, motion: slide, sliderStyle: biparting, 'x': 640, 'y': 500, length: 160, angle: 0, entity: cover.patio_door }
  # a two-panel patio slider with a contact on each leaf: the panels stack over
  # the fixed side panels, and each one follows its own sensor
  - { id: bay, type: window, motion: slide, sliderStyle: biparting-bypass, 'x': 300, 'y': 500, length: 200, angle: 0, entity: binary_sensor.sliding_door_left, secondaryEntity: binary_sensor.sliding_door_right }
  # the same door with no fixed glass: both leaves slide and stack in the middle
  - { id: terrace, type: window, motion: slide, sliderStyle: converging, 'x': 300, 'y': 700, length: 200, angle: 0, entity: binary_sensor.terrace_left, secondaryEntity: binary_sensor.terrace_right }
  # a casement window with a contact on each sash: one open, one shut
  - { id: study, type: window, 'x': 820, 'y': 100, length: 120, angle: 0, entity: binary_sensor.study_left, secondaryEntity: binary_sensor.study_right }
  # a single-sash window behind a pair of shutters, one contact per panel
  - { id: kitchen, type: window, sash: single, 'x': 500, 'y': 100, length: 120, angle: 0, shutterEntity: binary_sensor.persiana_left, shutterStyle: swing, shutterSecondaryEntity: binary_sensor.persiana_right }
  # a swing door hinged on the right, opening into the other room
  - { id: hall, type: door, 'x': 300, 'y': 100, length: 80, angle: 0, flipH: true, flipV: true }
```

<img width="540" height="304" alt="door_window_demo" src="https://github.com/user-attachments/assets/091b3c89-5202-4025-8a0f-0fe867276be2" />

## Balcony railings

Set a wall's **Kind** to **Railing** for the low edge of a balcony, terrace or gallery. It is
drawn thinner than a wall, and lamp light and sunlight carry on over it.

![Before and after: a lamp pool clipped at the balcony edge, then spilling over a thin railing with sunlight entering the balcony door](img/balcony-railing.png)

```yaml
walls:
  - { id: rail-west,  x1: 220, y1: 250, x2: 220, y2: 380, kind: railing }
  - { id: rail-south, x1: 220, y1: 380, x2: 540, y2: 380, kind: railing }
  - { id: rail-east,  x1: 540, y1: 380, x2: 540, y2: 250, kind: railing }
```

- The sun lights the balcony floor over the whole length of the railing, and carries on through
  a glazed or open door into the room.
- A railing takes doors and windows as a wall does, for a gate for example.
- It never closes off a [dead space](behavior.md#dead-spaces).
- It is 40% of the thickness of a wall with the same **Thickness**. In the 3D view it stands at
  half the wall height.

## Areas

An **area** is a named, colored room drawn on top of your walls.

**Drawing.** Choose the **Room** tool and drag a rectangle, or click each corner and then the
first one again to close the shape. Points snap to wall corners and to other areas.
**Backspace** removes the last point and **Escape** cancels. Drag inside a room to move it, or
drag a corner to reshape it.

**Walls of a rectangle room.** A rectangle room can have its own walls:

| To | Do this |
| --- | --- |
| Change an edge between wall, divider and none | Double-click it |
| Split off a section and select it | Ctrl/Cmd-click a point on the edge |
| Split a wall or divider without selecting it | Shift-click it |
| Move a section | Drag its midpoint |
| Resize a section | Drag one of its ends |
| Remove a section | Select it and press **Delete** |
| Join two rooms | Shift-click an open section of the edge they share |

Two rooms can join if they are linked to the same Home Assistant area, or if neither is linked.

**Color.** Set a **color** and **Fill opacity**. Bind an **Entity** to change the room with its
state, using **Active color**, **Active opacity** and **Color by state** rules as on a device.
**Highlight** colors the fill, the room's outline or both. See [Area](configuration.md#area) for
every key.

**Linking a Home Assistant area.** Name a room after a Home Assistant area and the two are
linked. The **×** on the **Linked** badge unlinks them and keeps the name. A linked room offers:

- **Filter entities** (on by default): the entity picker of a device inside the room lists only
  that area's entities. **Show all** lifts the filter.
- **Add all devices in this HA area**: adds a device for each of the area's entities that is not
  on this floor yet. Click it again later to add new ones.

Where areas overlap, the last one drawn is on top, and a device there counts as inside it.

## Furniture

Choose **+ Add** and search the library; `couch` finds the sofa and the sectional. Every symbol
is shown at its real size.

- **Color.** Furniture is gray by default. Bind an **Entity** and set **Active color** or
  `stateColor` rules to color it, such as a plant that turns red when its soil is dry:

  ```yaml
  furniture:
    - { id: plant1, type: plant, 'x': 300, 'y': 220, w: 40, h: 40,
        entity: sensor.ficus_soil_moisture,
        stateColor: [ { above: 80, color: green }, { above: 65, color: yellow }, { color: red } ] }
  ```

- **Mirroring.** `hand: left` or `right` mirrors a symbol, and picks the end of an L-shaped
  sectional its chaise is on.
- **Taps.** See [Actions on furniture](behavior.md#actions-on-furniture) and
  [Stairs that change floor](behavior.md#stairs-that-change-floor).
- **Hiding.** See [Visibility conditions](behavior.md#visibility-conditions).
- **3D.** See [Detailed 3D furniture](appearance.md#detailed-3d-furniture).

### Awnings and curtains

An `awning` or `curtain` bound to a `cover` is drawn at the cover's position. Draw it at its full
size: an awning fully out, a curtain fully closed.

```yaml
furniture:
  - { id: awning, type: awning, 'x': 400, 'y': 40, w: 300, h: 120, entity: cover.patio_awning }
  - { id: curtains, type: curtain, 'x': 200, 'y': 300, w: 160, h: 12, hand: center,
      entity: cover.living_room_curtains }
```

- An awning folds back to its top edge. A curtain gathers at its left end by default
  (`hand: right`), at its right end with `hand: left`, or at both ends with `hand: center`.
- **Invert cover position** (`invert: true`) is for a cover that reports 100% when retracted.
- If the cover is unavailable, an awning is drawn retracted and a curtain closed.

### Per-piece mounting height

**Height above floor** raises a piece in the 3D view when
[detailed models](appearance.md#detailed-3d-furniture) are on, such as a wall-mounted TV:

```yaml
furniture:
  - { id: tv_living, type: tv, x: 400, "y": 300, w: 120, h: 10, elevation: { from: 100 } }
```

`from` is in canvas units and overrides the symbol's own height above the floor. `0` puts the
piece on the floor. Clear the field to go back to the symbol's default.

### Drawing your own

You can add symbols of your own in a top-level `symbols:` block and use them like any other
type:

```yaml
symbols:
  wardrobe7:
    name: wardrobe (7 doors)
    category: bedroom
    keywords: [closet, fitted]
    size: { w: 420, h: 55 }
    parts:
      - { rect: [0, 0, 100, 100], rx: 7.3 }
      - { repeat: 6, step: [14.29, 0], part: { line: [14.29, 0, 14.29, 100], role: line } }
      - { repeat: 7, step: [14.29, 0], part: { line: [11.4, 40, 11.4, 60], role: line } }

furniture:
  - { id: w1, type: wardrobe7, 'x': 300, 'y': 90, w: 420, h: 55 }
```

Or paste a symbol's JSON into **Project → Symbols**, which checks it and adds it to the picker.
The [symbol guide](../furniture/README.md) has the full format, a
[copy-paste AI prompt](../furniture/README.md#generating-one-with-an-ai-assistant) for generating
a symbol from a description or top-down image, and instructions for contributing a symbol to the
library.

## Live position trackers

A **tracker** moves a marker across the plan from one or two distance sensors, typically mmWave,
radar or LIDAR sensors aimed at right angles to each other.

Pick the **Tracker** tool and drag a rectangle over the space to track, then set for each axis:

- **X sensor** or **Y sensor**: the distance entity, with the `min` and `max` readings at the two
  edges of the rectangle.
- **Invert**: for a sensor that reads higher at the near edge.
- **Presence**: an optional occupancy sensor. The marker hides when it is clear, unavailable or
  unknown on either axis.

With both sensors the marker is a pulsing triangle. With one it is a line across the axis that is
not known. If neither reports, nothing is drawn. Readings outside `min` and `max` stop at the
edge.

The rectangle shows only in the editor. **Color** and **dot size** are set per tracker.

## Animations

### Press feedback

Devices react as soon as you press them, before the entity changes. Set **Press effect** under
**Project → Devices**, for the whole plan:

| Effect | What it does |
| ------ | ------------ |
| **Press in** (default) | The device shrinks slightly and springs back. |
| **Ink ripple** | A circle spreads from the point you touched. |
| **Flash** | A halo in the skin's accent color, with no movement. |
| **None** | Nothing. |

Only devices that do something react. With your system's *reduce motion* setting on, the first
three all use the halo.

### Presence ripples

Turn on a device's **Ripple** toggle to draw rings behind the badge while it detects something.
They shrink to a faint dot when it is clear. Set **Badge shows** to *Nothing* for the rings
alone.

**Ripple color** and **ripple size** are per device. For a sensor on a wall, **Ripple width** and
**Ripple direction** limit the rings to the part it can see.

The editor offers the toggle for a `binary_sensor` with device class `motion`, `occupancy`,
`presence` or `vibration`, and for a `device_tracker` or `person`. In YAML, `display` works on
any entity.

<img width="540" height="304" alt="ripple_demo_gif" src="https://github.com/user-attachments/assets/e43949cf-13a2-48f8-804d-73738299475f" />

### Profile pictures

Set **Badge shows** to *Picture* on a `person` or `device_tracker` to show its Home Assistant
profile picture. It falls back to the icon when there is no picture, the entity is offline or the
image does not load. **Picture URL** sets a picture of your own.

```yaml
  - id: someone
    entity: person.someone
    badgeContent: picture
    # picture: /local/people/guest.png   # optional, overrides entity_picture
```

In YAML this works on any entity with an `entity_picture`, such as a media player's artwork.

### Fans

A running fan's icon spins, and an active media player or vacuum pulses. Change **Badge shows** to
turn that off, or to animate any other entity. An icon moves only while its entity is active, and
stays still with your system's *reduce motion* setting on.
