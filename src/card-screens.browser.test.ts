/**
 * Screens (Floor.screens) in the real card: the media player's picture is
 * drawn onto the TV's parallelogram while the player is on, and follows the
 * picture as it changes. Mapping maths in screens.test.ts.
 */
import { afterEach, describe, expect, it } from "vitest";
import "./floorplan-card";
import type { FloorplanCard } from "./floorplan-card";
import type { FloorplanCardConfig } from "./types";

let seq = 0;
const config = (): FloorplanCardConfig => ({
  type: "custom:easy-floorplan-card", width: 400, height: 300,
  floors: [{
    id: `g-${seq++}`, name: "G", walls: [], openings: [], items: [], texts: [], furniture: [], trackers: [], areas: [],
    screens: [{ entity: "media_player.tv", corners: { tl: { x: 100, y: 50 }, tr: { x: 200, y: 70 }, bl: { x: 100, y: 110 } } }],
  }],
}) as unknown as FloorplanCardConfig;
const hass = (state: string, pic: string) => ({
  states: { "media_player.tv": { entity_id: "media_player.tv", state, attributes: { entity_picture: pic } } },
  entities: {}, callService: () => undefined, formatEntityState: (s: { state: string }) => s.state, hassUrl: (p: string) => p,
}) as unknown as FloorplanCard["hass"];

afterEach(() => { document.body.innerHTML = ""; });

const dataUrl = (color: string) => {
  const cv = document.createElement("canvas"); cv.width = 16; cv.height = 9;
  const cx = cv.getContext("2d")!; cx.fillStyle = color; cx.fillRect(0, 0, 16, 9);
  return cv.toDataURL("image/png");
};
const until = async (fn: () => boolean, card: FloorplanCard) => {
  for (let i = 0; i < 50 && !fn(); i++) { await new Promise((r) => setTimeout(r, 20)); await card.updateComplete; }
};

const tvConfig = (rotation: number) => {
  const c = config();
  c.view = "3d";
  c.rotation = rotation;
  c.furniture3d = true;
  c.wallHeight = 200;
  c.symbols = { demoTV: {
    id: "demoTV", name: "Test display", category: "living", size: { w: 100, h: 6 },
    parts: [{ rect: [0, 0, 100, 100] }],
    model3d: { version: 1, units: "cm", size: { width: 100, depth: 6, height: 56 },
      parts: [{ box: [100, 6, 56], position: [0, 0, 0] }] },
  } };
  const f = c.floors![0];
  delete f.screens;
  f.furniture = [{ id: "tv", type: "demoTV", x: 200, y: 150, w: 100, h: 6, angle: 90,
    elevation: { from: 130 }, screenEntity: "media_player.tv" }];
  return c;
};

