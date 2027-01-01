// @vitest-environment jsdom
import { render, svg } from "lit";
import { describe, expect, it } from "vitest";
import { LINE_INK, solidEdgeRenderer } from "./line-art";
import { elevate, renderIsoSolid, roofSolids, type IsoSolid } from "./projection";
import { rotatePlanPoint, type PlanRotation } from "./render";
import type { Roof } from "./types";

const points = [{ x: 100, y: 100 }, { x: 700, y: 100 }, { x: 700, y: 340 }, { x: 100, y: 340 }];
const roof = (type: Roof["type"]): Roof => ({ id: "roof", type, points, height: 60, elevation: 240 });
// Extends to the front of the roof above, with the same height, so the two ridges meet.
const crossing: Roof = {
  ...roof("gable"),
  id: "crossing",
  points: [{ x: 320, y: 220 }, { x: 480, y: 220 }, { x: 480, y: 400 }, { x: 320, y: 400 }],
};
const fmt = (n: number) => Math.round(n * 1000) / 1000;

function draw(solid: IsoSolid, all: IsoSolid[]) {
  const holder = document.createElement("div");
  render(svg`<svg>${renderIsoSolid(solid)}${solidEdgeRenderer(all, LINE_INK)(solid)}</svg>`, holder);
  return {
    face: holder.querySelector(".fp-iso-face"),
    edges: [...(holder.querySelector(".solid-edges")?.getAttribute("d") ?? "")
      .matchAll(/M(\S+) (\S+?)L(\S+) (\S+)/g)].map((m) => m.slice(1).map(Number)),
  };
}

describe("line-art roof outlines", () => {
  for (const [name, roofs] of [
    ["hip", [roof("hip")]],
    ["gable", [roof("gable")]],
    ["shed", [roof("shed")]],
    ["crossing gable", [roof("gable"), crossing]],
  ] as const) {
    it.each([0, 90, 180, 270] as PlanRotation[])(`outlines each visible ${name} face along its own corners at %s°`, (rot) => {
      const solids = roofSolids(roofs, (x, y) => rotatePlanPoint(x, y, 800, 700, rot), 240);
      let visible = 0;
      for (const solid of solids) {
        const { face, edges } = draw(solid, solids);
        if (!face) {
          expect(edges).toEqual([]);
          continue;
        }
        visible++;
        const corners = solid.vertices!.map((v) => elevate(v, v.z));
        expect(edges).toEqual(corners.map((p, i) => {
          const q = corners[(i + 1) % corners.length]!;
          return [p.x, p.y, q.x, q.y].map(fmt);
        }));
      }
      expect(visible).toBeGreaterThan(0);
    });
  }

  it.each([0, 90, 180, 270] as PlanRotation[])("draws no line across a slope where hip roofs join at %s°", (rot) => {
    const wing: Roof = {
      ...roof("hip"),
      id: "wing",
      points: [{ x: 320, y: 220 }, { x: 480, y: 220 }, { x: 480, y: 400 }, { x: 320, y: 400 }],
      height: 40,
    };
    const solids = roofSolids([roof("hip"), wing], (x, y) => rotatePlanPoint(x, y, 800, 700, rot), 240);
    let skipped = 0;
    for (const solid of solids) {
      const { face, edges } = draw(solid, solids);
      if (!face) continue;
      const corners = solid.vertices!.map((v) => elevate(v, v.z));
      expect(edges).toEqual(solid.roofEdges!.map((i) => {
        const p = corners[i]!, q = corners[(i + 1) % corners.length]!;
        return [p.x, p.y, q.x, q.y].map(fmt);
      }));
      skipped += corners.length - edges.length;
    }
    expect(skipped).toBeGreaterThan(0);
  });

  it("still outlines a flat roof as a block", () => {
    const [solid] = roofSolids([roof("flat")], (x, y) => ({ x, y }), 240);
    // Four top edges, and a bottom edge with two uprights on each of the two near sides.
    expect(draw(solid!, [solid!]).edges).toHaveLength(10);
  });
});
