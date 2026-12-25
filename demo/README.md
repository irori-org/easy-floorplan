# The browser demo

Easy Floorplan in a real Home Assistant dashboard, with no Home Assistant behind
it. Home Assistant publishes a [web demo](https://demo.home-assistant.io) in which
their real frontend talks to made-up devices inside the page. This builds that
demo with Easy Floorplan and our own sample home in it. The result is a folder of
plain files.

```bash
npm install
npm run demo:build   # first run downloads about 1.5 GB; needs git
npm run demo         # http://localhost:5190
```

Every visitor has their own copy in their own tab. Edits last until the page is
reloaded, and nothing is sent anywhere.

| File | What it is |
| --- | --- |
| `home.yaml` | The sample home: rooms, devices, plan and dashboard. |
| `overlay/` | Loads the card, moves the sun, opens the door and makes up a history. |
| `frontend.patch` | The changes to Home Assistant's own demo files. |
| `build.mjs` | Fetches their frontend, applies the above and writes `demo/dist`. |

The demo is in English only: the other translations need a GitHub sign-in to
download.

## Publishing

Serve `demo/dist` from the root of a domain. It doesn't work from a subfolder,
such as a GitHub Pages project site. It has about 3,300 files.

Keep `NOTICE.txt` and `HOME-ASSISTANT-LICENSE.txt` with it: the frontend is under
the Apache License 2.0.

## Updating Home Assistant

Their demo is internal code and can change in any release, so the version is fixed
in `build.mjs`.

1. Set `TAG` and `COMMIT` to a newer
   [release](https://github.com/home-assistant/frontend/releases).
2. Run `npm run demo:build`. If `frontend.patch` no longer applies, make the same
   changes by hand in `demo/.frontend`, then run
   `git diff -- demo > ../frontend.patch` there.
3. Open the demo, edit the plan, and try Replay and 3D.
