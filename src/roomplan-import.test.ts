import { describe, expect, it } from "vitest";
import {
  ROOMPLAN_CANVAS_MARGIN,
  ROOMPLAN_DEFAULT_UNITS_PER_METER,
  buildRoomPlanImport,
  parseRoomPlanJson,
} from "./roomplan-import";
import { wallFindings } from "./wall-check";

/** Build a column-major 4x4 ARKit transform rotated around +Y (heading in XZ). */
function makeTransform(cx: number, cz: number, yawRad = 0, cy = 1.2): number[] {
  const c = Math.cos(yawRad);
  const s = Math.sin(yawRad);
  // Column 0 = local X (dx = c, dz = s), Column 1 = +Y, Column 2 = local Z, Column 3 = translation.
  return [
    c, 0, s, 0,
    0, 1, 0, 0,
    -s, 0, c, 0,
    cx, cy, cz, 1,
  ];
}

function makeRoomJson(opts: {
  yawRad?: number;
  cornerGapM?: number;
  nestedTransform?: boolean;
  objectDimensions?: boolean;
  includeParentId?: boolean;
  curvedWall?: boolean;
} = {}) {
  const yaw = opts.yawRad ?? 0;
  const gap = opts.cornerGapM ?? 0;
  const rot = (x: number, z: number) => ({
    x: x * Math.cos(yaw) - z * Math.sin(yaw),
    z: x * Math.sin(yaw) + z * Math.cos(yaw),
  });
  const xf = (x: number, z: number, localYaw: number) => {
    const p = rot(x, z);
    const flat = makeTransform(p.x, p.z, yaw + localYaw);
    if (!opts.nestedTransform) return flat;
    return [flat.slice(0, 4), flat.slice(4, 8), flat.slice(8, 12), flat.slice(12, 16)];
  };
  const dim = (w: number, h: number) => (opts.objectDimensions ? { x: w, y: h, z: 0 } : [w, h, 0]);

  // 4 m wide (x: -2..+2) x 3 m deep (z: -1.5..+1.5) rectangular room.
  // North wall at z = -1.5, South at z = +1.5, East at x = +2, West at x = -2.
  const walls = [
    {
      identifier: "w-north",
      dimensions: dim(4 - 2 * gap, 2.5),
      transform: xf(0, -1.5, 0),
      story: 0,
      ...(opts.curvedWall ? { curve: { radius: 3, startAngle: 0, endAngle: 0.5 } } : {}),
    },
    {
      identifier: "w-south",
      dimensions: dim(4 - 2 * gap, 2.5),
      transform: xf(0, 1.5, 0),
      story: 0,
    },
    {
      identifier: "w-east",
      dimensions: dim(3 - 2 * gap, 2.5),
      transform: xf(2, 0, Math.PI / 2),
      story: 0,
    },
    {
      identifier: "w-west",
      dimensions: dim(3 - 2 * gap, 2.5),
      transform: xf(-2, 0, Math.PI / 2),
      story: 0,
    },
  ];
  const doors = [
    {
      identifier: "d-south",
      dimensions: dim(0.9, 2.05),
      transform: xf(0.4, 1.52, 0),
      story: 0,
      ...(opts.includeParentId !== false ? { parentIdentifier: "w-south" } : {}),
    },
  ];
  const windows = [
    {
      identifier: "win-north",
      dimensions: dim(1.2, 1.3),
      transform: xf(-0.5, -1.51, 0),
      story: 0,
      ...(opts.includeParentId !== false ? { parentIdentifier: "w-north" } : {}),
    },
  ];
  const openings = [
    {
      identifier: "op-east",
      dimensions: dim(1.0, 2.1),
      transform: xf(2.01, 0.2, Math.PI / 2),
      story: 0,
      ...(opts.includeParentId !== false ? { parentIdentifier: "w-east" } : {}),
    },
  ];
  return { version: 2, walls, doors, windows, openings };
}

function seqId() {
  let n = 0;
  return (prefix: string) => `${prefix}_${++n}`;
}

