// The Easy Floorplan home for Home Assistant's own demo. build.mjs copies this
// folder to demo/src/configs/easy-floorplan in a checkout of their frontend.
// It describes the few parts of their demo that it uses instead of importing
// them, so that this repo's type check covers it.
import { createPast, type DeviceState } from "./past";

interface Device {
  state: string;
  update(changes: { state?: string; attributes?: Record<string, unknown> }): void;
  toState(): DeviceState;
}

interface HistoryRequest {
  entity_ids: string[];
  start_time: string;
  end_time?: string;
}

/** The part of the demo's `MockHomeAssistant` used here. */
interface DemoHass {
  mockEntities: Record<string, Device>;
  mockWS(
    type: string,
    answer: (msg: HistoryRequest, hass: unknown, onChange?: (data: unknown) => void) => unknown,
  ): void;
}

/** home.yaml, as build.mjs writes it. */
interface Home {
  floors: unknown[];
  areas: unknown[];
  entities: unknown[];
  dashboard: unknown;
}

// The card is loaded as a finished file, the same one people install. Waiting
// for it here means the dashboard never draws before the card exists.
const loadCard = () =>
  new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.type = "module";
    script.src = "/easy-floorplan-card.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Easy Floorplan did not load"));
    document.head.append(script);
  });

export const loadEasyFloorplan = async (home: Home) => {
  await loadCard();
  return {
    name: "Easy Floorplan",
    authorName: "Easy Floorplan",
    authorUrl: "https://github.com/irori-org/easy-floorplan",
    lovelace: () => structuredClone(home.dashboard),
    entities: () => structuredClone(home.entities),
    floors: home.floors,
    areas: home.areas,
    // No `dark`: follow the visitor's own light or dark setting.
    theme: { theme: "default" },
  };
};

/** A plain 12-hour day: up at 6 in the east, highest at noon in the south. */
const sunAt = (hour: number) => {
  const elevation = Math.round(55 * Math.sin(((hour - 6) / 12) * Math.PI));
  return {
    state: elevation > 0 ? "above_horizon" : "below_horizon",
    attributes: { elevation, azimuth: (hour * 15) % 360 },
  };
};

/** After the devices are added: their history, and what depends on what. */
export const connectDevices = (hass: DemoHass) => {
  const devices = hass.mockEntities;
  const past = createPast(Date.now());
  past.open(Object.values(devices).map((device) => device.toState()));

  const follow = (entityId: string, then: (state: string) => void) => {
    const device = devices[entityId];
    const update = device.update.bind(device);
    device.update = (changes) => {
      update(changes);
      then(device.state);
    };
  };

  for (const entityId of Object.keys(devices)) {
    follow(entityId, () => past.record([devices[entityId].toState()]));
  }
  follow("input_number.time_of_day", (state) => devices["sun.sun"].update(sunAt(Number(state))));
  follow("input_boolean.front_door", (state) => devices["binary_sensor.front_door"].update({ state }));

  // Somebody walks through the hall now and then.
  const motion = devices["binary_sensor.hall_motion"];
  setInterval(() => {
    motion.update({ state: "on" });
    setTimeout(() => motion.update({ state: "off" }), 6000);
  }, 20000);

  const between = (msg: HistoryRequest) =>
    past.between(
      msg.entity_ids,
      new Date(msg.start_time).getTime(),
      msg.end_time ? new Date(msg.end_time).getTime() : Date.now(),
    );
  hass.mockWS("history/history_during_period", between);
  hass.mockWS("history/stream", (msg, _hass, onChange) => {
    const states = between(msg);
    setTimeout(() => {
      onChange?.({
        states,
        start_time: new Date(msg.start_time).getTime() / 1000,
        end_time: Date.now() / 1000,
      });
    }, 1);
    return () => undefined;
  });
};
