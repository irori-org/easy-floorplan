# Lighting

How the plan is lit: by your own lights, and by the sun, moon and sky outside.

Back to the [README](../README.md).

- [Cast light](#cast-light), with [LED strips](#led-strips) and [spots](#spots)
- [Follow the sun](#follow-the-sun) dims the plan at night
- [Sunlight](#sunlight), [skylights](#skylights) and [moonlight](#moonlight)
- [Ambient daylight](#ambient-daylight)
- [Rendered light layers](#rendered-light-layers), for a background rendered from a 3D model
- [Clouds](#clouds)

## Cast light

Set `glow: true` on a light and it casts a pool of its own color and brightness onto the
plan, centered on the device. Overlapping pools blend, as they would in the room.

<img width="195" height="278" alt="Overlapping pools of colored light blending on a floorplan" src="https://github.com/user-attachments/assets/23104587-687b-4c9a-83e8-e83c3d5eb6eb" />

```yaml
items:
  - id: lamp_warm
    entity: light.living_standing_lamp
    kind: light
    'x': 400
    'y': 300
    glow: true
    glowRadius: 200
```

| The light | The pool |
| --- | --- |
| Reports a color (`rgb`, `xy` or `color_temp`) | Its own color, strength from `brightness` |
| Brightness only | `glowColor` (warm white), strength from `brightness` |
| On/off only | `glowColor`, at full strength |
| Off, `unavailable` or `unknown` | Casts nothing |

- **Size.** `glowRadius` is the reach at full brightness. A dimmed lamp reaches less far,
  down to half of it. The editor's dashed guide shows the configured size.
- **Walls and doors.** Walls stop the light. It passes through glass, open or shut, and
  through an open door. A swing door with no sensor is drawn open, so light passes it too.
  A partly open cover lets light through a gap to match, a double door with one leaf open lets
  it through that half, and a closed shutter stops it.
- **Without a badge.** `glow` does not depend on the icon. Use `badgeContent: none` for
  light alone, or `hideWhenInactive` to hide the device when the light is off.

### LED strips

Give a light with `glow` a `stripLength` and it shines along a line centered on the device
instead of from a point.

```yaml
items:
  - id: kitchen_strip
    entity: light.kitchen_led_strip
    kind: light
    'x': 300
    'y': 100
    glow: true
    glowRadius: 90       # how far the light reaches from the strip
    stripLength: 400     # the run, centered on x/y
    stripAngle: 0        # along the plan's x axis
    stripSide: right     # lights the room below the top wall, not the one above
```

The strip is drawn as a thin line: in the light's color while it is on, dashed while it is
off.

For a strip on a wall, set `stripSide` to the side its room is on. `left` and `right` are
as seen walking the strip from its first end to its second, in the direction of
`stripAngle`. `both`, the default, suits a strip in free space or along a shelf.

In the editor, turn on **LED strip** under the device's Cast light settings. Drag the
handles at its two ends to place it; the device's icon moves the whole strip. With
**Lit side** on **Auto**, a strip dragged onto a wall lights the side it came from; choosing
**Both sides** keeps it lit on both sides even on a wall. For an L-shaped run, use two strips
bound to the same light.

In the 3D view a strip lies on the floor, so a standing wall can hide it.

### Spots

Give a light with `glow` a `glowWidth` under 360 and its pool narrows to a cone, for a
wall washer, track spot or reading light.

```yaml
items:
  - id: spot_hall
    entity: light.spot_hall
    kind: light
    'x': 300
    'y': 100
    glow: true
    glowRadius: 200      # how far the beam reaches
    glowWidth: 60        # the cone's opening, in degrees
    glowDirection: 135   # down and to the right
```

`glowDirection` is measured on the plan (`0` up, `90` right), so the beam turns with a
rotated card.

In the editor, **Beam width** and **Beam direction** are under the device's Cast light
settings. You can also drag the handle at the tip of the cone to aim it. It settles on
the nearest 45° when close to one; hold Alt to aim freely. A strip cannot be a spot.

## Follow the sun

Set **`sunDimming: true`** and the plan dims through dusk and brightens through dawn.

<img width="441" height="301" alt="Floorplan in daylight" src="https://github.com/user-attachments/assets/f3dbfc88-9d06-4f44-81dc-bf499cbd9bd3" />
<img width="444" height="313" alt="Floorplan at night with lit rooms" src="https://github.com/user-attachments/assets/1590b710-d88f-4a34-986b-b08640a45f4c" />

```yaml
type: custom:easy-floorplan-card
sunDimming: true
sunBrightnessMin: 0.45   # brightness once the sun is fully down (default 0.45)
sunBrightnessMax: 1      # brightness in full daylight (default 1)
```

Turn it on in the editor under **Project → Lighting → Night dimming → Follow the sun**. The
brightness sliders appear once it is on.

- The plan follows the elevation of Home Assistant's `sun.sun`, changing smoothly while the
  sun is between 6° above and 6° below the horizon.
- Device icons and labels are not dimmed.
- If `sun.sun` is missing or unreadable, the plan stays at full brightness.

### Lit rooms hold back the night

A light with [Cast light](#cast-light) on clears the darkness around itself, in the same
shape as its pool: walls stop it, open doors let it through, and a [spot](#spots) clears
only its cone. A brighter light clears more.

## Sunlight

**`sunlight: true`** lets the sun in through the windows and open doors, and shades the
places it does not reach.

```yaml
sunlight: true
north: 20         # north points 20° clockwise from the top of the canvas
sunBearing: 135   # pins the sun in the south-east; omit to follow the real one
```

In the editor this is **Project → Lighting → Sunlight → Let the sun in**.

**Set `north` first.** It says which way the house faces, so the light comes in through the
right windows.

**Following the real sun.** Without `sunBearing`, the light follows `sun.sun`: its direction
changes through the day, the patches get longer as the sun gets lower, the light fades in as
the sun rises (full strength at 12° above the horizon), and there is no light once the sun is
down. If `sun.sun` is unreadable, the light stays on, from the south-east.

**Pinning the sun.** `sunBearing` is the compass bearing the light comes *from*. A pinned sun
stays on around the clock at that angle.
[Follow the sun](#follow-the-sun) still dims the whole plan at night.

What lets light in:

| Opening | Light |
| --- | --- |
| Window, or any opening with `glazed: true` | The whole width, open or shut |
| Door or other solid opening | As far as it is open. A swing door with no sensor counts as open |
| Closed shutter over an opening | None |
| Roller shutter bound as the window's own entity (`motion: roll`) | As far as it is raised |
| Opening with `sunlight: false` | None. It blocks light like a wall |

- Set `glazed: true` on a patio or French door.
- Set `sunlight: false` (**Lets sunlight in** in the editor) on a solid front door with no
  sensor. The plan draws it open, so sunlight would otherwise come in.
- A blind or curtain bound as the window's own entity counts as clear glass unless its
  `motion` is `roll`. Bind it as `shutterEntity` to make it block the light.
- Only openings facing the sun let it in. Light can then carry on through an open interior
  door.

`sunReach` sets how far a patch can reach before it fades out, as a share of the plan's
shorter side. Turn `sunShade` off to draw the patches without the shade. `sunlightColor` and
`sunShadeColor` change the two colors, as do the skin variables `--fp-skin-sunlight` and
`--fp-skin-sunshade`.

### Sunlight on a section

A floor can be a vertical section through the building instead of a plan. Set its
`sectionFacing` to the compass bearing you look toward. The sun's height then sets the angle
of the light: steep at noon, nearly level in the evening. A sun on your right as you face the
drawing lights the right-hand windows.

Draw the floor slabs and outside walls as walls so they stop the light. A pinned `sunBearing`
uses a sun 30° high.

## Skylights

A [roof window](appearance.md#roof-windows) lays a patch of sun on the floor in its own shape
and size. The patch lands close to the skylight at midday and further away in the evening.

```yaml
openings:
  - { id: velux, type: skylight, 'x': 450, 'y': 220, length: 100, width: 60, angle: 0,
      shutterEntity: cover.velux_blind }
skylightDrop: 0.55   # how far the patch slides before it lands (default)
```

- **`skylightDrop`** is a card setting, as a share of `sunReach`. To adjust one skylight, set
  its `ceilingHeight`: `2` for a stairwell, `0.6` for a low attic.
- **The blind controls the light.** A skylight is glass, so opening the sash changes nothing.
  Bind the blind as `shutterEntity`; half down, it leaves half the patch.
- **Roof hatches.** Set `glazed: false` on a solid hatch and it lets light in only as far as
  it is open.

Quote the `'y'` key when you edit coordinates by hand; see
[Writing coordinates in YAML](configuration.md#writing-coordinates-in-yaml).

## Moonlight

**`moonlight: true`** lets the moon in through the same openings once the sun is down.

```yaml
type: custom:easy-floorplan-card
sunlight: true
moonlight: true
sunDimming: true   # optional; makes the night dark enough to see it
```

Turn it on under **Project → Lighting → Sunlight → Moonlight**. It needs `sunlight` following
the real sun, so it is not available with a pinned `sunBearing`.

- The moon's position and phase are worked out from your Home Assistant location and the
  time. During [history replay](configuration.md#history-replay) it is the moon of the moment
  being replayed.
- A full moon high in the sky is 60% as strong as the sun, and a new moon gives no light. It
  fades in through dusk and reaches full strength once the sun is 6° below the horizon.
- With [Follow the sun](#follow-the-sun) on, moonlit patches clear the darkness where they
  land.
- [Clouds](#clouds) thin it. If `sun.sun` is unreadable, there is no moonlight.

Skins can change its color with `--fp-skin-moonlight`.

## Ambient daylight

**`ambientDaylight: true`** adds soft light from the sky. It brightens a room with a
north-facing window that direct sun never reaches, and works with or without
[Sunlight](#sunlight).

```yaml
type: custom:easy-floorplan-card
ambientDaylight: true
```

Turn it on under **Project → Lighting → Sunlight → Ambient daylight**. The switch is the only
setting.

- **Close the outside walls.** Light comes in through the doors and windows on the closed
  outline of the building. If the walls leave a gap, draw a wall across it or place a door,
  window or passage whose ends meet the walls. Separate buildings each need their own closed
  outline.
- **Walls stop the light.** It carries on through open or glazed interior doors. Dividers and
  railings do not stop it, and rooms do not have to be drawn as Areas.
- **Doors, glass and shutters** follow the same rules as [Sunlight](#sunlight), including
  `sunlight: false`, except for half-open shutters: a wall opening's shutter stops direct sun
  only when fully down, while ambient daylight dims in proportion to how far it is closed.
- **It follows the sun's height**, not its direction: none when the sun is more than 6° below
  the horizon, full once it is 6° above. If `sun.sun` is unreadable, there is no ambient light.
- **Skylights** do not add ambient light yet.

<a name="plans-without-closed-wall-outlines"></a>
**If no walls form a closed outline**, the card uses the Areas instead. A door or window
touching exactly one Area lets light into that Area only, so draw an Area for every room.
With neither closed walls nor Areas there is no ambient light. The card chooses once for each
floor: if any building on the floor is closed, openings outside a closed outline are ignored.

## Rendered light layers

**YAML only.** Put `lightLayers` and [`overlays`](#things-that-come-and-go-overlays)
alongside `image` in the same [floor](configuration.md#floor) under `floors:`,
even for a single floor. The card ignores both at the top level.

The sunlight, glows and spots above are drawn by the card: they suit a plan drawn as walls
and openings. A background **rendered from a 3D model** (Blender, SketchUp, an architect's
visualisation) already has walls, furniture and shadows in the picture, and painted glows
on top of it look stuck on. For that kind of plan, render the light itself as separate
pictures and let the card mix them live.

```yaml
floors:
  - id: ground
    image: /local/plan/base.jpg          # the house with every light off
    lightLayers:
      - { image: /local/plan/sky.jpg, sun: sky }
      - { image: /local/plan/sun_120.jpg, sun: 120 }
      - { image: /local/plan/sun_180.jpg, sun: 180 }
      - { image: /local/plan/sun_240.jpg, sun: 240 }
      - { image: /local/plan/kitchen.jpg, entity: light.kitchen_strip }
      - { image: /local/plan/garage.jpg, entity: light.garage, intensity: 1.3 }
```

| All lights off | A dimmed red lamp, the ceiling light and the pendants |
| --- | --- |
| ![The base render: the plan with every light off, at night.](img/light-layers-1-base.jpg) | ![Lamp layers added: a red floor lamp at half brightness, the ceiling light and kitchen pendants, each lighting only its own corner.](img/light-layers-2-lamps.jpg) |

| Afternoon sun | An overlay shown (the car is home) |
| --- | --- |
| ![Sun layers: the afternoon sun falling through the windows onto the floor.](img/light-layers-3-sun.jpg) | ![The same afternoon with the car overlay shown in the carport.](img/light-layers-4-overlay.jpg) |

Each layer holds **only light** — black wherever that light does not reach — and is the
same size and camera as `image`. The card adds it on top (`plus-lighter`), so the
renderer's shadows, bounce light and the way light stops at a wall all stay exactly right.

| Field | Meaning |
| --- | --- |
| `image` | URL of the light-only picture. |
| `entity` | The layer shows while this entity is `on`, scaled by its `brightness` and tinted by its `rgb_color` (normalised, so a dimmed red bulb is red and dim). Works for switches too (full strength). |
| `state` | With `entity`: show while the entity is in this state (or any of a list) instead of `on`, at `intensity`, e.g. moonlight with `entity: sun.sun`, `state: below_horizon`. |
| `range` | With a numeric `entity`: `[min, max]` — no light at or below `min`, full at `max`, linear between. For lamps that are not smart themselves but whose light a sensor sees, e.g. a room's lux sensor (feed it a template that reads 0 in daylight, since daylight is already the sun layers). |
| `tint` | `false` keeps an entity layer white whatever colour the bulb reports. |
| `sun` | A compass bearing (0 = north, 90 = east): a picture of the sun shining from there. The two pictures either side of the real sun share the weight, so the light slides from the morning picture to the afternoon one. `"sky"` is the diffuse daylight through the windows. |
| `sun: moon` | Moonlight: the picture of a full moon high up, scaled by the moon's real height, its phase (new moon: nothing), how dark it is (none until the sun is down) and the clouds, worked out from your instance's location exactly as [moonlight](#moonlight) does. |
| `intensity` | Multiplier, default 1. Above 1 brightens. |
| `flicker` | `true` lets the light pulse gently (opacity wandering between about 65 % and 100 %), like a TV changing scenes or a fire. Off with reduced motion. |
| `pulse` | `true` makes the layer breathe clearly, fading between about a third and full every 2.4 s: an alert, e.g. a car that is unlocked or a door left open (see [alerts](#alerts-a-pulsing-glow)). Wins over `flicker`. Off with reduced motion (shown steady). |

- A layer with **neither `entity` nor `sun`** is always on at its `intensity` — e.g. the
  garage light's picture at `intensity: 0.08` as a faint fill, so a windowless room is
  never pure black.
- Sun layers follow `sun.sun` (or a pinned `sunBearing`), fade with the sun's height like
  [sunlight](#sunlight) and thin with [clouds](#clouds). The sky layer fades with height
  only. Past the last picture (night side) the nearest one takes all the weight; the
  height has faded it out by then anyway.
- A layer weaker than 0.4% is not drawn at all.
- A layer gives either `entity` or `sun`: with both, the entity drives it and `sun` is
  ignored.
- The layers need `mix-blend-mode: plus-lighter`. In a browser without it (some older
  WebViews) they are skipped, so the plan shows its base `image` unlit rather than covered
  by black pictures; overlays still show, without their light.
- **Rendering them:** in Blender (Cycles), give each light its own *light group*, enable the
  light-group passes and write each `Combined_<group>` pass to its own file (denoise each
  one). Lights and sun lamps that are not in a group go to a `base` group: that render is
  your `image`. Store them as JPEG; light-only pictures are mostly black and compress to
  50–150 kB at 2000 px.

### Things that come and go: overlays

**YAML only.** Add `overlays` to the same entry in `floors:` as the background
`image`. Each overlay draws a **cut-out** over the plan while an entity says it is
there, such as a car on the driveway or an open garage door.

```yaml
floors:
  - id: ground
    image: /local/plan/base.jpg
    overlays:
      - image: /local/plan/car_explorer.png     # PNG with alpha, same framing as the floor image
        entity: person.ford_explorer
        state: home                             # default "on"; a list means any of them
        lightLayers:                            # the same lights, rendered with the car in place
          - { image: /local/plan/cars_sun_180.jpg, sun: 180 }
          - { image: /local/plan/cars_sky.jpg, sun: sky }
          - { image: /local/plan/cars_porch.jpg, entity: light.front_door }
```

The cut-out is the object as the *base* render shows it; its own light layers are the same
lights rendered with the object in place, added on top and clipped to the cut-out's
alpha. So a car is lit by the morning sun and the porch lamp exactly like the driveway
around it, and when it leaves the plan shows the empty driveway from the floor's own
layers. Overlays draw over the floor's light layers, in the order given, and need no
entity (always shown) when you only want a fixed foreground piece. They **fade** in and out over 0.6 s (off with reduced motion; fading in needs a browser with `@starting-style`), and one that has just gone keeps its light until it has faded. An overlay that is not shown is not in the page at all, so its pictures are only downloaded once it first shows.

In Blender, render the light groups a second time with the objects in place (a render
border around them keeps it quick) and write an *Object Index* mask per object (ID Mask
node); multiply the base render by the mask into a PNG's alpha.

#### Alerts: a pulsing glow

A light layer with `pulse: true` breathes, which makes it an alert that's easy to spot
without shouting. The nicest version is a light you render for it: a coloured light
under a car (an underglow on the driveway) or above a door, in its own light group. Use it
as a floor light layer, driven by the entity that should raise the alert:

```yaml
    lightLayers:
      - image: /local/plan/car_glow.jpg        # a red area light under the car, own light group
        entity: binary_sensor.car_unlocked_at_home
        pulse: true
```

Floor light layers draw beneath overlays, so the car's cut-out covers the glow under it
and only the lit ground around it shows. Feed it an entity that is only on while the car
is there, or the glow lights an empty driveway.

A quicker version without rendering: make a picture of an overlay's mask filled with one
colour on black and add it as one of the overlay's light layers with `pulse: true`.
Clipped to the cut-out, the object itself glows. With no `entity` it follows the overlay,
e.g. a door's "open" cut-out pulses exactly while the door is open.

![A car on a rendered driveway with a red glow underneath that breathes while its doors are unlocked](img/pulse.gif)

## Clouds

Set **`cloudCoverEntity`** and the light thins as the sky clouds over:

```yaml
type: custom:easy-floorplan-card
sunlight: true
ambientDaylight: true
cloudCoverEntity: weather.forecast_home
```

Use a `weather` entity that has a `cloud_coverage` attribute, such as Met.no's, or a sensor
that gives cloud cover as a percentage. In the editor it is **Project → Lighting → Sunlight →
Clouds**, shown while ambient daylight is on or sunlight follows the real sun.

- Under full cloud, patches of sunlight and moonlight keep a quarter of their strength, and
  ambient daylight keeps 70%.
- The shade around the sun patches stays, so a cloudy plan looks darker and flatter.
- If the entity is missing or unreadable, nothing is thinned.
- A pinned `sunBearing` ignores clouds. Ambient daylight does not.
- During history replay, the clouds are those of the moment being replayed.
