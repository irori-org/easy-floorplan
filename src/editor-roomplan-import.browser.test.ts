/** RoomPlan JSON scan import through the rendered editor (issue #419). */
import { afterEach, describe, expect, it, vi } from "vitest";
import "./editor";
import type { FloorplanCardEditor } from "./editor";
import type { Floor, FloorplanCardConfig } from "./types";

function makeTransform(cx: number, cz: number, yawRad = 0): number[] {
  const c = Math.cos(yawRad);
  const s = Math.sin(yawRad);
  return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, cx, 1.2, cz, 1];
}

function singleStoryScan() {
  return {
    version: 2,
    walls: [
      { identifier: "w1", dimensions: [4, 2.5, 0], transform: makeTransform(0, -1.5, 0), story: 0 },
      { identifier: "w2", dimensions: [4, 2.5, 0], transform: makeTransform(0, 1.5, 0), story: 0 },
      { identifier: "w3", dimensions: [3, 2.5, 0], transform: makeTransform(2, 0, Math.PI / 2), story: 0 },
      { identifier: "w4", dimensions: [3, 2.5, 0], transform: makeTransform(-2, 0, Math.PI / 2), story: 0 },
    ],
    doors: [
      { identifier: "d1", dimensions: [0.9, 2.05, 0], transform: makeTransform(0.3, 1.5, 0), story: 0, parentIdentifier: "w2" },
    ],
    windows: [
      { identifier: "win1", dimensions: [1.2, 1.3, 0], transform: makeTransform(-0.4, -1.5, 0), story: 0, parentIdentifier: "w1" },
    ],
    openings: [
      { identifier: "op1", dimensions: [1.0, 2.1, 0], transform: makeTransform(2, 0.1, Math.PI / 2), story: 0, parentIdentifier: "w3" },
    ],
  };
}

function multiStoryScan() {
  const base = singleStoryScan();
  return {
    version: 2,
    walls: [
      ...base.walls,
      { identifier: "u1", dimensions: [3, 2.5, 0], transform: makeTransform(0, -1, 0), story: 1 },
      { identifier: "u2", dimensions: [3, 2.5, 0], transform: makeTransform(0, 1, 0), story: 1 },
    ],
    doors: [
      ...base.doors,
      { identifier: "ud1", dimensions: [0.85, 2.0, 0], transform: makeTransform(0, 1, 0), story: 1, parentIdentifier: "u2" },
    ],
    windows: base.windows,
    openings: base.openings,
  };
}

