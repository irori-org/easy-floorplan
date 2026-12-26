import { afterEach, expect, it } from "vitest";
import "./floorplan-card";
import type { FloorplanCard } from "./floorplan-card";
import { emptyConfig, getFloors, type Roof } from "./types";

afterEach(() => document.body.replaceChildren());

function hip(id: string, x: number, bottom: number): Roof {
  return { id, type: "hip", height: 60, color: "#123456", points: [
    { x, y: 0 }, { x: 800, y: 0 }, { x: 800, y: bottom }, { x, y: bottom },
  ] };
}

it.each(["normal", "line-art"] as const)("styles joined hip faces in %s", async appearance => {
  const config = emptyConfig("custom:easy-floorplan-card");
  const floor = getFloors(config)[0]!;
  floor.isOutdoor = true;
  floor.roofs = [hip("main", 0, 300), hip("wing", 500, 600)];
  const card = document.createElement("easy-floorplan-card") as FloorplanCard;
  card.setConfig({ ...config, width: 800, height: 600, view: "3d", appearance, floors: [floor] });
  card.hass = { states: {}, entities: {} } as FloorplanCard["hass"];
  document.body.append(card);
  await card.updateComplete;

  const faces = card.shadowRoot!.querySelectorAll(".fp-iso-roof .fp-iso-face");
  expect(faces.length).toBeGreaterThan(0);
  for (const face of faces) {
    expect(getComputedStyle(face).stroke).toBe(appearance === "line-art" ? "none" : "rgb(18, 52, 86)");
  }
  const edge = card.shadowRoot!.querySelector(".fp-iso-roof-line")!;
  expect(getComputedStyle(edge).stroke).not.toBe("none");
});
