<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/irori-org/easy-floorplan/main/assets/easy-floorplan-banner-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/irori-org/easy-floorplan/main/assets/easy-floorplan-banner.svg">
    <img src="https://raw.githubusercontent.com/irori-org/easy-floorplan/main/assets/easy-floorplan-banner.svg" alt="Easy Floorplan: interactive floorplan card for Home Assistant with a visual editor" width="640">
  </picture>
</h1>

[![marketplace][marketplace-badge]](#installation)
[![release][release-badge]][release-url]
[![license][license-badge]](LICENSE)

A Home Assistant Lovelace card for building an interactive floorplan with a visual
drag-and-drop editor. Draw walls, place furniture and connect your devices to see
and control your home in 2D or 3D.

<a href="https://www.buymeacoffee.com/nicosandller" target="_blank">
  <img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" style="height: 60px !important; width: 217px !important;" >
</a>

[Installation](#installation) · [Your first plan](#create-your-first-plan) · [Documentation](#documentation)

<a name="what-you-can-end-up-with"></a>

https://github.com/user-attachments/assets/5c22b07d-0de4-4176-8827-66da7dc2eaba

## Features

- **Visual editor** — draw walls, doors, windows and furniture, [trace an existing plan](docs/editor.md#tracing-over-an-existing-plan) or [import a room scan](docs/editor.md#importing-a-room-scan).
- **Live devices** — control lights and switches, and watch doors, windows and covers move, with [badges](docs/elements.md#devices) for readings, [visibility conditions](docs/behavior.md#conditional-device-visibility) and a TV that [shows what is playing](docs/configuration.md#screens).
- **Lighting** — light from your lamps, day/night dimming, [sunlight](docs/lighting.md), moonlight and [ambient daylight](docs/ambient-daylight.md), and [rendered light layers and overlays](docs/lighting.md#rendered-light-layers) for plans rendered from a 3D model.
- **Rooms and presence** — zoom into [rooms](docs/elements.md#areas), show presence, [track positions](docs/elements.md#live-position-trackers) and let a person or device [follow the room](docs/configuration.md#follow-a-room) a presence sensor reports.
- **Multiple floors** — switch floors, [take the stairs](docs/behavior.md#stairs-that-change-floor) or open one from a [`?floor=` link](docs/configuration.md#floor), with [summary badges](docs/floors-and-3d.md#floor-summaries) per floor.
- **2D and 3D** — the same plan flat or [raised](docs/floors-and-3d.md#3d-view), with [multipane windows and doors](docs/window-multipane.md), [roofs](docs/floors-and-3d.md#roofs) and a [whole-house view](docs/floors-and-3d.md#the-whole-house-in-3d).
- **Appearance** — [skins](docs/appearance.md#skins), named colors, [wall colors and textures](docs/configuration.md#wall), [zoom and pan](docs/appearance.md#zoom-buttons-and-dragging), and a plan that scales to your screen.

The [guides](#documentation) cover every feature and option.

## Installation

### Marketplace (recommended)

For Home Assistant 2026.11 or newer. Open the card in your Marketplace:

[![Open Easy Floorplan in the Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=irori-org&repository=easy-floorplan&category=plugin)

Or find it yourself:

1. In Home Assistant, open **Settings → Marketplace**. The first time, read and accept
   the warning.
2. Search for **Easy Floorplan**, open it and select **Install**.
3. If Home Assistant asks for a restart, restart it.
4. Hard-refresh your browser (Cmd/Ctrl-Shift-R).

The Marketplace adds the dashboard resource automatically, unless you manage resources in
YAML: then add the one shown in the install dialog yourself. If you installed the card with
HACS, it moved to the Marketplace when you updated Home Assistant.

### HACS (before Home Assistant 2026.11)

1. In Home Assistant, open **HACS**.
2. Search for **Easy Floorplan**, open it and select **Download**.
3. Hard-refresh your browser.

### Manual

1. Download `easy-floorplan-card.js` from the [latest release][release-url].
2. Copy it to `<config>/www/easy-floorplan-card.js`. If you had to create the `www`
   folder, restart Home Assistant.
3. Add a dashboard resource under **Settings → Dashboards → ⋮ → Resources → Add**:
   - URL: `/local/easy-floorplan-card.js`
   - Type: **JavaScript module**
4. Hard-refresh your browser.

### With an AI agent

If you use an AI agent that can reach your Home Assistant, paste this:

```text
Install the Easy Floorplan card in my Home Assistant:
https://github.com/irori-org/easy-floorplan

- Read the Installation section of its README first.
- If you can't reach my Home Assistant, walk me through it one click at a time.
  Don't ask me to paste passwords or access tokens into this chat.
- Check whether it is already installed. If it is, tell me the version and stop.
- On Home Assistant 2026.11 or newer, install the latest release from the built-in
  Marketplace (Settings > Marketplace), which replaced HACS. If it has a warning to
  accept first, stop and let me read and accept it, then carry on.
- On older versions, use HACS if I have it: search for Easy Floorplan, and only if
  it is missing add the repository above as a custom repository, category Dashboard.
  If I don't have HACS, follow the Manual steps. Don't install HACS for me.
- Make sure there is exactly one dashboard resource for the card, of type
  JavaScript module. Don't edit files in .storage.
- Check that the card's URL loads. If it returns 404 because the www folder is new,
  Home Assistant needs a restart.
- Ask me before restarting Home Assistant or changing an existing dashboard.
- When you're done, tell me what you changed, then remind me to hard-refresh my
  browser and add the card from Add card > By card > Easy Floorplan.
```

## Create your first plan

1. Edit your Home Assistant dashboard, select **Add card**, open the **By card** tab and
   choose **Easy Floorplan**. Its tile shows a sample room; your new card starts empty.
2. In the visual editor, choose **Wall** and drag to draw each wall.
3. Choose **Door** or **Window** and place it on a wall.
4. Choose **+ Add → Device**, move it into place, then select its Home Assistant
   entity in the **Selection** inspector.
5. **Save** the card and leave dashboard edit mode to try the controls.

The visual editor writes the configuration for you. To start through a **Manual**
card instead, paste this YAML and switch to the visual editor:

```yaml
type: custom:easy-floorplan-card
overlayScale: plan
```

Use the [element guide](docs/elements.md) for device settings, rooms, trackers and
animations. The [editor guide](docs/editor.md) explains saving without closing the
editor and locking finished elements in place.

## Documentation

<!-- Preserve section links from older README versions. Each anchor lands beside
     the guide containing the moved material. Link directly to docs/ in new text. -->
<a name="feature-guides"></a>

| Guide | What it covers |
| --- | --- |
| [Shared floorplans](docs/shared-floorplan.md) | Display one source drawing across dashboards, with room selection, automatic framing and local devices. |
| [Editor tasks](docs/editor-tasks.md) | Five walkthroughs: draw walls, place a door or window, bind a sensor, make a light glow, add a floor. |
| <a name="locking-elements-in-place"></a>[Editor](docs/editor.md) | The workspace, zoom and phone layouts with screenshots, applying changes, plan check, locking and tracing. |
| <a name="elements"></a><a name="devices"></a><a name="animations"></a><a name="press-feedback"></a><a name="doors-windows-skylights--passages"></a><a name="areas"></a><a name="live-position-trackers"></a><a name="presence-ripples"></a><a name="fans"></a>[Elements and controls](docs/elements.md) | Devices, openings, rooms, trackers and animations, with examples. |
| <a name="configuration-reference"></a><a name="more-readings-per-device"></a>[Configuration](docs/configuration.md) | YAML keys, defaults, coordinates and a complete example. |
| <a name="follow-the-sun"></a><a name="sunlight"></a>[Lighting](docs/lighting.md) | Device light, sun, moon, skylights, ambient daylight and clouds. |
| <a name="skins"></a><a name="overlay-scale"></a><a name="compact-header"></a><a name="rotation-that-follows-the-screen"></a><a name="styling-hooks-card-mod"></a>[Appearance](docs/appearance.md) | Skins, colors, line art, SVG export, 3D view, room navigation, scaling and styling. |
| <a name="dead-spaces"></a><a name="doors-on-locks"></a><a name="actions-on-rooms"></a><a name="stairs-that-change-floor"></a><a name="offline-devices"></a><a name="advanced-hiding-logic"></a>[Behaviour](docs/behavior.md) | Actions, visibility, floor navigation and unavailable entities. **Actions → Show code editor** sets YAML-only actions, such as popup-card's `fire-dom-event`, on one element without the whole-card YAML. |
| [Floors and 3D](docs/floors-and-3d.md) | Floor switcher and summaries, 3D view, roofs and the whole house in 3D. |
| [Callout info-panels](docs/callout-panels.md) | Spatial telemetry HUD cards with leader lines anchored to elements in 2D/3D. |
| [Furniture symbols](furniture/README.md) | Creating and contributing your own symbols. |
| [Video walkthrough](https://youtu.be/M-b7xK-4Bpw) | A community setup guide in Italian. |

See the [release notes][release-url] for published changes.

## Development

Build commands and test guidance are in [Contributing](CONTRIBUTING.md).
The [local Home Assistant guide](docker/README.md) explains the Docker demo,
its sample plan and the development workflow.

## Support

Use [Issues](https://github.com/irori-org/easy-floorplan/issues) to report bugs
or request features, and [Discussions](https://github.com/irori-org/easy-floorplan/discussions)
to ask questions and share your setup.

## License

[MIT + No Capture (MITNC-1.1)](LICENSE): free to use, modify, share and sell, including
commercially, for everyone except the excluded parties in section 2. Those are AI companies
that restrict research with their public models, or limit their top models to selected
partners, as defined there. You can still use any AI tool on it for your own purposes. This
is a source-available license, not an OSI-approved open source one.

Releases up to v3.5.0, and contributions made before the change, remain available under
[MIT](LICENSE-MIT).

[marketplace-badge]: https://img.shields.io/badge/Home%20Assistant-Marketplace-41BDF5.svg
[release-badge]: https://img.shields.io/github/v/release/irori-org/easy-floorplan
[release-url]: https://github.com/irori-org/easy-floorplan/releases
[license-badge]: https://img.shields.io/badge/license-MITNC--1.1-lightgrey.svg