async function mountEditor(floors?: Floor[]) {
  const host = document.createElement("div");
  host.style.width = "1000px";
  document.body.appendChild(host);
  const ed = document.createElement("easy-floorplan-card-editor") as FloorplanCardEditor;
  ed.hass = { states: {}, entities: {} } as unknown as FloorplanCardEditor["hass"];
  ed.setConfig({
    type: "custom:easy-floorplan-card",
    width: 1000,
    height: 600,
    grid: 20,
    snap: 0,
    floors: floors ?? [
      {
        id: "f1",
        name: "Ground floor",
        walls: [],
        openings: [],
        items: [],
        texts: [],
        furniture: [],
        trackers: [],
        areas: [],
      },
    ],
  });
  host.appendChild(ed);
  await ed.updateComplete;
  const root = ed.shadowRoot!;
  const emitted: FloorplanCardConfig[] = [];
  ed.addEventListener("config-changed", (ev) => {
    emitted.push((ev as CustomEvent<{ config: FloorplanCardConfig }>).detail.config);
  });

  async function openPlanTab() {
    root.querySelector<HTMLButtonElement>("button.project-settings")!.click();
    await ed.updateComplete;
    root.querySelector<HTMLButtonElement>('button[data-page="plan"]')!.click();
    await ed.updateComplete;
  }

  async function uploadJson(data: unknown, name = "room.json") {
    const input = root.querySelector<HTMLInputElement>("input.scan-file")!;
    const text = typeof data === "string" ? data : JSON.stringify(data);
    const transfer = new DataTransfer();
    transfer.items.add(new File([text], name, { type: "application/json" }));
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await ed.updateComplete;
  }

  return { ed, root, emitted, openPlanTab, uploadJson };
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("RoomPlan JSON import in the editor", () => {
  it("imports walls and openings from a single-story scan and reverts cleanly on Undo", async () => {
    const t = await mountEditor();
    await t.openPlanTab();
    await t.uploadJson(singleStoryScan());

    await vi.waitFor(() => expect(t.emitted).toHaveLength(1));
    const floor = t.emitted[0].floors![0];
    expect(floor.walls).toHaveLength(4);
    expect(floor.openings.map((o) => o.type).sort()).toEqual(["door", "passage", "window"]);
    expect(t.root.querySelector(".scan-status")?.textContent).toContain(
      "Imported 4 walls, 1 door, 1 window, 1 passage"
    );
    expect(JSON.stringify(t.emitted[0])).not.toMatch(/room\.json|scanFile/i);

    // One undo press removes the whole import.
    t.root.querySelector<HTMLButtonElement>('button[aria-label="Undo"]')!.click();
    await t.ed.updateComplete;
    expect(t.emitted).toHaveLength(2);
    expect(t.emitted[1].floors![0].walls).toHaveLength(0);
    expect(t.emitted[1].floors![0].openings).toHaveLength(0);
  });

  it("appends by default on a non-empty floor and replaces walls when Replace walls is checked", async () => {
    const t = await mountEditor([
      {
        id: "f1",
        name: "Ground floor",
        walls: [{ id: "existing-w", x1: 20, y1: 20, x2: 120, y2: 20 }],
        openings: [],
        items: [{ id: "lamp-1", kind: "light", entity: "light.hall", x: 60, y: 60 }],
        texts: [],
        furniture: [],
        trackers: [],
        areas: [],
      },
    ]);
    await t.openPlanTab();
    await t.uploadJson(singleStoryScan());
    await vi.waitFor(() => expect(t.emitted).toHaveLength(1));
    expect(t.emitted[0].floors![0].walls).toHaveLength(5);

    const replace = t.root.querySelector<HTMLInputElement>("input.scan-replace")!;
    replace.checked = true;
    replace.dispatchEvent(new Event("change", { bubbles: true }));
    await t.ed.updateComplete;

    await t.uploadJson(singleStoryScan());
    await vi.waitFor(() => expect(t.emitted).toHaveLength(2));
    const latest = t.emitted[t.emitted.length - 1].floors![0];
    expect(latest.walls).toHaveLength(4);
    expect(latest.items).toHaveLength(1);
  });

  it("lets the user pick which story to import from a multi-story scan", async () => {
    const t = await mountEditor();
    await t.openPlanTab();
    await t.uploadJson(multiStoryScan(), "house.json");

    // Multi-story file waits for story selection before committing.
    await vi.waitFor(() => expect(t.root.querySelector("select.scan-story")).not.toBeNull());
    expect(t.emitted).toHaveLength(0);
    const select = t.root.querySelector<HTMLSelectElement>("select.scan-story")!;
    expect(select.options).toHaveLength(3);

    select.value = "1";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await t.ed.updateComplete;

    t.root.querySelector<HTMLButtonElement>("button.scan-apply")!.click();
    await t.ed.updateComplete;

    expect(t.emitted).toHaveLength(1);
    expect(t.emitted[0].floors![0].walls).toHaveLength(2);
    expect(t.emitted[0].floors![0].openings).toHaveLength(1);
  });

  it("shows an error and leaves config untouched for invalid JSON", async () => {
    const t = await mountEditor();
    await t.openPlanTab();
    await t.uploadJson("{bad json", "broken.json");

    await vi.waitFor(() => expect(t.root.querySelector(".trace-error")?.textContent).toContain("not valid JSON"));
    expect(t.emitted).toHaveLength(0);
  });
});
