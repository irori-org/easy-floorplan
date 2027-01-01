# Editing a floorplan

Back to the [README](../README.md). Start with [your first plan](../README.md#create-your-first-plan),
then the [editor tasks](editor-tasks.md) for the five things you do most often. The
[element guide](elements.md) covers individual controls.

The visual editor lets you draw walls, place openings, move elements, nudge them with
the arrow keys, multi-select, copy/paste, undo/redo and zoom. Each floor holds its own
elements. You can also use a [background image](configuration.md#floor) as a tracing guide.

## Workspace

The editor keeps the drawing tools, plan and settings together. Select an object
to edit its dimensions and other common properties. The **Selection** inspector
shows labeled tabs for the remaining settings: Sensors or Readings, Style,
Actions and Visibility, as applicable to that object. **Project** opens the plan's
six settings destinations: Plan, Style, View, Lighting, Devices and Symbols. The cog
beside the plan name opens Project whether or not anything is selected.

![Desktop tools, fitted plan and selected stair properties](img/editor-workspace-preview.jpg)

The [project settings view](img/editor-workspace-project.jpg) shows all six
destinations together. Tabs stay visible while fields scroll; Left/Right, Home and
End move keyboard focus between tabs. **Choose a sensor** on an unbound opening's
Actions page opens Sensors and moves focus to that tab.

### Layers panel

The **Layers** panel organizes the active floor's elements into thematic groups and categories, making complex floor plans easier to navigate and manage. You can independently show or hide layers, or control visibility across an entire group, and lock elements to prevent accidental selection on the canvas. Visibility behavior can be configured per group, allowing hidden elements to remain partially visible or be completely excluded from rendering. Layer states are maintained independently for each floor, while visibility options are shared across the project.

<img src="img/dark/editor-layers/editor-workspace-layers.png#gh-dark-mode-only" alt="Editor Workspace Layers" height="400"><img src="img/light/editor-layers/editor-workspace-layers.png#gh-light-mode-only" alt="Editor Workspace Layers" height="400">&nbsp;<img src="img/dark/editor-layers/editor-workspace-layers-options.png#gh-dark-mode-only" alt="Editor Workspace Layers Options" height="400"><img src="img/light/editor-layers/editor-workspace-layers-options.png#gh-light-mode-only" alt="Editor Workspace Layers Options" height="400">

See the [Layers panel guide](editor-layers.md) for details on layer organization, controls, visibility options and configuration.

### Inspector tabs

Every element opens on **Properties**. The other settings are in tabs, and a group with nothing
to offer is left out:

| Element | Tabs and groups |
| --- | --- |
| Device | **Properties** · **Readings** (Sensor readings) · **Style** (Label, Badge, State colors, Effects) · **Actions** (Tap, hold & double-tap) · **Visibility** |
| Door / window / skylight / passage | **Properties** · **Sensors** (Sensor readings, Shutter) · **Style** (Badge, State colors, Sunlight) · **Actions** (Tap, hold & double-tap) |
| Furniture | **Properties** · **Sensors** (Sensor readings, State colors) · **Actions** (Tap, hold & double-tap) · **Visibility** |
| Room | **Properties** · **Sensors** (Sensor readings, State colors, Home Assistant area) · **Actions** (Tap, hold & double-tap) |
| Tracker | **Properties** · **Sensors** · **Marker** |
| Project | **Plan** (Canvas, Storey, Background, Trace template, Import scan, Floor switcher) · **Style** (Plan style, Named colors) · **View** (View, Rotation, Size, Rooms) · **Lighting** (Sunlight, Night dimming) · **Devices** · **Symbols** |

Walls and text have one plain list of settings.

### Drawing and zoom

At wide desktop sizes the drawing tools sit in a rail beside the plan.
On narrower screens, use the **Drawing tool** picker in the toolbar. **+ Add**
opens devices, text, callout panels and the furniture library. Undo, redo, Expand
and Apply stay available in the toolbar.

**Fit** fits the full plan within the available canvas width and height. Its
highlight shows that automatic fitting is enabled: changing the editor size or
the plan dimensions fits it again. Zooming or scrolling the plan turns that off
so resizing the workspace keeps your chosen view. Press **Fit** to enable it
again. Extremely tall plans can still need scrolling at the minimum scale.

The zoom percentage is relative to the **canvas width**. At **100% width** the
plan fills that width and a tall plan may extend below the view; clicking the
percentage returns to this scale. Use +/−, Ctrl/Cmd + wheel or a two-finger pinch
to change it. The card's dashboard scale is a separate
[display setting](appearance.md#overlay-scale).

**Snap** applies to placement, dragging and wall drawing. Grid follows the
project's grid step; Off allows free positioning; Custom uses a percentage of
the grid. The visible hint states the resulting distance in canvas units, so
the custom percentage can be understood on a touch screen without a tooltip.

### Phone and tablet

On a phone, **Edit properties** opens the inspector below a live plan preview.
The preview keeps the drawing scale and pans to the selected object. **Hide
plan** gives fields the whole workspace; **Show plan** restores it. **Done**
returns to drawing. The expanded editor follows the available visual viewport
and temporarily hides the preview when the on-screen keyboard opens.

| Drawing | Properties with live preview |
| --- | --- |
| ![Phone drawing workspace](img/editor-workspace-mobile.jpg) | ![Phone properties and selected stairs](img/editor-workspace-mobile-inspector.jpg) |

Both phone screenshots are 360×780. At tablet widths the inspector sits beside
the plan, with a compact toolbar:

![Tablet workspace at 960×780](img/editor-workspace-tablet.jpg)

The [short landscape layout](img/editor-workspace-landscape.jpg) also keeps the
plan and inspector side by side, shown at 740×360 with Expand enabled.

### Home Assistant forms

Home Assistant supplies the entity, action and other native selectors. The
standalone preview uses simpler input fallbacks; it cannot apply changes to a
dashboard.

![Native Home Assistant editor and selectors](img/editor-workspace-ha.jpg)

The [native phone inspector](img/editor-workspace-ha-mobile.jpg) shows **Hide
plan** giving those forms more room. These screenshots were captured on
2026-10-03 using Home Assistant 2026.9.2; the zoom and Snap labels have since
been clarified. See the [development guide](../docker/README.md#standalone-editor-preview)
to run the preview and the [native acceptance record](../docker/README.md#native-acceptance-checked-on-2026-10-03)
for what was checked. Physical iOS/Android keyboard and gesture acceptance
remains outstanding.

## Applying changes

**Apply** saves the plan to the dashboard without closing the editor, so you can judge
a change on the real card in a second tab or by collapsing the editor, then keep editing.
It needs Home Assistant 2025.3 or newer; on older versions the button explains this and
**Save** still works. Use **Save** when you are ready to close the card editor. On a card
you are still adding, Apply stays disabled until you have saved the card once.

When you start a new Easy Floorplan card, the visual editor keeps a draft on this
device. If you close it by mistake, add Easy Floorplan again in the same dashboard
view, using the same Home Assistant account and browser or app. Choose **Restore
draft** to continue or **Discard draft** to start over. Restoring doesn't change
the dashboard. Use **Save** to add the card and clear the draft.

There is one draft per account and view in browser storage. It includes the plan
and its settings, doesn't sync between devices, and is ignored and removed on
reopening after seven days without edits. Clearing site data also removes it.
Drafts don't cover existing cards, cards inside stacks, or the Area card.

## Plan check

The editor checks the active floor's walls as you work and flags two mistakes that
the plan itself hides, usually left by YAML written by hand or by a tool:

- **A wall end that stops just short of another wall.** If the gap is within the two
  walls' drawn thickness (at least 8 units), the strokes overlap and the walls look
  joined, but nothing connects them, so dead spaces and room light see a slot.
  **Join** moves the end onto the other wall.
- **A wall drawn on top of another.** **Remove duplicate** deletes a wall that lies
  wholly on another one; **Trim overlap** shortens a wall that overlaps another part
  of the way, so the two just meet.

Each finding gets an orange ring on the canvas and a notice above the context bar;
with several, the arrows step through them. A fix is one edit, so **Undo** reverts
it. Corners, T-junctions and gaps wider than the tolerance, such as doorways, are
never flagged, and a plan with nothing to flag shows no notice. The check only reads
`walls:` (not walls generated from rooms), changes nothing by itself, and does not
affect the card.

## Locking elements in place

Select anything and press the padlock in the **Selection** inspector's header. It applies to every kind
of element — walls, doors and windows, devices, text, furniture, trackers and rooms — and
to a whole multi-selection at once.

A locked element:

- **still selects, still edits, still deletes.** Everything works except *moving* it.
- **never moves.** Not by dragging, not by its endpoint or vertex handles (which stop
  being drawn, so nothing on it pretends to be draggable), and not by arrow keys — alone
  or as part of a group. Drag a group by an unlocked member and the locked ones stay put
  while the rest travel.
- **yields the click.** Anything unlocked under the pointer is picked first, whatever kind
  it is. Lock the wall and a window drawn on it selects on the first click instead of
  after cycling past the wall.

Pasted copies are never locked. Locking only affects the editor; the card ignores it.

## Tracing over an existing plan

Open **Project → Plan → Trace template** and choose **Load PDF or image…**.
A PDF (with a page picker), PNG, JPG or SVG is laid under the canvas. Each floor
has its own template. It is editor-only: the template is not saved to YAML and
is not displayed by the dashboard card.

Use **Set by 2 points** to click the ends of a known length and enter its size in
canvas units (an ordinary door is 60, a wall is 8, a grid square is 20).
Then draw walls over the template. **Move**, position, rotation, width and opacity
adjust the placement. **Replace** loads another drawing; **Remove** drops it.
Escape or selecting a drawing tool ends moving or calibration.

**Floor under** displays another floor as a faint reference so you can align
storeys. Reference corners also participate in snapping when editing existing
wall ends and area vertices.

Your file stays in the browser. The PDF reader is downloaded from jsDelivr the first time you use
it, so this needs internet access. If a PDF does not load, export the plan as a PNG or JPG and load
that instead.

### Remembered wall thickness

The Wall tool's **Thickness** stays in effect for every new wall until you change
it again. Setting thickness on a selected wall also updates this preference.
It is remembered in this browser across plans and dashboards. Clearing the input
keeps the previous thickness. Existing walls are not all changed together.

## Importing a room scan

Open **Project → Plan → Import scan** and choose **Import RoomPlan JSON…** to
load an Apple RoomPlan JSON file (`CapturedRoom` or `CapturedStructure`)
directly onto the active floor.

Everything runs in the browser with no external service. Walls, doors, windows
and wall openings (imported as passages) are squared to the grid, scaled to fit
the canvas (up to 66 units per metre, so a 0.9 m door lands near the editor's
default 60 units) and centred. Small corner gaps from LiDAR noise are welded,
and openings snap onto their host wall. Curved walls are imported as straight
segments.

- **Multi-storey scans** show a **Story** selector so you can import each floor
  separately onto its own floor in the editor.
- **Replace walls** replaces the active floor's existing walls and openings
  while keeping devices, furniture and rooms in place. Left unchecked, the
  import appends to the floor.
- **Undo** reverts the entire import in one step. Nothing from the scan file is
  saved to YAML beyond the resulting walls and openings.

For contributors, see the [editor design notes](dev/editor.md).
