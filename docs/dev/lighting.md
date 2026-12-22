# Lighting design notes

How the light layers work and why, for anyone changing the code. To use them, see the
[lighting guide](../lighting.md).

## Cast light

- Brightness maps to an opacity between 0.18 and 0.6, so a lamp dimmed to 10% is still
  visible.
- A pool is clipped to the lamp's visibility polygon. A lamp with no wall inside its radius
  keeps a plain circle.
- An opening passes light where the plan draws a gap. `biparting` panels go into the walls and
  can clear the whole opening, as can a hinged double. `biparting-bypass` and `converging`
  panels stay in the frame and clear at most half.
- Pools are drawn above room fills and below furniture and walls, and never take clicks.
  Furniture under a lit lamp picks up about half of the cast.

## Night dimming

One flat overlay would dim a lit room as much as a dark one and leave lamps less visible at
night than at noon. So `renderSunDimMask` cuts each lamp's pool out of the overlay, with the
same center, radius and falloff as `renderGlow`. Moonlight patches are cut out the same way.
The default minimum brightness is 0.45 so an unconfigured plan stays readable.

## Direct sunlight

The sun's rays are treated as parallel, so a wall's shadow is that wall moved along the light,
and a window's patch is its gap moved the same way.

- **Fading.** Each patch fades out over the distance the light travels before a wall stops it,
  using an ellipse along the beam. The beam's outline extends past the point where it has faded
  to nothing, so no straight edge shows. `sunReach` is the upper limit of that distance.
- **Length.** While the plan follows the real sun, the reach scales with
  `1 / tan(elevation)`. A pinned bearing keeps the plain reach.
- **Sources.** Each opening is traced back along the light. If a wall stands between it and the
  sky, it is not a source. An interior door therefore passes light on but never becomes a
  second sun (issues #177 and #178).
- **Sections.** On a plan, the bearing aims the light and the sun's height sets its reach. On a
  vertical section the height is the angle, so the reach is not shortened as well
  (issue #414).
- **Failure.** An unreadable `sun.sun` leaves direct sunlight and night dimming bright.
  A missing azimuth falls back to south-east, not to due north.

## Skylights

Parallel light projects a horizontal rectangle onto a horizontal floor unchanged, so the patch
is the skylight's own rectangle, moved. It keeps the skylight's `angle` all day.

- **Distance.** The patch moves by the ceiling height over the tangent of the sun's elevation.
  `skylightDrop` is a share of `sunReach` because the reach already carries that
  `1 / tan(elevation)`.
- **Edges.** A patch from a wall opening fades along its length. A skylight's patch needs a
  visible outline to read as a roof window, so it is drawn as an evenly lit rectangle plus a
  soft spill past its edge.
- **Shading.** Only walls downwind of the skylight can shade it. Upwind, the ray is still above
  the roof. Using the ordinary wall shadows removed the patch from any skylight with a
  partition a couple of meters upwind.
- **Sources.** No wall stands between a skylight and the sky, so the source test above is
  skipped.
- **Blinds.** The blind and the sash both close from the head edge, so what is left of a patch
  sits against the opposite edge.

## Moonlight

Home Assistant has no entity for the moon's position, so `moon.ts` works it out from the
instance's latitude, longitude and clock, to about half a degree. Nothing in Home Assistant
changes when the moon moves, so the card redraws every four minutes while moonlight is on
(about one degree of travel). An unreadable `sun.sun` shows no moon, because direct sunlight is
already drawn as day.

## Ambient daylight

### Modules

| File | Does |
| --- | --- |
| `ambient-daylight.ts` | Patch geometry, transmission and the Area fallback |
| `ambient-daylight-walls.ts` | Finds rooms from the walls and reuses the wall visibility sweep |
| `ambient-daylight-render.ts` | SVG paint and clipping |
| `ambient-daylight-integration.ts` | Connects them to the card's opening and shutter state |

### Which openings are sources

- Each opening is attached to its nearest solid wall first, so a parallel partition close by is
  not taken for the facade.
- An opening on the outside outline is a source. An internal doorway never is.
- A detached closed loop inside another outline, such as a cupboard, blocks light and is not a
  second building.
- Wall ends are joined with the same small tolerance as dead spaces. Walls can run on under a
  door or window, or stop at its jambs. An opening bridges a gap in the outline when both jambs
  meet a wall within that tolerance.
- Skylights do not close an outline. They are not sources either: the model needs a source on
  a wall with an inward direction.
- `openingGlassIsClear` decides whether an opening counts as clear glass, for every light layer.
  A blind or curtain that defaults to `slide` still reads as clear glass; fixing that needs a
  covering flag on the opening.

### Paint

Each patch has one user-space linear gradient and one bounded blur. The blur is applied before
the wall clip, so its soft edge still stops at a partition. Each exterior source has an outside
outline clip (an Area clip in the fallback). IDs are deterministic and carry a per-card prefix.
Geometry or opacity that is not finite is rejected.

The renderer owns the patch `fill` and `filter`. A card CSS rule that replaces either one paints
a flat slab; `src/card-styles.test.ts` guards against it.

The layer sits above Area fills and below dead spaces, lamp pools and direct sun. Overlapping
sources never add up to more than full brightness.

### Caching

Wall topology and source placement are cached until the walls or openings change. Visibility
polygons are kept until an opening's clear width changes. Brightness, sun elevation and cloud
updates rerun neither.

### Limits

- Visibility is sampled from the center of the opening, not across its width.
- Shutter travel scales the brightness. A fully closed shutter also closes the gap.
- Not modeled: light around corners, shade from other buildings, room orientation, skylights
  as sources, and calibration from a light sensor.

### Trying it

`docker/ambient-preview.html` shows three examples with simulated entities.