describe("parseRoomPlanJson", () => {
  it("parses a CapturedRoom JSON with walls, doors, windows and passages", () => {
    const parsed = parseRoomPlanJson(JSON.stringify(makeRoomJson()));
    expect(parsed.stories).toEqual([{ story: 0, walls: 4, doors: 1, windows: 1, passages: 1 }]);
    expect(parsed.surfaces).toHaveLength(7);
  });

  it("accepts nested 4x4 transform arrays and {x,y,z} dimensions", () => {
    const parsed = parseRoomPlanJson(makeRoomJson({ nestedTransform: true, objectDimensions: true }));
    expect(parsed.stories[0].walls).toBe(4);
    expect(parsed.stories[0].doors).toBe(1);
  });

  it("prefers top-level walls on CapturedStructure without duplicating room copies", () => {
    const base = makeRoomJson();
    const structure = {
      ...base,
      rooms: [
        {
          walls: [
            {
              identifier: "different-room-copy-id",
              dimensions: [4, 2.5, 0],
              transform: makeTransform(0, -1.5, 0),
            },
          ],
        },
      ],
    };
    const parsed = parseRoomPlanJson(structure);
    expect(parsed.stories[0].walls).toBe(4);
  });

  it("falls back to rooms[] when top-level walls are absent and deduplicates identifiers", () => {
    const room = makeRoomJson();
    const parsed = parseRoomPlanJson({
      rooms: [
        { walls: room.walls.slice(0, 2), doors: room.doors },
        { walls: room.walls.slice(1, 4), windows: room.windows },
      ],
    });
    expect(parsed.stories[0]).toEqual({ story: 0, walls: 4, doors: 1, windows: 1, passages: 0 });
  });

  it("uses room geometry when every top-level wall is invalid", () => {
    const room = makeRoomJson();
    const parsed = parseRoomPlanJson({
      walls: [{ ...room.walls[0], transform: [] }, null],
      doors: [{ ...room.doors[0], story: 2 }],
      rooms: [room],
    });
    expect(parsed.surfaces).toEqual(parseRoomPlanJson(room).surfaces);
  });

  it("keeps valid merged walls even when another top-level wall is malformed", () => {
    const room = makeRoomJson();
    const parsed = parseRoomPlanJson({ walls: [null, room.walls[0]], rooms: [room] });
    expect(parsed.surfaces.map((s) => s.id)).toEqual(["w-north"]);
  });

  it("rejects invalid JSON, non-objects and files with no walls", () => {
    expect(() => parseRoomPlanJson("{broken")).toThrow(/not valid JSON/i);
    expect(() => parseRoomPlanJson("[]")).toThrow(/RoomPlan JSON object/i);
    expect(() => parseRoomPlanJson({ walls: [], doors: [] })).toThrow(/No RoomPlan walls/i);
  });

  it("skips surfaces with malformed transforms or degenerate dimensions", () => {
    const room = makeRoomJson();
    const walls: unknown[] = [...room.walls,
      { identifier: "bad-len", dimensions: [0.01, 2.5, 0], transform: makeTransform(0, 0) },
      { identifier: "bad-mat", dimensions: [2, 2.5, 0], transform: [0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] },
      { identifier: "nan-mat", dimensions: [2, 2.5, 0], transform: [NaN, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] },
    ];
    const parsed = parseRoomPlanJson({ ...room, walls });
    expect(parsed.stories[0].walls).toBe(4);
  });
});

