/**
 * `viewResetAfter` in the real card: a wall tablet someone has turned or zoomed
 * goes back to the saved view once it is left alone, and never while in use.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "./floorplan-card";
import type { FloorplanCard } from "./floorplan-card";
import type { FloorplanCardConfig } from "./types";

const room = (id: string, x: number) => ({
  id, name: id,
  points: [{ x: x + 20, y: 20 }, { x: x + 260, y: 20 }, { x: x + 260, y: 180 }, { x: x + 20, y: 180 }],
});

interface Internals {
  _zoomedAreaId?: string;
  _viewZoom?: unknown;
  _panning: boolean;
  _replayController: { isPlaying(): boolean };
}

async function mount(extra: Partial<FloorplanCardConfig> = {}) {
  const config = {
    type: "custom:easy-floorplan-card", width: 900, height: 300, view: "3d",
    showViewControls: true, zoomControls: true, viewResetAfter: 60, ...extra,
    floors: [{
      id: "gf", name: "Ground", walls: [], openings: [], items: [], texts: [], furniture: [],
      trackers: [], areas: [room("hall", 0), room("living", 300)],
    }],
  } as unknown as FloorplanCardConfig;
  const card = document.createElement("easy-floorplan-card") as FloorplanCard;
  card.style.cssText = "display:block;width:700px";
  card.setConfig(config);
  card.hass = { states: {}, entities: {} } as FloorplanCard["hass"];
  document.body.append(card);
  await card.updateComplete;
  const root = card.shadowRoot!;
  const inner = card as unknown as Internals;
  return {
    card, config, inner,
    async click(name: string) {
      const b = [...root.querySelectorAll<HTMLButtonElement>("button")]
        .find((x) => (x.getAttribute("aria-label") || x.textContent?.trim()) === name)!;
      b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
      b.click();
      await card.updateComplete;
    },
    async touch() {
      root.querySelector(".stage")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
      await card.updateComplete;
    },
    async zoom() {
      inner._viewZoom = { scale: 2, txPercent: -50, tyPercent: -50 };
      await card.updateComplete;
    },
    async wait(seconds: number) {
      vi.advanceTimersByTime(seconds * 1000);
      await card.updateComplete;
      await card.updateComplete;
    },
    angle: () => root.querySelector(".view-controls output")!.textContent,
  };
}

beforeEach(() => {
  const match = window.matchMedia.bind(window);
  vi.spyOn(window, "matchMedia").mockImplementation((query) =>
    query.includes("prefers-reduced-motion") ? { ...match(query), matches: true } : match(query));
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});
afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("returning to the saved view", () => {
  it("turns and zooms back after the delay, and not before", async () => {
    const t = await mount();
    await t.click("Rotate right");
    await t.click("2D plan");
    await t.zoom();
    await t.wait(59);
    expect(t.angle()).toBe("90°");
    expect(t.inner._viewZoom).toBeDefined();
    await t.wait(1);
    expect(t.angle()).toBe("0°");
    expect(t.inner._viewZoom).toBeUndefined();
    expect(t.card.shadowRoot!.querySelector('[aria-label="3D isometric"]')!.getAttribute("aria-pressed")).toBe("true");
  });

  it("does nothing unless it is asked to", async () => {
    const t = await mount({ viewResetAfter: undefined });
    await t.click("Rotate right");
    await t.wait(7200);
    expect(t.angle()).toBe("90°");
  });

  it("starts again on a touch, but not on an entity update", async () => {
    const t = await mount();
    await t.click("Rotate right");
    await t.wait(50);
    await t.touch();
    await t.wait(50);
    expect(t.angle()).toBe("90°");
    t.card.hass = { states: {}, entities: {} } as FloorplanCard["hass"];
    await t.card.updateComplete;
    await t.wait(10);
    expect(t.angle()).toBe("0°");
  });

  it("zooms out of a room with the buttons off", async () => {
    const t = await mount({ showViewControls: false, zoomControls: false });
    t.inner._zoomedAreaId = "hall";
    await t.card.updateComplete;
    await t.wait(60);
    expect(t.inner._zoomedAreaId).toBeUndefined();
  });

  it("waits for a drag and for a replay to end", async () => {
    const t = await mount();
    await t.zoom();
    t.inner._panning = true;
    await t.wait(60);
    expect(t.inner._viewZoom).toBeDefined();
    t.inner._panning = false;
    const playing = vi.spyOn(t.inner._replayController, "isPlaying").mockReturnValue(true);
    await t.wait(60);
    expect(t.inner._viewZoom).toBeDefined();
    playing.mockReturnValue(false);
    await t.wait(60);
    expect(t.inner._viewZoom).toBeUndefined();
  });

  it("leaves a room tour where it is", async () => {
    const t = await mount({ roomFocus: { interval: 600 }, viewResetAfter: 30 });
    t.inner._zoomedAreaId = "living";
    await t.card.updateComplete;
    await t.click("Rotate right");
    await t.wait(30);
    expect(t.angle()).toBe("0°");
    expect(t.inner._zoomedAreaId).toBe("living");
  });

  it("follows a changed delay", async () => {
    const t = await mount();
    await t.click("Rotate right");
    t.card.setConfig({ ...t.config, viewResetAfter: 10 });
    await t.card.updateComplete;
    await t.wait(9);
    expect(t.angle()).toBe("90°");
    await t.wait(1);
    expect(t.angle()).toBe("0°");
  });

  it("starts again when a card that was taken off the page comes back", async () => {
    vi.mocked(window.matchMedia).mockRestore();
    const t = await mount();
    await t.zoom();
    t.card.remove();
    await t.card.updateComplete;
    await t.wait(120);
    expect(t.inner._viewZoom).toBeDefined();
    document.body.append(t.card);
    await t.card.updateComplete;
    await t.wait(59);
    expect(t.inner._viewZoom).toBeDefined();
    await t.wait(1);
    expect(t.inner._viewZoom).toBeUndefined();
  });
});
