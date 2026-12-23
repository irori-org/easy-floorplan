# Behaviour from entities

What elements *do* once a Home Assistant entity is bound to them.

Back to the [README](../README.md).

- [Dead spaces](#dead-spaces)
- [Doors on locks](#doors-on-locks)
- Actions on [rooms](#actions-on-rooms) and [furniture](#actions-on-furniture), and
  [actions in YAML](#actions-in-yaml-from-the-editor)
- [Stairs that change floor](#stairs-that-change-floor)
- [Colors for on and off](#colors-for-on-and-off) and [offline devices](#offline-devices)
- [Visibility](#visibility)

## Dead spaces

A **dead space** is closed off by walls on every side, with no door or window: a service shaft, or
the void behind a stairwell. **`showDeadSpaces: true`** hatches them.

```yaml
type: custom:easy-floorplan-card
showDeadSpaces: true
```

Turn it on under **Project → Style → Plan style → Mark dead spaces**. The card finds the spaces
from your walls and openings, and updates them as you draw.

- It is off by default. If you mark doorways with a gap in the wall, that room is not closed and is
  never hatched. If you draw walls straight across doorways without placing a door, the room is
  hatched.
- If a space you expect is not hatched, check that its walls meet. A corner that is a unit or two
  out leaves it open.
- Spaces smaller than one grid cell are ignored.

## Doors on locks

Bind a lock to a door that has no contact sensor, and the lock drives the door:

```yaml
openings:
  - { id: front, type: door, 'x': 300, 'y': 100, length: 90, angle: 0, entity: lock.front_door }
```

| Lock state | Door |
| --- | --- |
| `unlocked`, `unlocking`, `open`, `opening` | Open |
| `locked`, `locking` | Shut |
| `jammed`, `unavailable`, `unknown` | Shut, whatever `invert` says |

`invert` swaps the first two rows.

Tapping the door opens the lock's dialog and never turns the lock. To allow that, set
`tap_action: { action: toggle }`.

## Actions on rooms

A room can run a scene, toggle its lights or open a dashboard when you tap, hold or double-tap it:

```yaml
areas:
  - id: kitchen
    points: [ … ]
    entity: light.kitchen_lights
    hold_action: { action: toggle }
```

Tapping a room zooms in, and tapping it again zooms out. If you often hit the room when you meant a
device beside it, open the room's **Tap, hold & double-tap** settings and set **Zoom to room** to
**Double-tap**.

![Room settings with double-tap zoom and a fixed zoom level of 2](img/room-zoom-gesture.png)

| You want | Set on the room |
| --- | --- |
| Tap to zoom and hold to act | `hold_action` |
| Double-tap to zoom and tap to act | `zoomGesture: double_tap` and `tap_action` |
| Hold to zoom | `zoomGesture: hold` |
| No gesture zoom | `zoomGesture: none` (**Off**) |

An action on the zoom gesture replaces the zoom, even if it is **Nothing**. Leave it unset to zoom.

An action without its own `entity` uses the room's. With neither, only actions that need no entity
work, such as `navigate` and `url`.

## Actions on furniture

Furniture takes the same tap, hold and double-tap actions:

```yaml
furniture:
  - id: tv
    type: tv
    entity: media_player.living
    tap_action: { action: toggle }
    hold_action: { action: more-info }
```

![The editor's Behavior group for a staircase: Go to floor, then Tap, Hold and Double-tap action](img/furniture-actions.png)

The piece gets a small round icon, and you press that. The rest of the drawing passes taps through
to the room. The icon shows which gesture it takes, and its tooltip lists them all. Furniture with
no action that can run and no floor to go to gets no icon.

- An action without its own `entity` uses the piece's.
- On stairs, a `tap_action` replaces the floor change. Hold and double-tap actions work beside it.
  `tap_action: { action: none }` turns the floor change off.
- Keyboard users can reach an icon that has a tap action or changes floor. Hold and double-tap need a pointer.

### Hiding the icon

If the icons crowd the plan, turn off **Action icon** or set `showIcon: false`. The drawing itself
then takes the taps:

```yaml
furniture:
  - { id: plant1, type: plant, 'x': 300, 'y': 220, w: 40, h: 40,
      entity: sensor.plant_moisture, tap_action: { action: more-info }, showIcon: false }
```

## Actions in YAML from the editor

Some actions exist only in YAML — popup-card's `fire-dom-event`, for instance, carries
keys HA's action dropdowns cannot show. In the editor, **Actions → Show code editor**
swaps the tap, hold and double-tap dropdowns for a YAML editor holding just those three
actions, for the one device, opening, room or piece of furniture you have selected. There
is no need to open the whole card's YAML:

```yaml
tap_action:
  action: fire-dom-event
  browser_mod:
    service: browser_mod.popup
    data: { title: Kitchen }
```

Any other key is refused with a message under the editor rather than half-applied.
Deleting an action's lines clears it. **Show visual editor** switches back.

## Stairs that change floor

Set `goToFloor` on a staircase and tapping its icon changes floor:

```yaml
floors:
  - id: ground
    name: Ground floor
    furniture:
      - { id: stairs_up, type: stairs, 'x': 640, 'y': 300, w: 80, h: 140, goToFloor: up }
  - id: upstairs
    name: Upstairs
    furniture:
      - { id: stairs_down, type: stairs, 'x': 640, 'y': 300, w: 80, h: 140, goToFloor: down }
```

| Setting | Destination |
| --- | --- |
| `up` | The next floor in `floors`, which is listed from the bottom up |
| `down` | The previous floor |
| `top` | The last floor |
| `bottom` | The first floor |
| `main` | The `defaultFloor`, or the first floor if that is not set |
| `{ floor: loft }` | The floor with the id `loft` |

![The Go to floor selector expanded to show relative, top, bottom, main and named floor destinations](img/floor-navigation-editor.jpg)

In the editor, **Go to floor** is under **Properties** on stairs, and under **Actions → Tap, hold &
double-tap** on other furniture. Any piece can have it, including
[one you draw yourself](configuration.md#drawing-your-own).

![Before and after tapping the staircase icon: the card jumps directly from Ground to Loft](img/floor-navigation-jump.jpg)

- Stairs that lead nowhere, such as `up` on the top floor, get no icon.
- A link by floor id keeps working when you rename or reorder floors. If the floor is deleted, the
  editor shows **Missing floor** so you can fix it.
- The [floor switcher](appearance.md#where-the-floor-switcher-sits) stays as well.

## Colors for on and off

`activeColor` is the color of a device or opening while it is on or open. `inactiveColor` is its
color while it is off or shut, for a door you want to notice when it is closed:

![The same plan twice: on the left every shut device is a neutral badge and every
closed sash is a line the colour of the wall; on the right they are red](img/inactive-color.png)

```yaml
items:
  - id: garage
    entity: cover.garage_door
    activeColor: "#2e7d32"    # open
    inactiveColor: "#c62828"  # closed

openings:
  - id: front
    type: door
    entity: binary_sensor.front_door
    activeColor: "#2e7d32"
    inactiveColor: "#c62828"
```

<a name="why-not-just-a-state-rule"></a><a name="what-it-does-not-touch"></a>

- **It works for every kind of entity.** A state rule has to name the state: `locked` for a lock,
  `closed` for a cover, `docked` for a vacuum.
- **`stateColor` rules win** over both colors.
- **On an opening** only the leaf changes color, not the frame. Each leaf of a double is colored
  separately.
- **Offline entities** do not take the color. See [Offline devices](#offline-devices).
- **Without a sensor**, a window is drawn shut and takes the color; a swing door is drawn open and
  does not.
- **Furniture and areas** have no `inactiveColor`. Their `color` shows while the entity is off.

## Offline devices

A device whose entity is `unavailable`, `unknown` or missing from Home Assistant is drawn faded, so
it does not look like one that is switched off. Change that under **Project → Devices → Offline
devices**:

```yaml
type: custom:easy-floorplan-card
offlineStyle: dim      # dim (default) | strike | none
```

| `offlineStyle` | What it draws |
| --- | --- |
| `dim` *(default)* | The badge, its icon and its label fade. |
| `strike` | The same, with a diagonal line through the badge. Easier to see from a distance. A device drawn as a bare ripple or a label only fades, since there is no badge to cross out. |
| `none` | An offline device looks like any other. |

A device with no entity is never offline. `--fp-offline-mark` sets the color of the line; by default
it is the theme's error color.

## Visibility

Four settings keep something off the card, each for a different reason:

| You want to | Set | In the editor | On |
| --- | --- | --- | --- |
| Hide a device while its entity is off or idle | `hideWhenInactive` | **Only when active** | Devices |
| Keep a device off the full plan until its room is zoomed into | [`showOnlyWhenZoomed`](#devices-that-only-appear-up-close) | **Only show when zoomed into its room** | Devices |
| Show something only for some users, screens, times, places or states | [`visibility`](#visibility-conditions) | **Visibility** tab | Furniture and devices |
| Hide a device, its badge or its state text by a state or threshold, of its own entity or another | [`enableHideByEntity` and the `hide…` keys](#advanced-hiding-logic) | **Hide by condition** options | Devices |

On a device they add up: it is on the card only when none of them hides it. The one
exception is whole-device advanced hiding, which takes the place of `hideWhenInactive`,
so with both set only the advanced rule counts. The editor still draws a hidden device or
piece of furniture, faded, so it stays selectable.

### Devices that only appear up close

A busy plan cannot show every minor sensor at full zoom and stay readable. `showOnlyWhenZoomed`
keeps a device off the overview and brings it back when its room is zoomed into (issue #222):

```yaml
items:
  - id: bath_humidity
    entity: sensor.bathroom_humidity
    kind: sensor
    'x': 300
    'y': 250
    showOnlyWhenZoomed: true
```

Which room a device belongs to is answered from the plan itself: the area polygon it is drawn
inside. Nothing to keep in step — move the device or redraw the room and the answer follows.

For a device that belongs to a room without sitting inside it — a doorbell out on the porch, a
thermostat in the hall — name the room with `planArea`, by its `id` or its `name`:

```yaml
  - id: doorbell
    entity: binary_sensor.doorbell
    'x': 960
    'y': 560
    showOnlyWhenZoomed: true
    planArea: porch
```

`planArea` wins over where the device is drawn, so it also corrects a device that sits in the wrong
polygon.

Two things worth knowing before you use it:

- A device with the flag and **no room to be in** — no `planArea`, and inside no polygon — never
  appears on the card. The editor still draws it, so it stays selectable and fixable; the card
  is simply doing what it was asked.
- If a room already uses `tap_action`, [move zoom to double-tap](#actions-on-rooms)
  to reveal its devices while keeping the tap action.

The editor migrates legacy device `area` values to `planArea` on save. A non-null `planArea` takes precedence. An empty string uses the device position. Home Assistant area targets in actions and visibility conditions stay unchanged.

### Visibility conditions

<a name="conditional-furniture-visibility"></a><a name="conditional-device-visibility"></a>
Furniture and devices take Home Assistant's native dashboard card `visibility` conditions
(issues #310 and #407). When the conditions are unmet, the element vanishes from both the
2D and the 3D view. A piece of furniture also clears its light glow masks and drops
hit-testing, so clicks pass through to the floor or room below. A device's glow and light
strip are not affected, the same as with [advanced hiding](#advanced-hiding-logic).

Parked cars, office chairs and seasonal outdoor settings are typical furniture:

```yaml
furniture:
  - id: garage_car
    type: car
    'x': 420
    'y': 180
    w: 90
    h: 180
    visibility:
      - condition: state
        entity: device_tracker.car
        state: home
```

A phone-only simplification for a device, for example:

```yaml
items:
  - id: hall_motion
    entity: binary_sensor.hall_motion
    x: 320
    'y': 140
    visibility:
      - condition: screen
        media_query: "(min-width: 768px)"
```

#### Supported conditions

Both follow Home Assistant's native dashboard card visibility schema:
- **`condition: state`**: matches entity state or attribute against `state` or `state_not` (single string or array of values). Requires an explicit `entity` or `entity_id`.
- **`condition: numeric_state`**: compares numerical values against `above` and/or `below` thresholds (with optional helper thresholds). Requires an explicit `entity` or `entity_id`.
- **`condition: screen`**: evaluates responsive CSS `media_query` expressions.
- **`condition: user`**: checks if the current user ID is contained within `users`.
- **`condition: time`**: evaluates time windows (`after`, `before` with midnight crossing support) and optional `weekdays` in server or local timezone.
- **`condition: location`**: checks if the logged-in user's person is in target zones (`locations` / `target.entity_id`) or `away` (with outage fail-open protection).
- **Logical groups**: nest complex logic using `and`, `or`, and `not` condition lists.

Unsupported condition types (such as automation-only conditions) and conditions with a missing or empty entity fail closed (hidden).

#### Fail-open outage protection

If a referenced entity becomes `unavailable`, `unknown`, or is missing during a Home Assistant restart or integration reconnect, conditions fail open (the element remains visible), unless the rule explicitly tested for `unavailable` or `unknown`.

#### Visual editor integration

In the visual editor, hidden furniture and devices are drawn faded rather than disappearing,
so they stay selectable, movable and editable. The **Visibility** tab shows a live status
(`Visible on floorplan`, `Hidden on floorplan`, or `Always visible`) above Home Assistant's
own condition builder. On a device, the older hide options sit above the builder.

### Advanced hiding logic

You can fine-tune when an item, its badge, or its state label is hidden. Instead of just hiding an element when its main entity is inactive, you can evaluate specific states, numeric thresholds, or even watch entirely different entities. 

This is available for the **whole item** (`hide...`), the **badge** (`hideBadge...`), and the **state text** (`hideState...`). 

| YAML Key | Type | Description |
| :--- | :--- | :--- |
| `enableHideByEntity` | `boolean` | Activates the advanced hide logic for the whole item. (Use `enableHideBadgeByEntity` / `enableHideStateByEntity` for specific parts). |
| `hideEntity` | `string` | The entity to evaluate. If omitted, the device's main `entity` is used. |
| `hideAttribute` | `string` | Evaluate a specific attribute (e.g., `current_temperature`) instead of the state. |
| `hideMode` | `string` | Set to `"state"` for text matching, or `"threshold"` for numeric comparisons. |
| `hideState` | `string` | The exact string to match (case-insensitive) when using `hideMode: "state"`. |
| `hideOperator` | `string` | The comparison operator (`<`, `<=`, `==`, `!=`, `>=`, `>`) used for thresholds or state matching. |
| `hideThreshold` | `number` | The numeric value to compare against when using `hideMode: "threshold"`. |
| `hideInvert` | `boolean` | If `true`, inverts the final result of the condition. |

The badge and state-text variants take the same eight keys with a `hideBadge` /
`hideState` prefix — `enableHideBadgeByEntity`, `hideBadgeEntity`, `hideBadgeAttribute`,
`hideBadgeMode`, `hideBadgeMatch`, `hideBadgeOperator`, `hideBadgeThreshold`,
`hideBadgeInvert`, and likewise for `hideState...`. (The whole-item key is `hideState`;
the state-text one is `hideStateMatch`.)

**Example:** Hide a badge if the temperature of another sensor drops below 20:
```yaml
enableHideBadgeByEntity: true
hideBadgeEntity: sensor.room_temperature
hideBadgeMode: threshold
hideBadgeOperator: "<"
hideBadgeThreshold: 20
```

**When the sensor doesn't answer.** A condition that can't be evaluated never hides —
a device that vanishes is the one thing you can't debug from the plan. A missing value,
a missing threshold, or a sensor gone `unavailable` under a numeric threshold all leave
the item on screen, and `hideInvert` doesn't flip that. The exception is an outage you
asked for by name: `hideMode: state` with `hideState: unavailable` does hide, so
"hide the badge while this sensor is dead" works as written.

For contributors, see the [behaviour design notes](dev/behavior.md).