describe("buildRoomPlanImport", () => {
  it("maps walls and openings accurately, preserving top-down chirality and default scale", () => {
    const parsed = parseRoomPlanJson(makeRoomJson());
    const res = buildRoomPlanImport(parsed, {
      canvasWidth: 1000,
      canvasHeight: 600,
      idFactory: seqId(),
    });

    expect(res.scale).toBe(ROOMPLAN_DEFAULT_UNITS_PER_METER);
    expect(res.counts).toEqual({ walls: 4, doors: 1, windows: 1, passages: 1 });
    expect(res.curvedWalls).toBe(0);

    // 4 m x 3 m room at 66 units/m => 264 x 198 centered at (500, 300):
    // x in [368, 632], y in [201, 399].
    const north = res.walls[0];
    const south = res.walls[1];
    const east = res.walls[2];
    const west = res.walls[3];
    expect(north.y1).toBeCloseTo(201, 1);
    expect(south.y1).toBeCloseTo(399, 1);
    expect(west.x1).toBeCloseTo(368, 1);
    expect(east.x1).toBeCloseTo(632, 1);

    // Openings snap cleanly onto their host walls.
    const door = res.openings.find((o) => o.type === "door")!;
    const win = res.openings.find((o) => o.type === "window")!;
    const passage = res.openings.find((o) => o.type === "passage")!;
    expect(door.y).toBeCloseTo(south.y1, 1);
    expect(door.x).toBeGreaterThan(500); // +0.4 m East stays right of centre
    expect(door.length).toBeCloseTo(0.9 * 66, 0);
    expect(door.angle).toBe(0);

    expect(win.y).toBeCloseTo(north.y1, 1);
    expect(win.x).toBeLessThan(500); // -0.5 m West stays left of centre
    expect(win.length).toBeCloseTo(1.2 * 66, 0);

    expect(passage.x).toBeCloseTo(east.x1, 1);
    expect(Math.abs(passage.angle)).toBe(90);
  });

  it("snaps openings to the nearest wall when parentIdentifier is absent", () => {
    const parsed = parseRoomPlanJson(makeRoomJson({ includeParentId: false }));
    const res = buildRoomPlanImport(parsed, {
      canvasWidth: 1000,
      canvasHeight: 600,
      idFactory: seqId(),
    });
    const south = res.walls[1];
    const door = res.openings.find((o) => o.type === "door")!;
    expect(door.y).toBeCloseTo(south.y1, 1);
    expect(door.angle).toBe(0);
  });

  it("squares a scan started at an arbitrary heading when alignToAxes is enabled", () => {
    const yawRad = (27 * Math.PI) / 180;
    const parsed = parseRoomPlanJson(makeRoomJson({ yawRad }));

    const aligned = buildRoomPlanImport(parsed, {
      canvasWidth: 1000,
      canvasHeight: 600,
      alignToAxes: true,
      idFactory: seqId(),
    });
    expect(Math.abs(aligned.rotationDeg + 27)).toBeLessThan(0.5);
    for (const w of aligned.walls) {
      const horiz = Math.abs(w.y2 - w.y1) < 0.2;
      const vert = Math.abs(w.x2 - w.x1) < 0.2;
      expect(horiz || vert).toBe(true);
    }

    const unaligned = buildRoomPlanImport(parsed, {
      canvasWidth: 1000,
      canvasHeight: 600,
      alignToAxes: false,
      idFactory: seqId(),
    });
    expect(unaligned.rotationDeg).toBe(0);
    const w0 = unaligned.walls[0];
    expect(Math.abs(w0.y2 - w0.y1)).toBeGreaterThan(20);
  });

  it("welds small LiDAR corner gaps so Plan check reports no near-misses", () => {
    const parsed = parseRoomPlanJson(makeRoomJson({ cornerGapM: 0.03 }));
    const res = buildRoomPlanImport(parsed, {
      canvasWidth: 1000,
      canvasHeight: 600,
      idFactory: seqId(),
    });
    expect(wallFindings(res.walls)).toEqual([]);
  });

  it("scales large plans down to fit within the canvas margin", () => {
    const big = {
      walls: [
        { identifier: "w1", dimensions: [20, 2.6, 0], transform: makeTransform(0, -6, 0) },
        { identifier: "w2", dimensions: [20, 2.6, 0], transform: makeTransform(0, 6, 0) },
        { identifier: "w3", dimensions: [12, 2.6, 0], transform: makeTransform(10, 0, Math.PI / 2) },
        { identifier: "w4", dimensions: [12, 2.6, 0], transform: makeTransform(-10, 0, Math.PI / 2) },
      ],
    };
    const res = buildRoomPlanImport(parseRoomPlanJson(big), {
      canvasWidth: 1000,
      canvasHeight: 600,
      idFactory: seqId(),
    });
    expect(res.scale).toBeLessThan(ROOMPLAN_DEFAULT_UNITS_PER_METER);
    for (const w of res.walls) {
      expect(w.x1).toBeGreaterThanOrEqual(ROOMPLAN_CANVAS_MARGIN - 0.5);
      expect(w.x2).toBeLessThanOrEqual(1000 - ROOMPLAN_CANVAS_MARGIN + 0.5);
      expect(w.y1).toBeGreaterThanOrEqual(ROOMPLAN_CANVAS_MARGIN - 0.5);
      expect(w.y2).toBeLessThanOrEqual(600 - ROOMPLAN_CANVAS_MARGIN + 0.5);
    }
  });

  it("filters multi-story scans by story and counts curved walls", () => {
    const s0 = makeRoomJson({ curvedWall: true });
    const s1 = {
      walls: [
        { identifier: "u1", dimensions: [3, 2.5, 0], transform: makeTransform(0, -1, 0), story: 1 },
        { identifier: "u2", dimensions: [3, 2.5, 0], transform: makeTransform(0, 1, 0), story: 1 },
      ],
      doors: [
        { identifier: "ud1", dimensions: [0.8, 2.0, 0], transform: makeTransform(0, 1, 0), story: 1, parentIdentifier: "u2" },
      ],
    };
    const parsed = parseRoomPlanJson({
      walls: [...s0.walls, ...s1.walls],
      doors: [...s0.doors, ...s1.doors],
      windows: s0.windows,
      openings: s0.openings,
    });
    expect(parsed.stories).toEqual([
      { story: 0, walls: 4, doors: 1, windows: 1, passages: 1 },
      { story: 1, walls: 2, doors: 1, windows: 0, passages: 0 },
    ]);

    const ground = buildRoomPlanImport(parsed, { canvasWidth: 1000, canvasHeight: 600, story: 0 });
    expect(ground.counts).toEqual({ walls: 4, doors: 1, windows: 1, passages: 1 });
    expect(ground.curvedWalls).toBe(1);

    const upper = buildRoomPlanImport(parsed, { canvasWidth: 1000, canvasHeight: 600, story: 1 });
    expect(upper.counts).toEqual({ walls: 2, doors: 1, windows: 0, passages: 0 });
    expect(upper.curvedWalls).toBe(0);
  });

  it("shares scale, rotation and origin across stories of a multi-storey scan", () => {
    // 20 m x 10 m ground floor (scales down below 66 units/m) with a smaller
    // upper floor sitting directly above its east wing, scanned at a 19° heading.
    const yaw = (19 * Math.PI) / 180;
    const rot = (x: number, z: number) => ({
      x: x * Math.cos(yaw) - z * Math.sin(yaw),
      z: x * Math.sin(yaw) + z * Math.cos(yaw),
    });
    const w = (id: string, cx: number, cz: number, len: number, localYaw: number, story: number) => {
      const p = rot(cx, cz);
      return {
        identifier: id,
        dimensions: [len, 2.5, 0],
        transform: makeTransform(p.x, p.z, yaw + localYaw),
        story,
      };
    };
    const parsed = parseRoomPlanJson({
      walls: [
        // Story 0: x in [-10, 10], z in [-5, 5]
        w("g-n", 0, -5, 20, 0, 0),
        w("g-s", 0, 5, 20, 0, 0),
        w("g-e", 10, 0, 10, Math.PI / 2, 0),
        w("g-w", -10, 0, 10, Math.PI / 2, 0),
        // Story 1: x in [4, 10], z in [-5, 1] (shares east wall at x = 10 and north wall at z = -5)
        w("u-n", 7, -5, 6, 0, 1),
        w("u-e", 10, -2, 6, Math.PI / 2, 1),
      ],
    });

    const ground = buildRoomPlanImport(parsed, { canvasWidth: 1000, canvasHeight: 600, story: 0 });
    const upper = buildRoomPlanImport(parsed, { canvasWidth: 1000, canvasHeight: 600, story: 1 });

    expect(upper.scale).toBe(ground.scale);
    expect(upper.rotationDeg).toBe(ground.rotationDeg);
    // Shared north and east exterior walls land on the exact same coordinates.
    expect(upper.walls[0].y1).toBeCloseTo(ground.walls[0].y1, 1);
    expect(upper.walls[1].x1).toBeCloseTo(ground.walls[2].x1, 1);
  });
});
