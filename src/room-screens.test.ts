import { expect, it } from "vitest";
import { composeFloorplanSource } from "./floorplan-source";
import { collectWatchedEntities } from "./render";
import { roomCanvas } from "./room-canvas";
import { sourceEditorSave, sourceEditorView } from "./source-editor";
import { emptyConfig, getFloors, type FloorScreen } from "./types";

const local = { type: "custom:easy-floorplan-area-card", source: { view: "house", plan_area: "room" } };
function screen(entity: string, x: number, y: number): FloorScreen {
  return { entity, opacity: 0.8, states: ["playing"], showBlank: true,
    corners: { tl: { x, y }, tr: { x: x + 40, y: y + 5 }, bl: { x: x + 10, y: y + 30 } } };
}

function house() {
  const base = emptyConfig("custom:easy-floorplan-card");
  const [floor] = getFloors(base);
  floor.areas = [{ id: "room", points: [
    { x: 800, y: 600 }, { x: 900, y: 600 }, { x: 900, y: 700 }, { x: 800, y: 700 },
  ] }];
  floor.screens = [screen("media_player.tv", 810, 610), screen("media_player.other", 10, 10)];
  base.floors = [floor];
  return base;
}

it("filters screens before watching entities and rebases all three corners in the card and editor", () => {
  const base = house(), original = structuredClone(base);
  const filtered = composeFloorplanSource(base, local);
  expect(collectWatchedEntities(filtered)).toContain("media_player.tv");
  expect(collectWatchedEntities(filtered)).not.toContain("media_player.other");
  const view = roomCanvas(filtered, "room");
  expect(view.floors![0].screens).toEqual([screen("media_player.tv", 10, 10)]);
  const editor = sourceEditorView(base, local);
  expect(editor.floors![0].screens).toEqual(view.floors![0].screens);
  expect(sourceEditorSave(local, base, editor, editor)).toEqual(local);
  expect(base).toEqual(original);
});

it("uses the implied fourth corner for overlap and excludes edge-only contact", () => {
  const base = house();
  base.floors![0].screens = [screen("media_player.overlap", 755, 570), screen("media_player.touch", 900, 630)];
  const filtered = composeFloorplanSource(base, local);
  expect(filtered.floors![0].screens).toEqual([screen("media_player.overlap", 755, 570)]);
});

it("leaves all screen coordinates unchanged for a full floor", () => {
  const base = house(), full = { ...local, source: { view: "house" } };
  const expected = structuredClone(base.floors![0].screens);
  expect(roomCanvas(composeFloorplanSource(base, full)).floors![0].screens).toEqual(expected);
  expect(sourceEditorView(base, full).floors![0].screens).toEqual(expected);
});
