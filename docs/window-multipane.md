# Window – Multipane

Windows accept `panes`, ordered **bottom to top**, with 1–8 full-width panes.
Each pane has a positive relative `height` (default 1), `motion` (`fixed`,
`swing`, `awning`, `slide-up`, `slide-down`), optional `entity`, and `invert`.
Moving panes inherit the window's entity and `invert` when their own entity is unset.
Panes with their own entity use their own `invert` (default false). Fixed panes
never move. Use a binary contact or a cover's `current_position` (0–100).

Set `sill: 0` for floor-level glass. Optional `openingHeight` is the glass
height in the same plan units as `wallHeight`, capped at the wall top.
For a centimetre-scale plan, 200 means two metres.

```yaml
# Three stacked panes, only the middle one opens.
type: window
sill: 0
openingHeight: 200
entity: binary_sensor.living_window
panes:
  - motion: fixed
  - motion: awning
  - motion: fixed
```

```yaml
# American single-hung window; add slide-down to the top for double-hung.
panes:
  - motion: slide-up
    entity: cover.lower_sash
  - motion: fixed
```

| Three panes, middle pane hinged at the top | Single-hung, lower sash slides up |
| --- | --- |
| ![The middle pane tilts out between two fixed panes. The window beside it is closed.](img/window-multipane-three-pane.png) | ![The lower sash slides up over the fixed upper pane. The window beside it is closed.](img/window-multipane-single-hung.png) |

The 3D view draws each pane separately. The plan view shows the most-open
moving sash; an arrow marks an open vertically sliding sash and its travel
direction. Vertical movement is visible in 3D. Pane count and individual settings
are available under **Properties** in the editor. Tap actions remain on the window;
separate pane controls can be added as device badges.

## Frame color

Set `frameColor` on a window or door to color its 3D frame and glazing bars, for example `frameColor: "#805020"`. The editor exposes **Frame and glazing bars** under **Style → State colors**. Clearing it restores the light default. Glass and solid infill keep their own state colors.

## Door infill

Doors use `panels`, ordered bottom to top. Each panel has a positive relative
`height` (default 1) and `material: glass` or `solid` (default solid). Set the
count, proportions and materials under **Properties** in the editor. All panels move
together with the door leaf; double doors repeat the layout on each leaf.

```yaml
type: door
panels:
  - { height: 1, material: solid }
  - { height: 1, material: glass }
  - { height: 1, material: glass }
```

| Doors closed | Doors open |
| --- | --- |
| ![A fully glazed door on the left and the example with a solid bottom panel on the right.](img/door-panels-closed.png) | ![All three panels swing together on each door, including the solid bottom panel.](img/door-panels-open.png) |

Use two equal panels for a solid lower half and glazed upper half. Omit
`panels` to keep the existing whole-leaf appearance. No migration is required.
