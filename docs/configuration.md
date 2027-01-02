# Configuration reference

Every key the card accepts. The editor writes this for you — you only need this file
to hand-edit YAML or to see what a control maps to.

Back to the [README](../README.md).

## Writing coordinates in YAML

Quote the lowercase **key** `'y'` wherever you write a coordinate, including
openings, devices, furniture, text, trackers, area points, roof points, callout
panels, panel anchors and the floor switcher:

```yaml
'x': 480
'y': 141
```

Home Assistant's YAML 1.1 editor can interpret both unquoted `y` and `Y` as
boolean `true`, saving the coordinate as `'true': 141`. Replace that key with
`'y': 141`; quoting the value or using uppercase `'Y'` does not fix the key.
The card and visual editor report the affected configuration path when a
required `y` is missing or is not a finite number. The visual editor creates
the lowercase property and Home Assistant quotes it when writing YAML.

The examples also quote `'x'` for consistency. This is optional: unquoted `x`
is safe, and Home Assistant's YAML serializer may remove those unnecessary
quotes when saving while retaining the required quotes around `'y'`.

## Top level

| Option       | Type     | Default            | Description                                  |
| ------------ | -------- | ------------------ | -------------------------------------------- |
| `type`       | string   | —                  | `custom:easy-floorplan-card`                 |
| `title`      | string   | —                  | Optional card header.                        |
| `width`      | number   | `1000`             | Virtual canvas width, in canvas units.       |
| `height`     | number   | `600`              | Virtual canvas height, in canvas units.      |
| `grid`       | number   | `20`               | Gap between grid lines, in canvas units — smaller means finer. |
| `snap`       | number   | follows `grid`     | Snap step in canvas units, always absolute. Omit to follow the grid, `0` for free placement. The editor shows a custom step as a percentage of the grid. |
| `rotation`   | number   | `0`                | Rotate the card `90`, `180` or `270`° — a landscape plan on a portrait wall tablet. Icons and labels stay upright; the editor always shows the plan as drawn. |
| `rotationPortrait` | number | (same as `rotation`) | Rotation to use while the **screen** is portrait, overriding `rotation`. Unset means `rotation` applies whichever way the screen is. See [Rotation that follows the screen](appearance.md#rotation-that-follows-the-screen). |
| `rotationLandscape` | number | (same as `rotation`) | Rotation to use while the screen is landscape. The mirror of `rotationPortrait`; set either, or both. |
| `view` | string | `2d` | `3d` shows standing walls, openings and furniture. Display only; the editor stays flat. See [3D view](floors-and-3d.md#3d-view). |
| `projection` | string | `plan` | Prototype alias: `iso` selects 3D when `view` is unset. |
| `appearance` | string | `normal` | `line-art` draws crisp outlines on white while keeping device states and actions live. See [Live appearance and view controls](appearance.md#live-appearance-and-view-controls). |
| `showViewControls` | boolean | `false` (enabled for new plans) | Show 2D/3D, Normal/Line art, quarter-turn rotation and reset controls below the plan. Viewer choices stay local to this card. |
| `viewResetAfter` | number | `0` | Seconds without a touch, click or key press before the card goes back to the saved view, as **Reset view** does (5–3600; `0` never does). See [Return to the saved view](appearance.md#return-to-the-saved-view). |
| `showExport` | boolean | `false` | Offer an optional SVG download in the view controls, or an **Export SVG** button when those controls are hidden. Downloads static line art of the active floor in the current view and rotation. See [SVG export](appearance.md#svg-export). |
| `wallHeight` | number | `60` | Standing wall height in canvas units, clamped to 0–400. Ignored in 2D. Can be overridden per wall via `height`. |
| `furniture3d` | boolean | `false` | Opt in to detailed furniture models in the isometric view; missing models retain block rendering. See [3D furniture](floors-and-3d.md#detailed-3d-furniture). |
| `furnitureSeparateSection` | boolean | `false` | With detailed models enabled, use a separate furniture cut instead of `wallHeight`. |
| `furnitureSectionHeight` | number | `180` | Separate furniture cut height in canvas units, clamped to 0–400. Used only when both furniture options are enabled. |
| `wallOpacity` | number | `1` | Standing wall opacity, clamped to 0–1. Furniture and opening panels keep their own paint. Ignored in 2D. |
| `showDeadSpaces` | boolean | `false` | Hatch every space the walls seal off that no door or window reaches, worked out from the walls and openings themselves. See [Dead spaces](behavior.md#dead-spaces). |
| `sunDimming` | boolean | `false` | Dim through dusk, brighten through dawn, from the HA instance's sun. See [Follow the sun](lighting.md#follow-the-sun). |
| `sunBrightnessMin` | number | `0.45` | Brightness once the sun is fully down, 0–1. |
| `sunBrightnessMax` | number | `1` | Brightness in full daylight, 0–1. |
| `sunlight`   | boolean  | `false`            | Let the sun in: light through every window and open door, walls casting the shade behind them. See [Sunlight](lighting.md#sunlight). |
| `north`      | number   | `0`                | Where north points on the plan, degrees clockwise from the top of the canvas. What makes the sun angle describe the house rather than the drawing. |
| `sunBearing` | number   | live sun           | Compass bearing of **where the sun is** (0 = north, 90 = east); the light travels the other way. Absent, the plan follows `sun.sun`'s azimuth and the light swings through the day. |
| `sunShade`   | boolean  | `true`             | Darken everywhere the light does not reach. Off draws the patches alone, leaving the plan as bright as it was. |
| `sunlightColor` | string | warm white        | Colour of the light the openings let in. |
| `sunShadeColor` | string | black             | Colour of that shade — a blue reads as cold north light, a warm grey as dusk. |
| `ambientDaylight` | boolean | `false`          | Soft room-aware daylight from the sky through exterior openings, independent of sun bearing. Needs closed outside walls, or Area polygons. See [Ambient daylight](lighting.md#ambient-daylight). |
| `sunReach`   | number   | `0.34`             | How far light carries from an opening, as a fraction of the plan's shorter side. It fades out over that distance rather than stopping at it, and shortens as the sun climbs. Clamped to `0.02`–`1.5`; anything unreadable falls back to the default. |
| `skylightDrop` | number | `0.55`             | How far a **skylight's** patch of sun slides from the skylight before it reaches the floor, as a fraction of `sunReach`. Stated against the reach because the reach already carries `1/tan(elevation)`, which is exactly the factor a ceiling height needs — so a midday sun drops the light nearly straight down and an evening one throws it across the room. Per skylight, `ceilingHeight` multiplies it. Clamped to `0`–`4`. |
| `moonlight` | boolean | `false` | Once the sun is down, let the moon in through the same openings: a cool light from the moon's real position, as bright as it is full. Needs `sunlight` following the real sun. See [Moonlight](lighting.md#moonlight). |
| `cloudCoverEntity` | string | — | A `weather` entity (its `cloud_coverage`) or a cloud cover sensor in %. Cloud thins the sun patches to a quarter at full cover, keeping the shade, and ambient daylight to 70%; unreadable dims nothing. See [Clouds](lighting.md#clouds). |
| `skin`       | string   | `default`          | Built-in look for the whole plan: `default`, `odnetnin`, `pastel` or `tron`. See [Skins](appearance.md#skins). |
| `pressEffect`| string   | `scale`            | Feedback when a device is pressed: `scale`, `ripple`, `flash` or `none`. Only devices that actually do something respond. See [Press feedback](elements.md#press-feedback). |
| `offlineStyle`| string  | `dim`              | How a device whose entity is **offline** is drawn: `dim`, `strike` (dimmed with a diagonal through the badge) or `none`. See [Offline devices](behavior.md#offline-devices). |
| `compactHeader`| boolean | `false`           | Draw the title inside the plan and the floor buttons in a row, instead of spending a card header row on them. See [Compact header](appearance.md#compact-header). |
| `overlayScale`| string  | `fixed`; `plan` in new plans | How badges, labels, room names and text are sized: `plan` = canvas units so they scale with the drawing, `fixed` = screen pixels. A card added from the picker is created with `plan`; a config that doesn't say renders `fixed`, which is what every plan drawn before the option existed was laid out in. See [Overlay scale](appearance.md#overlay-scale). |
| `overlayMinWidth` | number | — | Minimum displayed plan width (px) used to size the overlay under `plan`; 0 disables it. See [Minimum overlay size](appearance.md#minimum-overlay-size). |
| `zoomedOverlayScale` | number \| `auto` | `1` | Overlay size while zoomed in to a room, as a multiple of its size at full plan. `auto` grows badges with the room instead — bigger by exactly the room's own zoom factor, so a focused room reads larger while its devices crowd each other no worse than at full plan, which no fixed multiplier can express because the fitted zoom differs room by room. `1` — the default — holds badges, labels and text at the size they have unzoomed, which is what zooming has always done. Raise it for a wall tablet read at arm's length, lower it to get a dense room's badges out of the way. Applies to the whole overlay so a badge and its label scale as one thing, and does nothing at full plan. |
| `roomFocus`  | boolean \| object | — | Walk the zoom from room to room. `true` adds previous/next controls and lets the arrow keys move between rooms — the only way to zoom a room without a pointer, since a room that merely zooms is not a tab stop. As an object: `controls` (default `true`), `interval` seconds to dwell on each room before moving on (2–600, omitted means it only moves when asked), and `rooms` naming the visiting order. Any tap or key press restarts the dwell. See [Moving between rooms](appearance.md#moving-between-rooms). |
| `zoomControls` | boolean | `false` | Adds +/− buttons that zoom in steps of 1.5× about the middle of the view (up to 10×) and hold that level, lets the zoomed plan be dragged around with a mouse or one finger, makes Ctrl+wheel (or a trackpad pinch) zoom about the cursor, and lets two fingers pinch-zoom and pan on a touch screen. Starts from a zoomed room when there is one. Escape and the zoom-out button return to the whole plan. See [Zoom buttons and dragging](appearance.md#zoom-buttons-and-dragging). |
| `background` | string   | skin / card bg     | Canvas background color (CSS / hex). Overrides the skin's paper. |
| `palette`    | Palette[]| —                  | Named colours for this plan, referenced from any colour field as `var(--fp-color-<name>)`. See [Named colors](appearance.md#named-colors). |
| `roomTints`  | string   | `off`              | `auto` gives every room without its own `color` a soft tint, different from the rooms it shares a wall with and stable across reloads. See [Room tints](appearance.md#room-tints). |
| `floors`     | Floor[]  | —                  | Per-floor element groups (see [Floor](#floor)).   |
| `defaultFloor`| string  | first floor        | Id of the floor shown first, unless the URL names one (see [Floor](#floor)). |
| `floorSwitcher` | object | classic, automatic layout, top-right corner | Optional `style: default` or `buttons` (larger dashboard buttons); `layout: auto`, `horizontal` or `vertical`. Optional `x` and `y` place the centre in canvas units and follow `rotation`. Style and layout work without coordinates. See [Floor button appearance](floors-and-3d.md#floor-button-appearance) and [position](floors-and-3d.md#where-the-floor-switcher-sits). |
| `walls`      | Wall[]   | `[]`               | Wall segments (single-floor / floor 1).      |
| `openings`   | Opening[]| `[]`               | Doors, windows, skylights and passages.      |
| `items`      | Item[]   | `[]`               | Entity devices.                              |
| `texts`      | Text[]   | `[]`               | Free text labels.                            |
| `furniture`  | Furniture[]| `[]`             | Gray furniture/fixture diagrams.             |
| `trackers`   | Tracker[]| `[]`               | Live position trackers (see [Tracker](#tracker)).    |
| `areas`      | Area[]   | `[]`               | Named room polygons (see [Area](#area)).          |
| `panels`     | FloorInfoPanel[] | `[]`         | Floating callout HUD and telemetry panels (see [Callout panels](callout-panels.md)). |
| `symbols`    | map      | —                  | Furniture symbols this plan defines for itself, merged over the shipped library. See [Drawing your own](elements.md#drawing-your-own). |
| `historyReplay` | object | disabled | Optional history replay controls. Set `enabled: true` to show replay controls and load Home Assistant history for mapped entities only. |

Without `floors`, the card groups top-level `walls`, `openings`, `items`, `texts`,
`furniture`, `trackers`, `areas`, `roofs` and `panels` into a single floor. Once you
list a floor under `floors:`, the card reads those lists from each floor instead.
[Screens](#screens), [light layers](lighting.md#rendered-light-layers) and
[overlays](lighting.md#things-that-come-and-go-overlays) require `floors:` even
on a single-floor plan.

### Palette

One entry per named colour. See [Named colors](appearance.md#named-colors) for how to
point a field at one.

| Option  | Type   | Default | Description                                            |
| ------- | ------ | ------- | ------------------------------------------------------ |
| `name`  | string | —       | Shown in the dropdown, and what the reference is built from: lowercased, with anything but letters and digits turned into `-`. `Warm white` is `var(--fp-color-warm-white)`. |
| `color` | string | —       | Any colour the card accepts — hex, a CSS name, `rgb()`, `color-mix()`, or a theme `var()`. |

An entry with no usable name, or a colour the card would refuse anywhere else, is
dropped — the rest of the palette still works. Two names that reduce to the same
reference are the same colour, and only the first is kept.

## History replay

`historyReplay` is optional and off by default.

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `enabled` | boolean | `false` | Offers the **Replay** button on the card. Replay itself stays off until you press it. |
| `lookbackSeconds` | number | `3600` | Initial replay window length in seconds. Must be positive. |
| `defaultSpeed` | number | auto | Playback speed in simulated seconds per real second. `1` means real-time. |
| `debug` | boolean | `false` | Log replay lifecycle (load, seek, play, pause) to the browser console. Off by default — seeking logs once per frame. |
| `numericSteps` | number | unset | Thin numeric sensor drift to this many levels of each sensor's observed range, to cut the time a freshly loaded window takes to draw. Discrete states — lights, doors, covers — are never thinned. Unset keeps every point. |

`enabled: true` puts a **Replay** button on the card and nothing else. The plan keeps
showing live state until you press it; opening the panel loads the chosen window and
puts the plan at the *start* of it, and the **live** button in the panel's corner
closes replay and hands the plan back to Home Assistant. There is no separate on/off
setting and no mode to be stuck in: open means replay, closed means live. The panel's
clock — the highlighted timestamp in its header, and the one riding the timeline
playhead — is where in time the plan is being drawn from.

Choose **Show log** and click a row to jump to that event, or tab to it and press
**Enter** or **Space**. Dragging across the text selects it without moving the playhead.

Closing keeps the window loaded, so reopening on the same range does not fetch it
again.

A busy plan can load thousands of points a numeric sensor never meaningfully moved
through, and each one becomes a marker on the timeline. `numericSteps: 25` keeps the
shape of every curve — including its peaks — while drawing far fewer of them:

```yaml
historyReplay:
  enabled: true
  lookbackSeconds: 7200
  numericSteps: 25
```

In the expanded lane view, clicking a lane's label switches that lane off — its
markers go, and so does its contribution to the collapsed summary bar. The row stays
behind, struck through, so you can click it again; a "Show all" control appears while
anything is hidden, including after you collapse the lanes. It's a view preference for
the session, not config.

Separately from this, and not configurable: the timeline draws at most 150 markers
per lane, spending them on each sensor's largest moves. A sensor that genuinely
swings across its whole range — a distance tracker, say — survives `numericSteps`
almost intact and would still paint the lane as one solid bar. Replay steps through
every value it loaded either way; the cap only decides what gets a marker.

## Floor

`{ id, name, short?, color?, haFloor?, image?, imageFit?, imageOpacity?, lightLayers?, overlays?, screens?, walls, openings, items, texts, furniture, trackers, areas, panels }`
— a named floor with its own elements. Add, rename, reorder, switch and delete floors from
the editor's **floor** controls; the card shows a switcher when there is more than one.

- **`short`** — abbreviation for the card's switcher button (`GF`, `1st`…), full name as
  its tooltip. **`color`** accents that button while its floor is active. The top-level
  **`defaultFloor`** picks which floor the card opens on. `?floor=` in the URL opens another
  one by id or `haFloor`, for example `/dashboard-home/0?floor=basement`. A card without that
  floor ignores it.
- **`panels`** — floating callout HUD panels and telemetry cards anchored to rooms, furniture,
  roofs, or fixed coordinates. See [Callout info-panels](callout-panels.md).
- **`haFloor`** — id of a linked Home Assistant floor, set from the floor gear popover.
  It auto-names the floor and lets a `?floor=` link name it.
- **`sectionFacing`** — makes the floor a **vertical section** (issue #414): a cut through
  the building with the sky at the top and the ground at the bottom, storeys stacked one
  above the other. The value is the compass bearing you face when looking at the drawing
  (0 = north, 90 = east). Set it under **Project → Plan → Storey** using the **Vertical section** switch.
  See [Sunlight on a section](lighting.md#sunlight-on-a-section).
- **`image`** — a background URL (e.g. `/local/floorplan.png`) drawn behind the elements,
  for tracing over a real plan. **`imageOpacity`** (0–1, default 1) fades it.
- **`imageFit`** — how that image maps onto the canvas, per floor so scans of differing
  resolutions can each choose:

| `imageFit` | What it does |
| --- | --- |
| `stretch` *(default)* | Fills the canvas, distorting if the ratios disagree. |
| `contain` | Scales to fit, keeping proportions — may leave the canvas showing on two sides. |
| `cover` | Fills the canvas keeping proportions, cropping the overflow. |

`stretch` is the default so plans already traced over one don't shift away from their
walls. Note the card is still stretched into whatever box the dashboard gives it, so keep
`width` / `height` close to the shape it occupies on screen or a `contain` image looks
distorted anyway.

- **`lightLayers`** — pictures of light added on top of `image`, for a background rendered
  from a 3D model: one per lamp (`entity`), a few for the sun (`sun: <bearing>`) and one for
  the sky (`sun: "sky"`). See [Rendered light layers](lighting.md#rendered-light-layers).
- **`overlays`** — cut-outs of things that come and go (a car on the driveway, a door
  drawn open), shown while an entity is in a given state and lit by their own light
  layers. See [Things that come and go](lighting.md#things-that-come-and-go-overlays).

### Screens

**YAML only.** To show a media player's picture on a TV in the plan, add `screens`
to an entry in `floors:`, even for a single floor. The card ignores `screens` at
the top level. If your plan uses top-level `walls`, `items` or other element lists,
move them into that floor too.

```yaml
floors:
  - id: ground
    name: Ground floor
    screens:
      - entity: media_player.living_room_tv
        corners:
          tl: { x: 675, 'y': 88 }
          tr: { x: 703, 'y': 144 }
          bl: { x: 675, 'y': 112 }
```

`{ entity, corners: { tl, tr, bl }, states?, opacity?, showBlank? }`

The player's `entity_picture` (e.g. an Android TV or Fire TV screen capture, or album
art) updates live. Mark the top-left, top-right and bottom-left corners of the screen
on the canvas. The card stretches the picture onto that parallelogram. On a plan
rendered with an orthographic camera, three corners place it exactly.

The picture shows in any state but `off`, `standby`, `unavailable` and `unknown`, or
only in the listed `states`. A capture that is entirely black (a streaming app that
blocks screen capture) is not drawn unless `showBlank: true`, so a TV light layer
(`flicker: true`) can stand in for it. During [History Replay](#history-replay) no
picture is drawn: the player's picture is not part of its history, so live content
would pass as the past.

![A TV in a rendered demo apartment showing the player's picture, changing with it, and an all-black capture skipped](img/screens.gif)

### Media player artwork on 3D furniture

For a wall-mounted display, set `screenEntity` on the furniture instance in YAML.
The picture follows the front face (local `y = 0`) when you move or rotate it.
Use the normal 3D view with `furniture3d: true`. No `screens` coordinates are needed.

Artwork stretches to fill the display, including square album covers.
The section cut must reach the top of the display. In this example, the bottom
is 130 canvas units above the floor and the display is 56 units tall, so the cut
must be at least 186. The default wall height of 60 hides the entire display.
To keep low walls, use
`furnitureSeparateSection: true` and `furnitureSectionHeight: 200` instead of raising
`wallHeight`.

Add these settings and the custom single-box symbol to the card, then add the
furniture entry to the desired floor.

```yaml
view: 3d
furniture3d: true
wallHeight: 200
symbols:
  wallDisplay:
    id: wallDisplay
    name: Wall display
    category: living
    size: { w: 100, h: 6 }
    parts: [{ rect: [0, 0, 100, 100] }]
    model3d:
      version: 1
      units: cm
      size: { width: 100, depth: 6, height: 56 }
      parts: [{ box: [100, 6, 56], position: [0, 0, 0] }]
```

```yaml
furniture:
  - id: lounge_display
    type: wallDisplay
    x: 200
    'y': 150
    w: 100
    h: 6
    angle: 90
    elevation: { from: 130 }
    screenEntity: media_player.living_room_tv
```

The picture disappears when the player is off, the capture is black or missing,
the front faces away, or the section cuts through the screen. Line art and
History Replay omit live pictures. Multi-part models, including the built-in
TV with a stand, do not support this option.

![Example media artwork on a wall display](img/wall-display.png)

### Background images on older WebViews

An older WebView can leave a device badge visible while the plan and background
image disappear because the plan has collapsed to zero width. The card includes
a width fallback to keep the plan visible when the WebView cannot use its normal
height-aware sizing.

The comparison below reproduces this layout failure, consistent with the symptoms
in [issue #339](https://github.com/irori-org/easy-floorplan/issues/339). It uses
Chromium with missing CSS support simulated; the cause on the reporter's Android
device still needs confirmation.

![Before the fallback, the plan collapses and only a badge remains; after the fallback, the background image and badge stay aligned.](img/floor-image-cqh-fallback.jpg)

## Wall

`{ id, x1, y1, x2, y2, thickness?, height?, kind?, locked? }` — endpoints in virtual units.

**`thickness`** is the stroke width in virtual units, set per wall by the **Thickness**
slider in the editor. It defaults to `8` and is capped at `10`: a doorway is cut through
the wall layer with a mask sized off the shared default, not per wall, so a wall drawn
wider than the cap would not be fully cleared by its own door or window.

**Wall finishes** in the wall editor lets you style each side independently. Look from
the start point towards the end point. For a wall drawn from left to right, the left
side faces the top of the plan. The editor labels each side with its current direction.

```yaml
walls:
  - id: exterior
    x1: 40
    y1: 100
    x2: 480
    y2: 100
    leftTexture: brick
    leftColor: "#ab5944"
    rightColor: "#f6f2e9"
```

Both sides accept a color and an optional texture (`brick`, `wood`, `concrete`, or
`tile`). Plain removes the pattern. Clearing a color restores the texture's default
tone or the current skin for plain walls. The editor and 2D plan show two color
bands. The isometric view adds the pattern to the visible side, including the wall
below a window. Line art, dividers and railings retain their usual appearance.

[Wall finishes in the editor](img/wall-finish-editor.png) · [2D color bands](img/wall-finish-2d.png)

| Isometric view | Same walls rotated 180° |
| --- | --- |
| ![Brick finish around the window and tile around the door](img/wall-finish-3d.png) | ![Reverse view showing wood and plain wall faces](img/wall-finish-reverse.png) |

**`height`** is the standing wall height in canvas units (`0..400`) in 3D isometric view
(`view: 3d` / `projection: iso`). When unset, the wall defaults to the card's overall
`wallHeight` setting (default `60`). Openings (doors, windows, passages) placed along the
wall automatically scale to match its height. Editor: **Height**. See
[Wall height](floors-and-3d.md#wall-height).

**`kind`** is `wall` (the default, never written) or `railing` — the low edge of a
balcony, terrace or gallery. A railing is drawn at 40% of the wall weight, lamp light and
sunlight carry on over it, and it seals off no dead space. Editor: **Kind**. See
[Balcony railings](elements.md#balcony-railings).

## Opening (door / window / skylight / passage)

A `skylight` is a hole in the **ceiling** — a velux, a roof light, a lantern —
rather than in a wall, so it reads a slightly different set of these fields.
See [Skylights](lighting.md#skylights) for what the sun does with one and
[Roof windows](elements.md#roof-windows) for how it is drawn.

| Field         | Type                        | Description                                            |
| ------------- | --------------------------- | ------------------------------------------------------ |
| `id`          | string                      | Unique id.                                             |
| `type`        | `door` \| `window` \| `skylight` \| `passage` | The kind of opening. A `passage` is a gap in the wall with nothing in it — an open doorway or an archway: it cuts the wall like a door but draws no leaf, arc or jambs, and is always open to light, so it ignores `motion`, `sash`, `sashSpan`, `sliderStyle`, `glazed` and `invert`. See [Passages](elements.md#passages). A `skylight` snaps to no wall, cuts no wall band, opens no doorway for a lamp's pool, and is never the way into a [dead space](behavior.md#dead-spaces) — it is not in a wall to begin with. It is always top-hung, so it ignores `motion`, `sash`, `sashSpan`, `sliderStyle` and `flipH`. |
| `width`       | number                      | **Skylights only**: the other plan dimension, across `length`. A roof window is a rectangle you look down on, so it needs both sides — and the patch of sun it lays is that rectangle, moved. Defaults to 0.62 of `length` (portrait, like an ordinary velux). |
| `ceilingHeight` | number (clamped `0.1`–`8`) | **Skylights only**: how high the ceiling is here, as a multiple of an ordinary storey (default `1`). Not a distance — the plan has no vertical unit — but the multiplier on how far the patch of light slides before it lands, which is the only thing a ceiling height changes about a plan view. `2` is a stairwell, `0.6` a low attic. Scales `skylightDrop`. The editor's slider offers `0.2`–`4`, which is the useful range; YAML may go further and is clamped. |
| `sill`        | number (clamped `0`–`0.8`)  | **Windows only**: sill height as a share of the wall height (default `0.35`). `0` is a floor-to-ceiling window — a French window, a glazed wall — whose glass starts at the floor; `0.6` a high bathroom window. Only the 3D view draws it: a plan shows a window the same at any height, and the light is worked out on the plan. The editor offers it as **Sill height** under **Properties**. |
| `motion`      | `swing` \| `slide` \| `roll` \| `fixed` \| `awning` | How it moves: hinged (default), sliding panels, a roll-up curtain (garage / roller shutter), `fixed` — a window that does not open (bay, picture, sealed pane) — or `awning`, hinged at the head and swung out at the sill. A fixed opening draws no leaf and no arc, ignores `entity` for its drawing, and never counts as a gap; glazing still applies, so it passes daylight like the glass it is. See [Top-hinged windows](elements.md#top-hinged-windows) for `awning`. |
| `sunlight`    | boolean                     | `false` takes this opening out of the **natural** light entirely — both [Sunlight](lighting.md#sunlight) and [Ambient daylight](lighting.md#ambient-daylight) — it admits no light and blocks it like wall, however open it is drawn. Editor: **Lets sunlight in**. For the solid door with no sensor, which the plan draws open. |
| `glazed`      | boolean                     | Lets light through even when shut. Defaults per type — a window and a skylight are glass, a door is not. Set `true` on a **patio or French door**, which is drawn as a door because that is how it swings but is a wall of glass; set `false` on an opaque window like a glass-brick panel or a hatch, which then admits light only as far as it is open. Every light layer reads it — [Sunlight](lighting.md#sunlight), [Ambient daylight](lighting.md#ambient-daylight) and a lamp's own pool — so glass is glass to all three. A **skylight** is the exception, and only for ambient: ambient light needs a source on a wall, and a roof light sits inside a room rather than on a wall, so it is not an ambient source and its glazing is not read there. Direct sunlight and a lamp's pool are unaffected. A `motion: roll` window is the exception: that is a roller shutter standing in for the glass, so it is judged by how far down it is. **On a skylight this is the field to know about**: glazed (the default), the sash makes no difference to the light and only the blind does, which is the truth about a velux and a surprise to anyone who bound the sash expecting a switch. `false` is the roof **hatch** — a loft door, a smoke vent, a lantern with a solid flap — where the sash itself is what lets the light in. |
| `sashSpan`    | number (0.05–1)             | Share of the opening the operable leaf covers; the rest is drawn as a fixed pane — thin glass on a window, a solid panel on a door. Default 1 (the leaf fills the frame). Single-**leaf** swing openings, doors included — a double already splits the frame between its leaves. The leaf hangs at the hinge jamb, so `flipH` moves it and its pane together, and a half-width leaf swung wide open clears half the opening rather than all of it. Values below `0.05` are clamped to it: a leaf of no width is a fixed pane, which `motion: fixed` says properly. |
| `sash`        | `single` \| `double`        | Swing openings only: how many hinged leaves. The default differs by type, because the ordinary cases do — a window opens with `double` (two casement sashes), a door with `single` (one leaf across the opening). Set it to draw a single-sash window or a **double door**; both leaves then hinge at their own jamb and trace their own arc. Ignored by sliding and rolling openings. |
| `shutterEntity` | string                     | An external shutter over the same gap — a skylight's **blind** (`cover` or contact), with its own open/closed state. A skylight's blind is the one shutter in the plan you see face-on, so its half-way positions count: the slats are drawn across the glass at the fraction the cover reports and the patch of sun narrows to match. A wall opening's shutter is edge-on and can only be up or down. With `entity` bound too, the card draws the shutter's own icon beside the opening — open/closed in both glyph and colour — and tapping that icon opens the shutter. Bound alone, the icon is opt-in through `showShutterIcon`. |
| `shutterStyle` | `swing` \| `roll`           | Louvered panels or a roll-up curtain. Defaults from the entity (contact → `swing`, `cover` → `roll`). |
| `shutterInvert` | boolean                   | Flip the shutter's open/closed reading — a reed contact on hinged panels often reads `on` when they are shut. Separate from `invert`. |
| `shutterSecondaryEntity` | string            | Hinged shutters only: a second contact for the shutter's other panel, so one can be folded back while the other is still across the glass. Its own key rather than `secondaryEntity` — a double casement behind a pair of shutters has four leaves. `shutterInvert` covers both panels; the roll curtain ignores it. |
| `shutterActiveColor` | string               | Shutter color while open. Falls back to `activeColor`, then the accent. |
| `shutterFlipV` | boolean                    | Hang hinged panels on the sash's own side of the wall instead of the far side. Ignored by the roll curtain. |
| `x`, `y`      | number                      | Center position.                                       |
| `length`      | number                      | Length along the wall — and for a **skylight**, which is in no wall, its longer plan side. `width` is the other one. |
| `angle`       | number                      | Rotation in degrees.                                   |
| `entity`      | string                      | Contact `binary_sensor`, `cover` or `lock` driving open/closed (a `cover`'s `current_position` gives partial travel). A **lock** reads `unlocked` as open and `locked` as closed — see [Doors on locks](behavior.md#doors-on-locks). |
| `secondaryEntity` | string                  | Anything with **two leaves**: a second contact / `cover` for the other leaf, so each moves on its own state. That means the two-panel sliders (`biparting`, `biparting-bypass`, `converging`) and any hinged double — a casement window, or a `sash: double` door. `entity` drives the leaf at the −x jamb, so `flipH` swaps which sensor draws which. Unset = both follow `entity`; ignored where there is only one leaf. |
| `tiltEntity`  | string                      | Hinged windows only: a tilt-and-turn window's tilt sensor, an angle in degrees (a Shelly BLU Door/Window's `rotation`) or an on/off contact. While `entity` reads open and this reads tilted, the sash is drawn shut in its frame with its head leaning in (a dashed V in plan, leaning in 3D), and the light layers count it as only a little open. When `entity` reads shut the window is shut, whatever this says. A handle sensor whose `entity` state is `tilted` needs none. On a double sash the tilt is the first leaf's. See [Tilt-and-turn windows](elements.md#tilt-and-turn-windows). |
| `tiltThreshold` | number (°)                | The angle at or above which a numeric `tiltEntity` reads tilted. Default `2`. Ignored for an on/off sensor. |
| `tiltFull`    | number (°)                  | The angle a numeric `tiltEntity` reads fully tilted, against the tilt stop. Between `tiltThreshold` and this the sash leans in proportion. Default `5`. Ignored for an on/off sensor, which tilts all or nothing. |
| `invert`      | boolean                     | Flip the open/closed interpretation.                   |
| `activeColor` | string                      | Leaf/arc color while actively open (default primary). On a roll-up it colours the curtain and the track it leaves behind, so a fully raised shutter still reads as open. |
| `inactiveColor` | string                    | Leaf/arc color while **closed** (default: the wall color). The moving parts only — the jambs and frame stay the wall's color either way, so the symbol still reads as a hole in a wall. A shutter that is down follows it, as one that is up follows `activeColor`. An [offline](behavior.md#offline-devices) contact falls back to the wall color rather than drawing a confident "shut". See [Colors for on and off](behavior.md#colors-for-on-and-off). |
| `flipH`       | boolean                     | Mirror left↔right. Swing door: hinge jamb. Sliding: slide direction. |
| `flipV`       | boolean                     | Mirror across the wall so a swing opening faces the other room. |
| `showIcon`    | boolean                     | Draw this opening's **own** icon beside it (default `false`). Editor: **Show icon**. For the roll-up: raised, its curtain is gone and only the coloured track is left, which is easy to miss across a room. Tapping the badge opens the entity's dialog. It sits on the opposite face of the wall from the shutter's badge, so an opening with both never stacks them. |
| `icon`        | string                      | Override that icon. Absent, it is the entity's own — a **pair**, so the glyph itself says open or closed; an override is one glyph for both, and colour still reports the state. |
| `showShutterIcon` | boolean                 | Draw that icon. Defaults to `true` when `entity` is bound too, and `false` for a shutter bound alone — set `true` there for a roll-up shutter with no window contact, whose raised curtain leaves only its track line. Editor: **Shutter icon**. Turning it off changes nothing about the gestures — for a plan where every window has a shutter and the icons start to shout. |
| `shutterIcon` | string                      | Override the icon's glyph. Left unset it follows the shutter entity, whose default comes in an open/closed pair; an override is one glyph for both states, and colour still reports the state. |
| `tapTarget`   | `opening` \| `shutter`      | With both entities bound, which one a tap acts on (default `opening`); the other moves to press-and-hold. Editor: **Tap opens**. Pointing it at the shutter opens the shutter's dialog — it does not drive the motor; set `tap_action: toggle` for that. |
| `tap_action`  | ActionConfig                | Standard Lovelace action, acting on whichever entity `tapTarget` leads with (or on `shutterEntity` when it is the only one bound). By default an open/close `cover` toggles and everything else opens more-info. An action's own `entity` picks which of the two it acts on. |
| `hold_action` / `double_tap_action` | ActionConfig | With both entities bound, hold opens the shutter's more-info by default — a tap is never retargeted at the shutter motor. Double-tap does nothing unless configured. |
| `sliderStyle` | `single` \| `bypass` \| `biparting` \| `biparting-bypass` \| `converging` | With `motion: slide`: one panel (default), two stacking, two centre-parting into the walls, two centre-parting over a fixed panel at each jamb, or two running together to stack in the middle. |
| `locked`      | boolean                     | Pinned in place in the editor: it still selects, edits and deletes, but never moves, and it yields the click to anything unlocked on top of it. The editor writes it; the rendered card ignores it. See [Locking elements in place](editor.md#locking-elements-in-place). |

### Tilt-and-turn windows

See [Tilt-and-turn windows](elements.md#tilt-and-turn-windows) in the elements guide.

## Item (device)

| Field         | Type                                   | Default      | Description                                            |
| ------------- | -------------------------------------- | ------------ | ------------------------------------------------------ |
| `id`          | string                                 | —            | Unique id.                                             |
| `entity`      | string                                 | —            | Entity to bind. Without one the device is a static badge. |
| `secondaryEntity` | string                             | —            | **Legacy** spelling of the first `readings` row. Still read — it goes at the head of the list — but it has no editor field, and editing a device's readings rewrites it. Use `readings`. |
| `attribute`   | string                                 | —            | Show this attribute instead of the state (e.g. `current_temperature`). |
| `secondaryAttribute` | string                          | —            | **Legacy**, as above: the attribute for that first row — from `secondaryEntity`, or from `entity` when none. |
| `stateColor`  | rule[]                                 | —            | Badge/label color rules, regardless of on/off; beats `activeColor`. Each is `{ above? , state?, color, icon? }` — an exact `state` beats a threshold, the highest matching `above` wins, neither is the default, and a matching `icon` beats the device's own. |
| `x`, `y`      | number                                 | —            | Position.                                              |
| `kind`        | light/switch/sensor/binary_sensor/climate/cover/media_player/fan/camera/lock/humidifier/vacuum/generic | inferred | Used for the default icon. |
| `icon`        | string                                 | entity icon  | Override mdi icon.                                     |
| `name`        | string                                 | entity name  | Label / tooltip override. Unset, the device is named as Home Assistant's own cards name it. |
| `size`        | number                                 | `34`         | Icon badge diameter (px).                              |
| `elevation.from` | number | `0` | Badge and label height above the floor in canvas units (0–10000), for example `elevation: {from: 80}`. Editable as **Height above floor**. Only affects isometric view; the 2D position and floor lighting stay unchanged. Badges above the wall cutting height are displayed at that height; the stored physical height is preserved. Independent of furniture cutting height. |
| `angle`       | number                                 | `0`          | Icon rotation (deg).                                   |
| `display`     | `badge` \| `ripple` \| `iconRipple`    | `badge`      | How the device is drawn. The editor spells this as the **Ripple** toggle (plus **Badge shows: Nothing** for `ripple`) and offers it only on devices that detect something where they sit (see [Presence ripples](elements.md#presence-ripples)); in YAML it works on any entity. |
| `iconAnimation` | `auto` \| `none` \| `spin` \| `pulse` | `auto`       | Animate the icon while active. `auto`: fan spins; media player / vacuum pulse. A `climate` entity animates only while its `hvac_action` says it is working — an AC holding `cool` at temperature keeps its colour but stops moving. The editor spells this as the icon options of **Badge shows**, showing `auto` as whatever it resolves to. |
| `activeColor` | string                                 | theme color  | Badge color while on. Ignored while `stateColor` rules match. |
| `inactiveColor` | string                               | theme badge  | Badge color while **off** — closed, locked or docked, whichever this entity's domain says. Ignored while `stateColor` rules match, and while the entity is [offline](behavior.md#offline-devices). See [Colors for on and off](behavior.md#colors-for-on-and-off). |
| `rippleColor` | string                                 | `activeColor`| Ripple ring color, falling back to `activeColor` then the primary color. |
| `rippleSize`  | number                                 | `80`         | Max ripple diameter: screen px, or canvas units with `overlayScale: plan`. |
| `rippleDirection` | number                             | `0`          | Direction the ripple arc is centred on, in degrees clockwise from the top **of the plan**, not of the screen — a rotated card turns the arc with the drawing, so it keeps pointing at the wall it was aimed at. Only visible when `rippleWidth` is under `360`. Wraps to be between `0`–`360`. |
| `rippleWidth` | number                                 | `360`        | Angular width of the ripple arc in degrees. `360` rings all the way round; narrow it for a sensor on a wall that cannot see behind itself. Clamped to `0`–`360`. |
| `glow`        | boolean                                | `false`      | Cast a pool of light onto the plan (lights only). See [Cast light](lighting.md#cast-light). |
| `glowRadius`  | number                                 | `140`        | Radius of the cast pool at full brightness, in canvas units. A dimmer lamp casts a proportionally smaller pool, down to half this. |
| `glowColor`   | string                                 | `#ffd9a0`    | Pool color for a bulb that can't report one; color-capable lights use their own. |
| `stripLength` | number                                 | —            | Cast the light along a run this long, centred on the device, instead of from a point — an LED strip. Under `4` (or unset) is an ordinary point lamp. Only read with `glow`. See [LED strips](lighting.md#led-strips). |
| `stripAngle`  | number                                 | `0`          | Direction of the strip in degrees, measured on the plan: `0` runs to the right, `90` straight down. |
| `stripSide`   | `both` \| `left` \| `right`            | `both`       | Which side of the strip it lights, as seen walking from its first end to its second. `left`/`right` for a strip on a wall, so it lights one room and not both. |
| `glowWidth`   | number                                 | `360`        | Opening of the cast light in degrees. Under `360` it lights a cone — a spot, wall washer or picture light — instead of a pool all round. Not read on a strip. See [Spots](lighting.md#spots). |
| `glowDirection` | number                               | `0`          | Which way a spot's cone points, in degrees measured on the plan like `rippleDirection`: `0` straight up, `90` to the right. |
| `badgeContent` | `icon` \| `value` \| `picture` \| `none` | `icon`       | What the badge holds. `value` draws the reading inside it, falling back to the icon when there is no number; `picture` draws `picture`, else the entity's `entity_picture` (a person's profile picture), clipped to the badge shape and falling back to the icon when there is none or the entity is offline; `none` leaves the label alone. See [Profile pictures](elements.md#profile-pictures). |
| `picture`     | string                                 | —            | Image URL for a `picture` badge, used instead of the entity's `entity_picture` — e.g. `/local/people/guest.png`. |
| `badgeEntity` | `primary` \| number                    | automatic    | Which reading a `value` badge shows: the device's own entity, or an index into `readings`. Unset picks the first with a number; set, only that one is read (an index past the end shows the icon). `secondary` is accepted as the legacy spelling of `0`. |
| `badgeDecimals` | number \| `auto`                    | rounded      | Decimals in a `value` badge. Unset rounds as always: one decimal below 10, whole numbers above (`18°`). `0`–`3` prints exactly that many on any reading (`1` → `18.4°`, `18.0°`; a plug at 1240 W → `1.2kW`). `auto` follows the entity's display precision from Home Assistant, where HA exposes one, when the badge reads an entity's state (a sensor, or a reading picked with `badgeEntity`); attribute readings, such as a thermostat's own temperature, keep the default rounding. The unit stays compact. More digits mean smaller text. |
| `fill`        | boolean \| `{ min?, max? }`            | —            | Fill an icon badge from the bottom in proportion to the reading (issue #421). `true` reads 0–100; `min`/`max` set another range (defaults 0 and 100). Reads `attribute` when set, else the state, clamped to the range; no number draws the plain icon. Ignored on `value` and `none` badges. See [Devices](elements.md#devices). |
| `showIcon`    | boolean                                | `true`       | **Deprecated** — use `badgeContent`. Honoured only when it is unset (`false` = `none`). |
| `hideWhenInactive` | boolean                           | `false`      | Hide on the card while the entity is inactive. Always shown, dimmed, in the editor. |
| `showOnlyWhenZoomed` | boolean                         | `false`      | Keep the device off the full plan and show it only while its room is zoomed into. Its room is the area polygon it sits inside, or the one `planArea` names. Always shown in the editor. See [Devices that only appear up close](behavior.md#devices-that-only-appear-up-close). |
| `planArea`        | string                                 | the polygon it's in | The room this device belongs to — an area `id` or `name` — for `showOnlyWhenZoomed` to read instead of asking where the device is drawn. Takes precedence over the legacy device key `area`, which the editor migrates on save. |
| `showState`   | boolean                                | sensors only | Show the entity state in the label line. Governs this device's **own** state only — `readings` show regardless. |
| `showName`    | boolean                                | `false`      | Show the device's name in the label line (`Name · state` when combined). |
| `readings`    | `{ entity?, attribute?, showState? }[]` | —           | Everything this device reads beyond its own state — a sensor's humidity and pressure, a plug's power, link quality and battery. These print whatever the **device's** `showState` says, since that one is about the device's own entity. To hide one of *these*, set its **own** `showState: false`, which keeps it bound (the badge can still read it) without printing it. See [More readings per device](elements.md#more-readings-per-device). |
| `labelPosition` | `below` \| `above` \| `left` \| `right` \| `auto` | `below`      | Where the label sits relative to the badge. `auto` picks, per device, the side that covers the least wall, opening, other badge or label, room name and plan edge (ties go below, right, left, above), and keeps it until another side is clearly better; the 3D view keeps it below. With `badgeContent: none`, `above`, `left` and `right` keep the badge's space empty, so hiding the badge does not move the label; `below` centres the label on the device's point. |
| `labelSize`   | number                                 | `12`         | Label line font size (px).                             |
| `labelBreak`  | boolean                                | `false`      | Put the label's parts (name, state, readings) on their own lines, centred, instead of one line joined by ` · `. Breaks only between parts, never inside a name. Editor: Label → One line each. |
| `tap_action`  | ActionConfig                           | per domain   | Standard Lovelace action. By default `light`, `switch`, `fan` and `input_boolean` toggle and everything else — covers included — opens more-info. |
| `hold_action` / `double_tap_action` | ActionConfig         | —            | Optional extra gestures.                               |
| `locked`      | boolean                                | `false`      | Pinned in place in the editor: it still selects, edits and deletes, but never moves, and it yields the click to anything unlocked on top of it. The editor writes it; the rendered card ignores it. See [Locking elements in place](editor.md#locking-elements-in-place). |
| `hide*` / `hideBadge*` / `hideState*` | — | — | Twenty-four keys that hide the device, its badge or its label from a second entity's state. Documented in full under [Advanced Hiding Logic](behavior.md#advanced-hiding-logic); the editor groups them under **Visibility**. |

A light's `brightness` reading uses a rounded percentage in a value badge,
matching the label (`128` becomes `50%`). An explicitly selected brightness
reading falls back to the icon when absent or null. Automatic selection may
choose another numeric reading. A `brightness` attribute from another entity
domain stays raw.

### Follow a room

**YAML only.** Add `follow` to a device in `items`. On a plan with `floors:`,
put the device in the `items` list of the floor where it should appear.

`follow` moves a device to whichever room an entity names: a room-presence sensor
(Bermuda, ESPresense, a vacuum's "current room") whose state is a room's name. With a
person and `badgeContent: picture`, their photo floats in the room they are in and glides
to the next one as they move.

```yaml
items:
  - id: florian
    entity: person.florian
    x: 120
    'y': 80
    badgeContent: picture
    follow:
      entity: sensor.bermuda_florian_phone_area   # state: "Kitchen", "Guest Room", …
      at:                                          # optional: exact spot for a state
        Garage: { x: 210, 'y': 160 }
      spacing: 44                                  # gap when several share a room
    visibility:
      - { condition: state, entity: person.florian, state: home }
```

![Two people's photos following their room sensors: one moves from the living room to the kitchen and back, the other from the kitchen to the bedroom; two in the same room line up side by side.](img/follow-room.gif)

- The device sits at the label point of the [area](#area) whose `name` (or `id`) matches the
  state, ignoring case, or at the `at` position given for that state. Keep the device's
  `x` and [quoted `'y'`](#writing-coordinates-in-yaml) even though `follow` positions the badge.
- A state that names no room (`unknown`, `not_home`, a room this plan doesn't have) hides
  the device. Add a `visibility` condition to show it only while the person is home.
- Devices in the same room line up side by side around its point, in list order.
- It glides between rooms (1.2 s, off with reduced motion).
- Only the rooms of the floor on screen are searched: a state naming a room on another
  floor hides the device here. Add the device to each floor (with that floor's rooms or
  `at` positions) to show it wherever it is.
- Devices sharing a room use one gap, the `spacing` of the first of them.
- What still uses the device's own `x` / `y`: its [cast light](#cast-light) glow, sun
  dimming around it, and the room check of "only when zoomed". For a person's photo none of
  these apply; for a lamp that follows a room, keep them in mind.

#### Follow a live position

With `attribute` and `points`, `follow` tracks coordinates instead of a room: a robot
vacuum or mower whose integration reports where it is. The badge sits at that spot and
glides as it moves.

```yaml
items:
  - id: vacuum_live
    entity: vacuum.robo
    x: 400                              # required, as on every device; unused while it follows
    'y': 300
    follow:
      entity: camera.robo_map           # the entity that carries the position
      attribute: vacuum_position        # an {x, y} object, an [x, y] pair or "6607, 7730"
      points:                           # its coordinates → the plan's (canvas units)
        - { from: [0, 0],    to: [400, 300] } # 5 m right is 250 units right,
        - { from: [5000, 0], to: [650, 300] }
        - { from: [0, 5000], to: [400, 50] }  # 5 m "up" on the robot's map is up the plan
    visibility:
      - { condition: state, entity: vacuum.robo, state_not: docked }
```

![Two plans side by side: on the left a vacuum badge jumps from room centre to room centre as its room sensor changes; on the right the same vacuum glides along its real cleaning path from its reported position.](img/follow-position.gif)

- `points` pairs a position in the entity's coordinates (`from`) with the same spot on the
  plan (`to`). Two points cover scale, rotation and offset. Three (the first three are used,
  not on one line) also cover a mirrored axis or a different scale across and down: robot
  maps usually count `y` upwards while the plan counts it down, so most robots need three.
- To find them, note the reported position at three places you can find on the plan, such
  as the dock and two far corners, and the plan coordinates of those places.
- No position (the attribute is missing or holds no two numbers) hides the device, as an
  unknown room does. `at` and the room names are not used, and two devices never line up
  side by side: each sits at its own position.

### Cast light

<a name="led-strips"></a><a name="spots"></a>
`glow: true` makes a light cast its color onto the plan. See
[Cast light](lighting.md#cast-light), [LED strips](lighting.md#led-strips) and
[Spots](lighting.md#spots) in the lighting guide.

## Text

`{ id, x, y, text, entity?, attribute?, size?, color?, angle?, locked? }` — `size` px (default 16),
`color` CSS/hex, `angle` degrees.

Bind an **`entity`** and the label shows its current value (issue #225) — a power reading
in the corner of the plan, a temperature over a room:

```yaml
texts:
  # The reading on its own.
  - { id: pv, 'x': 300, 'y': 80, text: "", entity: sensor.pv_output, size: 28 }
  # Words in front of it: "Grid 0.4 kW".
  - { id: grid, 'x': 300, 'y': 130, text: Grid, entity: sensor.grid_power }
  # An attribute rather than the state: "Hall 21.5".
  - { id: hall, 'x': 300, 'y': 180, text: Hall, entity: climate.hall, attribute: current_temperature }
```

`text` becomes a **prefix** when an entity is bound, and the value stands alone when you
leave it empty. Values are formatted the way Home Assistant formats them anywhere else,
units and display precision included — so rounding a reading is that entity's own
**display precision** setting rather than anything to configure here. An entity that isn't
there reads `—`, the same as a device's label.

## Furniture

`{ id, type, x, y, w, h, height3d?, screenEntity?, angle?, hand?, color?, entity?, activeColor?, stateColor?, goToFloor?, tap_action?, hold_action?, double_tap_action?, showIcon?, locked?, visibility? }`

See [Media player artwork on 3D furniture](#media-player-artwork-on-3d-furniture) for `screenEntity`.

`type` names a **symbol** — one of the built-in symbols (`table`, `sofa`, `bed`,
`fridge`, `stairs`, …; the full set is [`furniture/`](../furniture), a file each), or one you
supply yourself. `color` defaults to gray so furniture reads differently from walls; `hand`
(`left` / `right`) mirrors the symbol, and picks which end an L-shaped `sectional`'s chaise
sits on. A curtain also takes `hand: center`, below. A `type` nothing answers to draws a
plain box, so a missing symbol is a visible placeholder rather than a hole in the plan.

`height3d` optionally sets the total detailed model height in canvas units (finite, greater
than zero, at most 10000). It defaults to `model3d.size.height`, scales the model
vertically independently of `w` and `h`, and applies before section clipping.
The editor offers this field only when 3D furniture is enabled and the selected
symbol has a valid detailed model. Existing height overrides are retained when
the field is hidden. It does not enable 3D models or affect 2D/block rendering. For a half-scale plan,
set it to half the authored model height as well as halving the footprint.
Detailed models use `elevation.from` as their bottom height in canvas units.
Their top is the bottom plus `height3d` (or the authored model height).
`elevation.to` is retained but ignored by detailed models.

**`entity`** with `stateColor` / `activeColor` recolors the piece. An `awning` or `curtain`
bound to a `cover` follows its position, and takes `invert: true` for a cover that reports 100%
when retracted. See [Furniture](elements.md#furniture).

**`elevation: { from }`** raises a detailed 3D model above the floor. See
[Per-piece mounting height](elements.md#per-piece-mounting-height).

**`goToFloor`** makes tapping the piece's icon change floor: `up` / `down` move one
floor, `top` / `bottom` choose the last / first floor, and `main` uses `defaultFloor`
(or the first floor if no valid default is set). Use `{ floor: upstairs }` to go
directly to a floor by id. Available on any furniture symbol; see
[Stairs that change floor](behavior.md#stairs-that-change-floor).

**`tap_action` / `hold_action` / `double_tap_action`** give a piece the same actions a room
has (same shape as a device's). `goToFloor` is to furniture what the zoom is to a room: what
a tap does when nothing else is set, so setting `tap_action` replaces it while hold and
double-tap stay free. An action with no `entity` of its own uses the piece's. See
[Actions on furniture](behavior.md#actions-on-furniture).

**`showIcon: false`** hides the round action icon on a piece with an action or a floor
destination. Tapping the drawing itself then runs it, instead of passing through to the
room. Default `true`.

**`visibility`** conditionally shows or hides furniture using Home Assistant dashboard
card visibility rules (state, numeric_state, screen, user, time, location, and logical groups). See
[Conditional furniture visibility](behavior.md#conditional-furniture-visibility).

### Drawing your own

See [Drawing your own](elements.md#drawing-your-own) in the elements guide, and the
[symbol format](../furniture/README.md).

## Tracker

A live (x, y) position estimate driven by one or two orthogonal distance sensors,
animated inside a rectangular tracked area:

```yaml
{ id, x, y, w, h, angle?, color?, dotSize?, locked?,
  xSensor?: { entity, min, max, invert?, presence?: { entity, invert? } },
  ySensor?: { entity, min, max, invert?, presence?: { entity, invert? } } }
```

- `x`, `y`, `w`, `h` — the rectangle in canvas units (top-left + size).
- `xSensor` / `ySensor` — each optional and independent. The card linearly maps
  `[min, max]` onto the rectangle's edges along that axis; `invert` flips the mapping.
- `presence` — a binary gate per axis; if either reports clear (or `unavailable` /
  `unknown`) the marker hides. `invert` flips on/off, never the unavailable case.
- Both sensors → a pulsating triangle with ripple rings. One → a faint pulsating line
  across the unknown axis. The rectangle is editor-only.

## Area

`{ id, points, name?, showName?, labelSize?, color?, opacity?, haArea?, filterEntities?, entity?, stateColor?, activeColor?, activeOpacity?, borderColor?, borderWidth?, highlight?, zoom?, zoomGesture?, tap_action?, hold_action?, double_tap_action?, locked? }`

- `points` — `{ x, y }` vertices in drawing order, implicitly closed last-to-first.
- `name` / `showName` — label centered on the polygon (`showName` defaults `true`).
  Mirrors the linked HA area's name when `haArea` is set.
- `labelSize` — that label's size, `8`–`40`, default `14`. Px under `overlayScale: fixed`,
  which is what a plan renders as unless it says otherwise; canvas units under `plan`,
  which is what a new plan is created with. Small rooms want a smaller number than the big
  ones beside them. Left unset on a `fixed` card the size stays in the stylesheet, so a
  card-mod rule on `.area-label` still wins; set it, or switch to `plan`, and it moves
  inline and takes over.
- `color` / `opacity` — the room's fill; theme primary and `0.25` by default, or a soft
  tint under [`roomTints: auto`](appearance.md#room-tints).
- `haArea` — id of a linked Home Assistant area, set by the editor when `name` matches one.
- `sideWalls` — rectangle-room edge overrides: keys `top`, `right`, `bottom`, `left`.
  Each value is either a plain state — `wall`, `divider` or `none` — for the whole
  edge, or an array of segments `{ start, end, state }` (`start`/`end` fractions
  `0`–`1` along the edge) so one edge can mix a wall section, a divider section and
  an open gap. In the editor: double-click an edge (or a segment) to cycle it
  through **wall → divider → none**; Ctrl/Cmd-click splits the clicked point into
  its own segment and selects it; Shift-click an open section of the actual shared
  edge joins two adjoining rectangle rooms. If either room is linked to a Home
  Assistant area, both must be linked to the same area; two unlinked rooms may
  also join. Shift-click an existing wall/divider splits it into a segment. A
  selected segment's midpoint handle drags the whole segment along the edge, its
  endpoint handles stretch just that end, and **Delete** removes it. A `divider`
  draws a dashed line instead of a full wall.
- `filterEntities` — with `haArea` set, scopes the entity picker for devices inside this
  polygon to that HA area's entities. Default `true`.
- `entity` — makes the room live, driving `stateColor` and `activeColor` the same way
  furniture does. Unbound areas stay static polygons.
- `stateColor` — threshold/state rules (same shape as a device's), beating `activeColor`
  and `color`. `activeColor` is the fill while `entity` is active and no rule matches.
- `activeOpacity` — fill opacity while a color resolves, so a room can lift out of the
  plan while live without being permanently darker. Falls back to `opacity`.
- `borderColor` / `borderWidth` — a static outline, off by default (`borderWidth` `3`).
- `highlight` — where a live color paints: `fill` (default), `border` or `both`. `border`
  suits a busy plan: the room outlines itself without tinting everything inside.

  The outline is drawn **on top of the walls it traces**, with doorways and windows cut
  out of it as they are of the wall, and clipped to its own room — a shared wall splits
  down the middle, an exterior wall colors on its inside face only. `borderWidth` is the
  width seen on the room's own side and defaults to `4` here; widen it and the band runs
  past the wall onto the floor.
- `zoomGesture` — `tap` (default), `hold`, `double_tap` or `none`. Repeat the gesture
  to zoom back out. See [Actions on rooms](behavior.md#actions-on-rooms).
- `zoom` — how close the room gets, `1`–`10`. Unset, the room is fitted to the card (capped
  at `4`), which is what tapping a room has always done. Set it when the fit is not the
  picture you want: a small room fits at a scale that fills the card with one cupboard, and
  a long thin one binds on its long axis and barely zooms at all. The room stays centred
  either way — this sets how close, not where. A value below `1` becomes `1`; zooming out
  past the whole plan is what the zoom-out button does. In the editor, turn
  **Fit the room to the card** off and the **Zoom level** slider appears.
- `tap_action` / `hold_action` / `double_tap_action` — standard Lovelace actions on the
  room itself. An action's `entity` falls back to the room's own. Any action on the
  selected zoom gesture replaces zoom, including `{ action: none }`. For example,
  `tap_action: { action: none }` disables the default tap zoom and still lets you
  choose `zoomGesture: double_tap`.

```yaml
areas:
  # A plain room, linked to an HA area.
  - id: living_room
    name: Living Room
    haArea: living_room
    color: "#26c6da"
    opacity: 0.15
    points: [{ 'x': 100, 'y': 100 }, { 'x': 900, 'y': 100 }, { 'x': 900, 'y': 500 }, { 'x': 100, 'y': 500 }]

  # Lights up green while occupied, lifting to a stronger fill.
  - id: kitchen
    name: Kitchen
    entity: binary_sensor.kitchen_occupancy
    activeColor: "#4caf50"
    opacity: 0.12
    activeOpacity: 0.35
    points: [{ 'x': 100, 'y': 500 }, { 'x': 500, 'y': 500 }, { 'x': 500, 'y': 900 }, { 'x': 100, 'y': 900 }]

  # Outline only: the hall's own walls turn green, its fill never changes.
  - id: hall
    name: Hall
    entity: binary_sensor.hall_occupancy
    activeColor: "#4caf50"
    highlight: border
    points: [{ 'x': 500, 'y': 100 }, { 'x': 900, 'y': 100 }, { 'x': 900, 'y': 500 }, { 'x': 500, 'y': 500 }]

  # Thresholded: the whole room reddens as air quality drops.
  - id: study
    name: Study
    entity: sensor.study_co2
    stateColor:
      - { above: 1200, color: "#e1243b" }
      - { above: 800, color: "#ff9300" }
      - { color: "#58d32f" }
    points: [{ 'x': 500, 'y': 500 }, { 'x': 900, 'y': 500 }, { 'x': 900, 'y': 900 }, { 'x': 500, 'y': 900 }]
```

## Example

```yaml
type: custom:easy-floorplan-card
title: Living Room
width: 1000
height: 600
grid: 20
background: "#fafafa"
walls:
  - { id: w1, x1: 100, y1: 100, x2: 900, y2: 100 }
  - { id: w2, x1: 900, y1: 100, x2: 900, y2: 500 }
  - { id: w3, x1: 900, y1: 500, x2: 100, y2: 500 }
  - { id: w4, x1: 100, y1: 500, x2: 100, y2: 100 }
openings:
  # Swings open when the contact opens.
  - { id: d1, type: door, 'x': 300, 'y': 500, length: 80, angle: 0,
      entity: binary_sensor.front_door, activeColor: "#ef5350" }
  - { id: win1, type: window, 'x': 600, 'y': 100, length: 140, angle: 0 }
  # An open doorway: the gap in the wall, and nothing drawn in it.
  - { id: arch1, type: passage, 'x': 100, 'y': 300, length: 90, angle: 90 }
  # A roof window over the middle of the room: no wall, two sides, and a
  # blind that is what darkens the room under it.
  - { id: sky1, type: skylight, 'x': 500, 'y': 300, length: 100, width: 60, angle: 0,
      entity: cover.velux, shutterEntity: cover.velux_blind }
items:
  - { id: i1, entity: light.living_room, 'x': 240, 'y': 200, kind: light, glow: true }
  - { id: i2, entity: binary_sensor.presence, 'x': 380, 'y': 380, kind: binary_sensor,
      display: iconRipple, rippleColor: "#26c6da", rippleSize: 120 }
  - { id: i3, entity: sensor.living_room_temperature,
      secondaryEntity: sensor.living_room_humidity,
      'x': 700, 'y': 380, kind: sensor, showState: true }
furniture:
  - { id: f1, type: sofa, 'x': 250, 'y': 420, w: 170, h: 72, angle: 0 }
texts:
  - { id: t1, 'x': 500, 'y': 60, text: Living Room, size: 22 }
areas:
  - id: a1
    name: Living Room
    haArea: living_room
    color: "#26c6da"
    opacity: 0.15
    points: [{ 'x': 100, 'y': 100 }, { 'x': 900, 'y': 100 }, { 'x': 900, 'y': 500 }, { 'x': 100, 'y': 500 }]
trackers:
  - id: pet
    'x': 120
    'y': 130
    w: 760
    h: 350
    color: "#26c6da"
    # `presence` hides the marker when the room is empty.
    xSensor:
      { entity: sensor.radar_x_distance, min: 0, max: 7.6,
        presence: { entity: binary_sensor.living_room_presence } }
    ySensor:
      { entity: sensor.radar_y_distance, min: 0, max: 3.5,
        presence: { entity: binary_sensor.living_room_presence } }
```

## More readings per device

<a name="bound-but-not-printed"></a><a name="readings-ignore-the-devices-show-state"></a><a name="one-list-not-two-mechanisms"></a><a name="per-piece-mounting-height"></a>
See [More readings per device](elements.md#more-readings-per-device) and
[Per-piece mounting height](elements.md#per-piece-mounting-height) in the elements guide, and
[Inspector tabs](editor.md#inspector-tabs) in the editor guide.
