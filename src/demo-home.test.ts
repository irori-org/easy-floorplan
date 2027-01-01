// The browser demo's home (demo/home.yaml), its made-up history, and which devices
// follow which. A device the plan names but the home lacks would be drawn as
// offline to every visitor.
import { readFileSync } from "node:fs";
import { load } from "js-yaml";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { connectDevices } from "../demo/overlay/index";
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

describe("the demo's linked devices", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  /** home.yaml's devices, with the part of Home Assistant's mock entity that the demo uses. */
  const connect = () => {
    const device = ({ entity_id, state, attributes }: any) => ({
      state,
      attributes,
      update(changes: any) {
        this.state = changes.state ?? this.state;
        this.attributes = { ...this.attributes, ...changes.attributes };
      },
      toState() {
        return { entity_id, state: this.state, attributes: this.attributes };
      },
    });
    const devices = Object.fromEntries(home.entities.map((e: any) => [e.entity_id, device(e)]));
    connectDevices({ mockEntities: devices, mockWS: () => {} });
    return devices;
  };

  it.each([
    ["6", "below_horizon", 0, 90],
    ["12", "above_horizon", 55, 180],
    ["18", "below_horizon", 0, 270],
    ["0", "below_horizon", -55, 0],
  ])("puts the sun where the time slider says at %s:00", (hour, state, elevation, azimuth) => {
    const devices = connect();
    devices["input_number.time_of_day"].update({ state: hour });
    expect(devices["sun.sun"].state).toBe(state);
    expect(devices["sun.sun"].attributes).toMatchObject({ elevation, azimuth });
  });

  it("opens and closes the front door with its helper", () => {
    const devices = connect();
    for (const state of ["on", "off"]) {
      devices["input_boolean.front_door"].update({ state });
      expect(devices["binary_sensor.front_door"].state).toBe(state);
    }
  });
});