describe("screens", () => {
  it("draws a picture with content on the TV, skips a black one (blocked capture), hides it when off", async () => {
    const live = dataUrl("#3366cc");
    const black = dataUrl("#000000");
    const card = document.createElement("easy-floorplan-card") as FloorplanCard;
    card.setConfig(config());
    card.hass = hass("playing", live);
    document.body.append(card);
    await card.updateComplete;
    const img = () => card.shadowRoot!.querySelector<SVGImageElement>(".fp-screen");
    await until(() => !!img(), card);
    expect(img()!.getAttribute("href")).toBe(live);
    expect(img()!.getAttribute("transform")).toBe("matrix(100 20 0 60 100 50)");
    card.hass = hass("playing", black);
    await card.updateComplete;
    await new Promise((r) => setTimeout(r, 200));
    await card.updateComplete;
    expect(img()).toBeNull();
    card.hass = hass("playing", live);
    await until(() => !!img(), card);
    expect(img()).not.toBeNull();
    card.hass = hass("off", live);
    await card.updateComplete;
    expect(img()).toBeNull();
  });

  it("settles with more screens in view than the cache holds (each picture measured once)", async () => {
    const pics = Array.from({ length: 33 }, (_, i) => dataUrl(`rgb(${40 + i * 6}, 90, 200)`));
    const RealImage = window.Image;
    let made = 0;
    window.Image = class extends RealImage { constructor() { super(); made++; } } as typeof Image;
    try {
      const cfg = config();
      cfg.floors![0].screens = pics.map((_, i) => ({ entity: `media_player.tv${i}`, corners: { tl: { x: 10 * i, y: 10 }, tr: { x: 10 * i + 8, y: 10 }, bl: { x: 10 * i, y: 16 } } }));
      const card = document.createElement("easy-floorplan-card") as FloorplanCard;
      card.setConfig(cfg);
      card.hass = {
        states: Object.fromEntries(pics.map((p, i) => [`media_player.tv${i}`, { entity_id: `media_player.tv${i}`, state: "playing", attributes: { entity_picture: p } }])),
        entities: {}, callService: () => undefined, formatEntityState: (st: { state: string }) => st.state, hassUrl: (u: string) => u,
      } as unknown as FloorplanCard["hass"];
      document.body.append(card);
      await until(() => card.shadowRoot!.querySelectorAll(".fp-screen").length === 33, card);
      expect(card.shadowRoot!.querySelectorAll(".fp-screen")).toHaveLength(33);
      await new Promise((r) => setTimeout(r, 600));
      await card.updateComplete;
      const settled = made;
      await new Promise((r) => setTimeout(r, 400));
      await card.updateComplete;
      expect(made).toBe(settled);
      expect(made).toBeLessThanOrEqual(40);
    } finally {
      window.Image = RealImage;
    }
  });

  it.each([".fp-screen", ".fp-tv-picture"])("hides live artwork during History Replay for %s", async selector => {
    const live = dataUrl("#3366cc");
    const card = document.createElement("easy-floorplan-card") as FloorplanCard;
    card.setConfig({ ...(selector === ".fp-screen" ? config() : tvConfig(0)), historyReplay: { enabled: true, lookbackSeconds: 3600 } } as FloorplanCardConfig);
    card.hass = hass("playing", live);
    document.body.append(card);
    await card.updateComplete;
    const img = () => card.shadowRoot!.querySelector<SVGImageElement>(selector);
    await until(() => !!img(), card);
    expect(img()).not.toBeNull();
    const controller = (card as unknown as { _replayController: {
      state: { enabled: boolean; historyVisible: boolean };
      historyService: () => { getStateAt: (t: number) => Map<string, unknown> };
    } })._replayController;
    const replayAt = async (state: string) => {
      controller.state.enabled = true;
      controller.state.historyVisible = true;
      controller.historyService().getStateAt = () =>
        new Map([["media_player.tv", { entity_id: "media_player.tv", state, attributes: { entity_picture: live } }]]);
      card.requestUpdate();
      await card.updateComplete;
    };
    // Live: playing. The replayed instant: off. The TV is dark.
    await replayAt("off");
    expect(img()).toBeNull();
    // Playing then too, but the picture is today's frame: still dark.
    await replayAt("playing");
    expect(img()).toBeNull();
    // Back to live: the picture returns.
    controller.state.enabled = false;
    controller.state.historyVisible = false;
    card.requestUpdate();
    await until(() => !!img(), card);
    expect(img()).not.toBeNull();
  });
});

describe("media picture on a standing TV", () => {
  it("hides artwork when the section cuts the TV or line art is selected", async () => {
    const card = document.createElement("easy-floorplan-card") as FloorplanCard;
    card.setConfig(tvConfig(0));
    card.hass = hass("playing", dataUrl("#387fd8"));
    document.body.append(card);
    const image = () => card.shadowRoot!.querySelector(".fp-tv-picture");
    await until(() => !!image(), card);
    expect(image()).not.toBeNull();
    for (const options of [{ wallHeight: 150 }, { appearance: "line-art" as const }]) {
      card.setConfig({ ...tvConfig(0), ...options });
      await card.updateComplete;
      expect(image()).toBeNull();
    }
  });

  it.each([0, 90, 180, 270])("shows the image on the front only at %i degrees", async rotation => {
    const card = document.createElement("easy-floorplan-card") as FloorplanCard;
    const live = dataUrl("#387fd8");
    card.setConfig(tvConfig(rotation));
    card.hass = hass("playing", live);
    document.body.append(card);
    await card.updateComplete;
    const image = () => card.shadowRoot!.querySelector(".fp-tv-picture");
    expect(card.shadowRoot!.querySelector(".fp-iso-furniture")).not.toBeNull();
    if (rotation >= 180) {
      await new Promise(resolve => setTimeout(resolve, 100));
      expect(image()).toBeNull();
      return;
    }
    await until(() => !!image(), card);
    expect(image()?.getAttribute("href")).toBe(live);
    expect(image()?.getAttribute("pointer-events")).toBe("none");
    if (rotation === 0) expect(image()?.getAttribute("transform")).toBe("matrix(0 -96 53.76 53.76 18.12 13.12)");
    card.hass = { ...hass("playing", "/art.png"), hassUrl: () => live } as FloorplanCard["hass"];
    await card.updateComplete;
    expect(image()?.getAttribute("href")).toBe(live);
    card.hass = hass("idle", "");
    await card.updateComplete;
    expect(image()).toBeNull();
    card.hass = hass("off", live);
    await card.updateComplete;
    expect(image()).toBeNull();
  });
});
