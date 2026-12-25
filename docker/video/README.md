# README overview video builder

Reproduces the 1080p overview video embedded at the top of the [README](../../README.md) from a
real Home Assistant instance running the card and visual editor. No frames, Home Assistant state
or rendered MP4 files are committed to Git.

## What is here

- `configuration.yaml` — minimal Home Assistant config using the built-in `demo` integration plus
  a front-door contact and living-room temperature template sensor.
- `docker-compose.yml` — loopback-only studio container (`127.0.0.1:18126`) mounting `card/`,
  `assets/icon.svg` and the card bundle.
- `card/plan.js` — the "Maple Street" two-floor demo plan.
- `card/story.js` — custom card (`easy-floorplan-video-card`) that drives the card, editor,
  entity picker, sunlight ramp and 3D view in real time.
- `capture.mjs` — Playwright driver that captures probe screenshots or a 30 fps CDP screencast.
- `edit.py` — resamples the screencast onto the story clock and encodes an H.264 MP4 with `ffmpeg`.

## One-time studio setup

1. Build the card (`npm run build`) or download a published release asset to record what HACS
   users install:

   ```bash
   gh release download v3.5.0 --repo irori-org/easy-floorplan --pattern easy-floorplan-card.js --dir docker/video/output
   ```

2. Seed the local config directory and start the container:

   ```bash
   mkdir -p docker/video/ha
   cp docker/video/configuration.yaml docker/video/ha/configuration.yaml
   docker compose -f docker/video/docker-compose.yml up -d
   ```

   To record the downloaded release asset instead of your own build, put
   `CARD_JS=./output/easy-floorplan-card.js` in front of the `docker compose` command.

3. Open `http://127.0.0.1:18126`, finish onboarding, and create a long-lived access token on your
   profile page.
4. Add two JavaScript module resources under **Settings → Dashboards → ⋮ → Resources**:
   - `/local/easy-floorplan-card.js`
   - `/local/video/story.js`
5. Under **Settings → Dashboards**, add a new dashboard from scratch with the URL `video-studio`.
   Set its first view to **Panel (1 card)** and add this card:

   ```yaml
   type: custom:easy-floorplan-video-card
   ```

## Recording and encoding

Check each scene first:

```bash
HA_TOKEN="<token>" node docker/video/capture.mjs probe docker/video/frames/probe
```

Record a full take and encode the MP4 (`ffmpeg` required):

```bash
HA_TOKEN="<token>" node docker/video/capture.mjs cast docker/video/frames/take
python3 docker/video/edit.py docker/video/frames/take docker/video/output/easy-floorplan-overview.mp4
```

You can pass `HA_AUTH_FILE=/path/to/auth.json` (`{ "access_token": "...", "refresh_token": "..." }`)
instead of `HA_TOKEN` to reuse and refresh an OAuth token automatically.

## Publishing

Attach the rendered MP4 inside the pull request description on GitHub and save the description so
GitHub publishes the `user-attachments/assets/` URL, then update the video link in
[README.md](../../README.md).
