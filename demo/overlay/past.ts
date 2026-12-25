// A made-up last day for every device, plus what the visitor really did, so that
// Replay and the charts have something to show. No Home Assistant imports, so
// that Easy Floorplan's own tests can run it.

export interface DeviceState {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
}

/** Home Assistant's compressed history row: state, attributes, seconds. */
export interface Row {
  s: string;
  a: Record<string, any>;
  lu: number;
  lc: number;
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** The same device gets the same past for as long as the page is open. */
const random = (text: string) => {
  let seed = 2166136261;
  for (const char of text) {
    seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  }
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
};

const row = (at: number, s: string, a: Record<string, any>): Row => ({
  s,
  a,
  lu: at / 1000,
  lc: at / 1000,
});

// [state, attributes, longest stay in minutes]
type Step = [string, Record<string, any>, number];

const steps = (id: string): Step[] | undefined => {
  switch (id.split(".")[0]) {
    case "light":
    case "fan":
      return [
        ["on", {}, 50],
        ["off", {}, 35],
      ];
    case "cover":
      return [
        ["open", { current_position: 100 }, 50],
        ["open", { current_position: 40 }, 40],
        ["closed", { current_position: 0 }, 30],
      ];
    case "media_player":
      return [
        ["playing", {}, 45],
        ["paused", {}, 10],
      ];
    case "binary_sensor":
      return [
        ["off", {}, 25],
        ["on", {}, 2],
      ];
    default:
      return undefined;
  }
};

/** Worked out backwards from `now`, so that it ends at the state on screen. */
export const makePast = (device: DeviceState, now: number): Row[] => {
  const { entity_id: id, state, attributes } = device;
  const next = random(id);
  const rows: Row[] = [];
  const reading = Number(state);

  if (id.startsWith("sensor.") && Number.isFinite(reading)) {
    const phase = next() * Math.PI * 2;
    const wave = (at: number) =>
      Math.sin((at / DAY) * Math.PI * 2 + phase) * 0.08 +
      Math.sin((at / (2 * 60 * MINUTE)) * Math.PI * 2 + phase) * 0.01;
    for (let at = now - DAY; at < now; at += 5 * MINUTE) {
      const value = reading * (1 + wave(at) - wave(now));
      rows.push(row(at, value.toFixed(1), attributes));
    }
    rows.push(row(now, state, attributes));
    return rows;
  }

  const cycle = steps(id);
  if (!cycle) {
    return [row(now - DAY, state, attributes)];
  }
  let index = Math.max(
    0,
    cycle.findIndex(([name]) => name === state)
  );
  let at = now;
  let first = true;
  while (at > now - DAY) {
    const [name, extra, longest] = cycle[index % cycle.length];
    at -= Math.max(1, longest * (0.3 + 0.7 * next())) * MINUTE;
    rows.unshift(
      row(
        at,
        first ? state : name,
        first ? attributes : { ...attributes, ...extra }
      )
    );
    first = false;
    index += cycle.length - 1;
  }
  return rows;
};

export const createPast = (openedAt: number) => {
  const rows = new Map<string, Row[]>();

  return {
    /** Makes up the past of the devices, up to how they are now. */
    open(devices: DeviceState[]) {
      for (const device of devices) {
        rows.set(device.entity_id, makePast(device, openedAt));
      }
    },

    /** Remembers a change made while the page is open. */
    record(devices: DeviceState[], at = Date.now()) {
      for (const { entity_id, state, attributes } of devices) {
        rows.get(entity_id)?.push(row(at, state, attributes));
      }
    },

    /** Like Home Assistant, starts with the state at `start`. */
    between(ids: string[], start: number, end: number): Record<string, Row[]> {
      const result: Record<string, Row[]> = {};
      for (const id of ids) {
        const all = rows.get(id) ?? [];
        const inside = all.filter(
          ({ lu }) => lu * 1000 > start && lu * 1000 <= end
        );
        const earlier = all.filter(({ lu }) => lu * 1000 <= start).pop();
        result[id] = earlier
          ? [{ ...earlier, lu: start / 1000, lc: start / 1000 }, ...inside]
          : inside;
      }
      return result;
    },
  };
};
