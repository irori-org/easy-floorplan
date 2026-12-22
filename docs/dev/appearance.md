# Appearance design notes

Why the overlay, zoom and line-art settings work as they do, for anyone changing the code. To use
them, see the [appearance guide](../appearance.md).

## Overlay scale

The card draws two layers. Walls, doors, furniture and room fills are SVG and always scale with the
card. Badges, labels, room names and text are HTML on top, so they stay upright under `rotation`
and can take clicks.

- Under `plan`, every measure in that HTML follows the canvas. Badge borders and label shadows do
  not, because they would become too thin to see.
- **A missing `overlayScale` means `fixed`.** Version 1.5.0 changed that to `plan` and resized every
  plan that had never set it (issue #192), so it was changed back. New defaults go into new
  configs: the card picker writes `overlayScale: plan`, and the editor writes the key only when
  someone picks a mode.

## Zoom

- By default the overlay is scaled down against the zoom, so badges keep their size and move apart.
- `zoomedOverlayScale: auto` lets badges ride the zoom. No fixed number can do this, because each
  room is fitted with its own zoom factor. On the demo plan in a 420px card:

  | | Badge width | Gap between centers | Gap ÷ badge |
  | --- | --- | --- | --- |
  | Full plan | 36px | 27.4px | 0.76 |
  | Focused, `1` | 36px | 36.1px | 1.00 |
  | Focused, `auto` | 47.4px | 36.1px | 0.76 |
  | Focused, `2` | 72px | 36.1px | 0.50 |

- A room that only zooms is not a tab stop. `roomFocus` makes the plan one, so rooms can be reached
  from the keyboard.
- The card takes a one-finger drag only while zoomed in, so the dashboard still scrolls.

## Named colors

A reference is a plain CSS custom property, so it works in every color field without its own
syntax. A reference to a missing name would paint black, which is why deleting a color writes its
value into the fields that used it.

## Room tints

The tint is picked from the room's id and moves on only when a neighbor already has it. Rooms that
meet only at a corner count as apart. A room with eight or more tinted neighbors can repeat one.

## View controls and SVG export

- In 3D with view controls on, the canvas reserves a circle around the plan, so the scale does not
  change during a turn. A new click starts from the current angle.
- The export uses the live 3D paint order with opaque faces. White faces and masks stay in the file,
  so it suits printing and documents, not pen plotters or CAD.

To try both, see the [live preview](../../docker/README.md#live-appearance-preview).
