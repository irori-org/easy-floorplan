/**
 * Devices that follow a room (FloorItem.follow), in the real card: the badge
 * sits in the room the sensor names, moves when it changes, and is not drawn
 * while the sensor names no room. Placement maths is in follow-room.test.ts.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import "./floorplan-card";
import type { FloorplanCard } from "./floorplan-card";
import type { FloorplanCardConfig } from "./types";

let seq = 0;
const sq = (id: string, name: string, x: number) => ({
  id, name, points: [{ x, y: 0 }, { x: x + 100, y: 0 }, { x: x + 100, y: 100 }, { x, y: 100 }],
});

function config(): FloorplanCardConfig {
  const n = seq++;
  return {
    type: "custom:easy-floorplan-card", width: 400, height: 200,
    floors: [{
      id: `g-${n}`, name: "Ground", walls: [], openings: [], texts: [], furniture: [], trackers: [],
      areas: [sq("k", "Kitchen", 0), sq("g", "Guest Room", 200)],
      items: [{ id: "flo", entity: "person.flo", x: 390, y: 190, follow: { entity: "sensor.flo_area" } }],
    }],
  } as unknown as FloorplanCardConfig;
}

const hass = (room: string) => ({
  states: {
    "person.flo": { entity_id: "person.flo", state: "home", attributes: { friendly_name: "Flo" } },
    "sensor.flo_area": { entity_id: "sensor.flo_area", state: room, attributes: {} },
  },
  entities: {},
  callService: () => undefined,
  formatEntityState: (st: { state: string }) => st.state,
}) as unknown as FloorplanCard["hass"];

afterEach(() => {
  document.body.innerHTML = "";
});

describe("follow a room", () => {
  it("tracks the recorded room during replay and returns to the live room on close", async () => {
    const card = document.createElement("easy-floorplan-card") as FloorplanCard;
    card.setConfig({ ...config(), historyReplay: { enabled: true } });
    card.hass = Object.assign(hass("Guest Room")!, {
      callWS: async ({ entity_ids, start_time }: { entity_ids: string[]; start_time: string }) => {
        const start = Date.parse(start_time) / 1000;
        return Object.fromEntries(entity_ids.map((id) => [id, id === "sensor.flo_area"
          ? [{ s: "Kitchen", lu: start }, { s: "Guest Room", lu: start + 60 }]
          : [{ s: "home", lu: start }]]));
      },
    });
    document.body.append(card);
    await card.updateComplete;
    const left = () => parseFloat(card.shadowRoot!.querySelector<HTMLElement>(".item.following")!.style.left);
    const panel = card.shadowRoot!.querySelector("easy-floorplan-replay-panel")!;
    await panel.updateComplete;
    const click = (selector: string) => panel.shadowRoot!.querySelector<HTMLButtonElement>(selector)!.click();

    expect(left()).toBeCloseTo(62.5, 0);
    click(".replay-show-toggle");
    await vi.waitFor(() => expect(left()).toBeCloseTo(12.5, 0));
    click('[aria-label="Step forward one event"]');
    await vi.waitFor(() => expect(left()).toBeCloseTo(62.5, 0));
    click('[aria-label="Step back one event"]');
    await vi.waitFor(() => expect(left()).toBeCloseTo(12.5, 0));
    click(".replay-hide-toggle");
    await vi.waitFor(() => expect(left()).toBeCloseTo(62.5, 0));
  });

  it("sits in the named room, moves with the sensor, and hides when no room is named", async () => {
    const card = document.createElement("easy-floorplan-card") as FloorplanCard;
    card.setConfig(config());
    card.hass = hass("Kitchen");
    document.body.append(card);
    await card.updateComplete;
    const item = () => card.shadowRoot!.querySelector<HTMLElement>(".item.following");
    // Kitchen's label point is (50, 50) of a 400 × 200 plan: 12.5 %, 25 %.
    expect(parseFloat(item()!.style.left)).toBeCloseTo(12.5, 0);
    expect(parseFloat(item()!.style.top)).toBeCloseTo(25, 0);
    card.hass = hass("Guest Room");
    await card.updateComplete;
    expect(parseFloat(item()!.style.left)).toBeCloseTo(62.5, 0);
    card.hass = hass("unknown");
    await card.updateComplete;
    expect(item()).toBeNull();
  });
});
