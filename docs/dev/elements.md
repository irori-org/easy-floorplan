# Elements design notes

Why some element settings work the way they do, for anyone changing the code. To use them, see
the [elements guide](../elements.md).

## Openings

- **`awning` is a motion, not a hinge direction.** A top-hung sash has no hinge jamb for `flipH`
  to mirror and no second leaf for `sash` to count, so the editor offers neither and the card
  ignores both. `flipV` still picks the side it swings to, which also covers a bottom-hinged
  hopper. The editor offers `awning` and `fixed` on windows only, but the card draws either on a
  door if the YAML says so.
- **Device class.** Home Assistant has no class for a roof window, so a skylight's cover is
  usually `device_class: window`. Skylights are left out of the type inference, or binding one
  would turn it into a wall window. Passages are left out so binding one does not bring back a
  door.
- **Skylights stand in no wall.** They cut no wall band, open no gap for a lamp's pool and are
  never the way into a dead space.
- **Tilt.** An accelerometer reads the lean against gravity, so it measures the tilt and not the
  swing. That is why `entity` still decides how far the window is swung open.
- **Badges.** When an opening has its own badge and a shutter badge, they sit on opposite faces of
  the wall so they never overlap.
- **Wall thickness is capped at 10.** A doorway is cut with a mask sized from the default
  thickness, so a wider wall would not be fully cleared by its own door.

## Devices

- **Readings.** `badgeEntity` counts every row in `readings`, hidden ones included, so hiding a
  row cannot point the badge at a different entity.
- **Older keys.** `secondaryEntity` and `secondaryAttribute` are read as the first row. They used
  to follow `showState`; as a reading, that row now shows whatever `showState` says.
- **Automatic label position.** The choice is made again when the plan, the card size or a label's
  length changes. A label moves only if another side is clearly better, so it does not flicker.
- **Fill level.** With no number the plain icon is drawn, so an offline sensor never looks empty.

## Feedback

- A device with nothing to do is not a button: no press effect, hand cursor, tab stop or `button`
  role. It should not promise an action that never comes.
- An icon animates only while its entity is active, because a spinning icon says the thing is
  running. The ripple toggle is offered only for entities that detect something where they sit,
  for the same reason.

## Custom symbols

A symbol is data, not markup: a list of shapes with numeric attributes that the card turns into
SVG. Nothing a user pastes is parsed as markup.
