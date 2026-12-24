import { describe, expect, it } from "vitest";
import { renderIsoSolid, roofCourseLines, roofSolids, type IsoSolid } from "./projection";
import type { Roof } from "./types";

function hip(id: string, x: number, y: number, w: number, h: number, height = 60): Roof {
  return { id, type: "hip", height, points: [
    { x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h },
  ] };
}

const map = (x: number, y: number) => ({ x, y });
const main = hip("main", 0, 0, 800, 300);
const wing = hip("wing", 500, 0, 300, 600);

function area(solids: IsoSolid[]) {
  return solids.reduce((sum, { base }) => sum + base.reduce((a, p, i) => {
    const q = base[(i + 1) % base.length]!;
    return a + (p.x * q.y - q.x * p.y) / 2;
  }, 0), 0);
}

const outlines = (solids: IsoSolid[]) => solids.flatMap(s => (s.roofEdges ?? []).map(i =>
  [s.vertices![i]!, s.vertices![(i + 1) % s.vertices!.length]!].sort((a, b) => a.z - b.z)));

describe("hip roof valleys", () => {
  it("joins equal pitches at the inside corner and keeps coplanar slopes once", () => {
    for (const roofs of [[main, wing], [wing, main]]) {
      const solids = roofSolids(roofs, map, 240);
      expect(area(solids)).toBeCloseTo(800 * 300 + 300 * 300);
      expect(outlines(solids)).toContainEqual([{ x: 500, y: 300, z: 240 }, { x: 650, y: 150, z: 300 }]);
    }
  });

  it.each([0, 1, 2, 3])("clips unequal widths including overhang before quarter turn %i", turn => {
    const rotate = (x: number, y: number) => {
      for (let i = 0; i < turn; i++) [x, y] = [-y, x];
      return { x, y };
    };
    const roofs = [hip("a", 0, 0, 2080, 750, 170), hip("b", 1362, 0, 718, 1190, 170)]
      .map(r => ({ ...r, overhang: 42 }));
    const solids = roofSolids(roofs, rotate, 240);
    expect(area(solids)).toBeCloseTo(2164 * 834 + 802 * 440);
    const start = rotate(1320, 792);
    expect(outlines(solids).some(([p]) => Math.hypot(p!.x - start.x, p!.y - start.y) < 1e-6)).toBe(true);
    for (const s of solids) {
      expect(area([s])).toBeGreaterThan(0);
      for (const p of s.vertices!) {
        let { x, y } = p;
        for (let i = 0; i < turn; i++) [x, y] = [y, -x];
        const a = Math.min(x + 42, 2122 - x, y + 42, 792 - y) / 417;
        const b = Math.min(x - 1320, 2122 - x, y + 42, 1232 - y) / 401;
        expect(p.z).toBeCloseTo(240 + 170 * Math.max(a, b));
      }
    }
  });

  it("keeps a shared slope even with duplicate or missing YAML ids", () => {
    for (const id of ["duplicate", undefined]) {
      const pair = [main, wing].map(r => ({ ...r, id } as Roof));
      expect(area(roofSolids(pair, map, 240))).toBeCloseTo(800 * 300 + 300 * 300);
    }
  });

  it("hides the former hip across a continuous slope but keeps the valley", () => {
    for (const [a, b] of [["a", "b"], ["b", "a"]] as const) {
      const roofs = [hip(a, 100, 100, 800, 300, 80), hip(b, 600, 100, 300, 600, 80)];
      const edges = outlines(roofSolids(roofs, map, 240));
      const peak = { x: 750, y: 250, z: 320 };
      expect(edges).not.toContainEqual([{ x: 900, y: 400, z: 240 }, peak]);
      expect(edges).toContainEqual([{ x: 600, y: 400, z: 240 }, peak]);
      expect(edges).toContainEqual([{ x: 900, y: 100, z: 240 }, peak]);
    }
  });

  it("draws the full course when a clipped corner lies exactly at z = 300", () => {
    const roofs = [main, hip("cross", 0, 0, 200, 600, 80)];
    const lines = roofSolids(roofs, map, 240)
      .filter(s => s.id === "cross")
      .flatMap(s => roofCourseLines(s.vertices!, s.z0, s.z1));

    // The two edges meeting at the corner contribute the same intersection.
    const start = { x: -175, y: -150 }, end = { x: -175, y: 225 };
    expect(lines.map(([a, b]) => a.y <= b.y ? [a, b] : [b, a])).toContainEqual([start, end]);
    for (const [a, b] of lines) expect(a).not.toEqual(b);
  });

  it("makes two valleys for a lower T wing and keeps both ridges", () => {
    const solids = roofSolids([main, hip("cross", 300, 50, 200, 500, 40)], map, 240);
    expect(area(solids)).toBeCloseTo(800 * 300 + 200 * 250);
    for (const x of [300, 500]) {
      expect(outlines(solids)).toContainEqual([{ x, y: 300, z: 240 }, { x: 400, y: 200, z: 280 }]);
    }
  });

  it("does not extend the valley across an entire face on a short overlap", () => {
    const edges = outlines(roofSolids([main, hip("cross", 300, 150, 200, 400, 40)], map, 240));
    expect(edges).toContainEqual([{ x: 375, y: 225, z: 270 }, { x: 425, y: 225, z: 270 }]);
    expect(edges).not.toContainEqual([{ x: 725, y: 225, z: 270 }, { x: 75, y: 225, z: 270 }]);
  });

  it("keeps outline edges on the surviving vertices of nearly aligned hips", () => {
    const solids = roofSolids([main, hip("wing", -0.00001, 0, 300, 600)], map, 240);
    expect(solids.some(s => s.roofEdges?.length)).toBe(true);
    for (const solid of solids) {
      expect(() => renderIsoSolid(solid)).not.toThrow();
      for (const edge of solid.roofEdges ?? []) {
        expect(edge).toBeLessThan(solid.vertices!.length);
      }
    }
  });

  it("leaves touching and different-storey roofs alone", () => {
    for (const other of [hip("other", 0, 300, 500, 200), { ...wing, elevation: 480 }]) {
      expect(roofSolids([main, other], map, 240)).toEqual(
        [main, other].flatMap(r => roofSolids([r], map, 240)));
    }
  });
});
