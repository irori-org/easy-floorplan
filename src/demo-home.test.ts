// The browser demo's home (demo/home.yaml) and its made-up history. A device the
// plan names but the home lacks would be drawn as offline to every visitor.
import { readFileSync } from "node:fs";
import { load } from "js-yaml";
import { describe, expect, it } from "vitest";
import { createPast, makePast } from "../demo/overlay/past";

const home = load(readFileSync("demo/home.yaml", "utf8")) as any;
const card = home.dashboard.views[0].sections[0].cards[0];
const known = new Set<string>(home.entities.map((e: any) => e.entity_id));

describe("the demo home", () => {
  it("uses only devices that it has", () => {
    const domains = new Set([...known].map((id) => id.split(".")[0]));
    const used = (JSON.stringify(home.dashboard).match(/"[a-z_]+\.[a-z0-9_]+"/g) ?? [])
      .map((id) => id.slice(1, -1))
      .filter((id) => domains.has(id.split(".")[0]) && !id.endsWith(".toggle"));
    expect(used.length).toBeGreaterThan(20);
    expect(used.filter((id) => !known.has(id))).toEqual([]);
  });

  it("links rooms and devices only to areas that exist", () => {
    const areas = new Set(home.areas.map((a: any) => a.area_id));
    const rooms = card.floors.flatMap((f: any) => f.areas.map((a: any) => a.haArea));
    const linked = [...rooms, ...home.entities.map((e: any) => e.area_id)].filter(Boolean);
    expect(linked.filter((id) => !areas.has(id))).toEqual([]);
  });
});

describe("the demo's made-up history", () => {
  const now = Date.UTC(2026, 0, 2);

  it("ends at the state on the screen, in order, for every device", () => {
    for (const device of home.entities) {
      const rows = makePast(device, now);
      expect(rows[rows.length - 1].s, device.entity_id).toBe(device.state);
      expect(rows.every((r, i) => !i || r.lu >= rows[i - 1].lu), device.entity_id).toBe(true);
    }
  });

  it("adds what the visitor does, and starts with the state at the start", () => {
    const lamp = { entity_id: "light.kitchen", state: "on", attributes: {} };
    const past = createPast(now);
    past.open([lamp]);
    past.record([{ ...lamp, state: "off" }], now + 5000);
    const rows = past.between(["light.kitchen", "light.unknown"], now, now + 10_000);
    expect(rows["light.kitchen"].map((r) => [r.s, r.lu * 1000 - now])).toEqual([["on", 0], ["off", 5000]]);
    expect(rows["light.unknown"]).toEqual([]);
  });
});
