import { afterEach, expect, it, vi } from "vitest";
import "./editor";
import type { FloorplanCardEditor } from "./editor";
import { newPlanConfig, type FloorplanCardConfig } from "./types";

const stub = { type: "custom:easy-floorplan-card", ...newPlanConfig() } as FloorplanCardConfig;

async function open(user = "draft-test", isNew = true, config = stub) {
  const save = vi.fn(async (_config: unknown) => {});
  const dialog = Object.assign(document.createElement("div"), {
    _params: { isNew, saveCardConfig: save }, _cardConfig: config,
  });
  document.body.append(dialog);
  const ed = document.createElement("easy-floorplan-card-editor") as FloorplanCardEditor;
  ed.hass = { states: {}, entities: {}, user: { id: user } } as unknown as FloorplanCardEditor["hass"];
  ed.setConfig(config);
  const changes: FloorplanCardConfig[] = [];
  ed.addEventListener("config-changed", (event) => {
    dialog._cardConfig = (event as CustomEvent).detail.config;
    changes.push(dialog._cardConfig);
  });
  dialog.attachShadow({ mode: "open" }).append(ed);
  await ed.updateComplete;
  const button = (name: string) => ed.shadowRoot!.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`);
  async function click(name: string) {
    expect(button(name), name).not.toBeNull();
    button(name)!.click();
    await ed.updateComplete;
  }
  return { dialog, ed, changes, save, button, click };
}

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith("easy-floorplan:draft:")) localStorage.removeItem(key);
  }
});

it("recovers a new plan after closing, only on request and without saving the dashboard", async () => {
  const first = await open();
  await first.click("Add floor");
  expect(first.changes[0].floors).toHaveLength(2);
  first.dialog.remove();
  expect(first.save).not.toHaveBeenCalled();

  const next = await open();
  expect(next.changes).toHaveLength(0);
  await next.click("Restore draft");
  expect(next.changes).toEqual([first.changes[0]]);
  expect(next.save).not.toHaveBeenCalled();
  expect(next.button("Restore draft")).toBeNull();
  await next.click("Undo");
  expect(next.changes[1].floors).toHaveLength(1);
});

it("keeps a failed save recoverable, then clears it after a successful Save", async () => {
  const first = await open();
  await first.click("Add floor");
  first.save.mockRejectedValueOnce(new Error("offline"));
  await expect(first.dialog._params.saveCardConfig(first.dialog._cardConfig)).rejects.toThrow("offline");
  first.dialog.remove();
  const retry = await open();
  await retry.click("Restore draft");
  await retry.dialog._params.saveCardConfig(retry.dialog._cardConfig);
  expect(retry.save.mock.calls).toEqual([[retry.changes[0]]]);
  retry.dialog.remove();
  expect((await open()).button("Restore draft")).toBeNull();
});

it.each(["undo", "keep"])("handles edits during Save: %s the third floor", async (action) => {
  const first = await open();
  const now = vi.spyOn(Date, "now").mockReturnValue(Date.now());
  await first.click("Add floor");
  const saved = first.dialog._cardConfig;
  expect(saved.floors).toHaveLength(2);
  let finish!: () => void;
  first.save.mockReturnValueOnce(new Promise<void>((resolve) => { finish = resolve; }));
  const saving = first.dialog._params.saveCardConfig(saved);

  now.mockReturnValue(Date.now() + 1000);
  await first.click("Add floor");
  expect(first.dialog._cardConfig.floors).toHaveLength(3);
  if (action === "undo") {
    await first.click("Undo");
    expect(first.dialog._cardConfig).toEqual(saved);
  }
  finish();
  await saving;
  first.dialog.remove();

  const next = await open();
  if (action === "undo") {
    expect(next.button("Restore draft")).toBeNull();
  } else {
    await next.click("Restore draft");
    expect(next.changes).toEqual([first.dialog._cardConfig]);
  }
});

it("keeps the visual draft when Save writes a different config from YAML", async () => {
  const first = await open();
  await first.click("Add floor");
  first.ed.remove();
  first.dialog._cardConfig = { ...first.changes[0], title: "Replacement" };
  await first.dialog._params.saveCardConfig(first.dialog._cardConfig);
  expect(first.save.mock.calls).toEqual([[first.dialog._cardConfig]]);
  first.dialog.remove();

  const next = await open();
  await next.click("Restore draft");
  expect(next.changes).toEqual([first.changes[0]]);
});

it("protects a pending draft when another plan is pasted into the same dialog", async () => {
  const first = await open();
  await first.click("Add floor");
  first.dialog.remove();

  const other = await open();
  expect(other.button("Restore draft")).not.toBeNull();
  other.ed.remove();
  other.dialog._cardConfig = { ...first.changes[0], title: "Pasted plan" };
  other.ed.setConfig(other.dialog._cardConfig);
  other.dialog.shadowRoot!.append(other.ed);
  await other.ed.updateComplete;
  expect(other.button("Restore draft")).toBeNull();
  expect(other.button("Discard draft")).toBeNull();
  await other.click("Add floor");
  expect(other.changes[0].floors).toHaveLength(3);
  await other.dialog._params.saveCardConfig(other.dialog._cardConfig);
  expect(other.save.mock.calls).toEqual([[other.changes[0]]]);
  other.dialog.remove();

  const next = await open();
  await next.click("Restore draft");
  expect(next.changes).toEqual([first.changes[0]]);
});

it("keeps drafts separate from saved cards, other users, views and nested editors", async () => {
  const first = await open();
  await first.click("Add floor");
  first.dialog.remove();
  const original = location.href;
  try {
    history.replaceState(null, "", "/other-view");
    expect((await open()).button("Restore draft")).toBeNull();
  } finally {
    history.replaceState(null, "", original);
  }
  expect((await open("other")).button("Restore draft")).toBeNull();
  const saved = await open(undefined, false);
  expect(saved.button("Restore draft")).toBeNull();
  const nested = await open(undefined, true, { ...stub, type: "vertical-stack" });
  expect(nested.button("Restore draft")).toBeNull();
  const next = await open();
  next.dialog.style.width = "300px";
  const notice = next.ed.shadowRoot!.querySelector<HTMLElement>(".draft-notice")!;
  expect(notice.scrollWidth).toBeLessThanOrEqual(notice.clientWidth);
  next.dialog.style.width = "362px";
  const restore = next.button("Restore draft")!.getBoundingClientRect();
  const discard = next.button("Discard draft")!.getBoundingClientRect();
  expect(restore.top).toBe(discard.top);
  expect(restore.height).toBeGreaterThanOrEqual(44);
  await next.click("Discard draft");
  expect(next.changes).toHaveLength(0);
  expect((await open()).button("Restore draft")).toBeNull();
});

it("warns if storage is full without breaking normal edits or Save", async () => {
  const first = await open();
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("quota"); });
  await first.click("Add floor");
  expect(first.ed.shadowRoot!.querySelector('[role="alert"]')?.textContent).toContain("Draft not saved");
  expect(first.changes[0].floors).toHaveLength(2);
  await first.dialog._params.saveCardConfig(first.dialog._cardConfig);
  expect(first.save).toHaveBeenCalledOnce();
});

it("ignores damaged or expired drafts", async () => {
  const first = await open();
  await first.click("Add floor");
  first.dialog.remove();
  const key = Object.keys(localStorage).find((k) => k.startsWith("easy-floorplan:draft:"))!;
  const raw = localStorage.getItem(key)!;
  const parsed = JSON.parse(raw) as { savedAt: number; config: FloorplanCardConfig };
  const withFloor0 = (patch: Record<string, unknown>) => JSON.stringify({
    ...parsed,
    config: {
      ...parsed.config,
      floors: [{ ...parsed.config.floors![0], ...patch }, ...parsed.config.floors!.slice(1)],
    },
  });
  for (const bad of [
    "{",
    JSON.stringify({ ...parsed, config: { ...stub, floors: [null] } }),
    withFloor0({ walls: [null] }),
    withFloor0({ walls: [{ id: "w1", x1: 0, y1: 0, x2: "bad", y2: 100 }] }),
    withFloor0({ items: [null] }),
    withFloor0({ openings: [null] }),
  ]) {
    localStorage.setItem(key, bad);
    const fresh = await open();
    expect(fresh.button("Restore draft")).toBeNull();
    expect(localStorage.getItem(key)).toBeNull();
    // Fresh plan stays usable after rejecting a damaged draft.
    await fresh.click("Add floor");
    expect(fresh.changes[0].floors).toHaveLength(2);
    fresh.dialog.remove();
  }
  localStorage.setItem(key, raw);
  vi.spyOn(Date, "now").mockReturnValue(Date.now() + 8 * 86400000);
  expect((await open()).button("Restore draft")).toBeNull();
  expect(localStorage.getItem(key)).toBeNull();
});

it("does not let another open dialog replace or clear the first one's work", async () => {
  const first = await open();
  const second = await open();
  await first.click("Add floor");
  await first.click("Add floor");
  await second.click("Add floor");
  expect(second.ed.shadowRoot!.querySelector('[role="alert"]')?.textContent).toContain("Draft not saved");
  await second.dialog._params.saveCardConfig(second.dialog._cardConfig);
  const next = await open();
  await next.click("Restore draft");
  expect(next.changes[0].floors).toHaveLength(3);
});
