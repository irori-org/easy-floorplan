/**
 * Apple RoomPlan JSON importer (issue #419).
 *
 * Parses Apple's `CapturedRoom` and `CapturedStructure` JSON exports directly
 * in the browser and converts their walls, doors, windows and wall openings
 * into editable Easy Floorplan elements on the active floor.
 *
 * Coordinate mapping: ARKit / RoomPlan is right-handed with +X right, +Y up
 * and +Z toward the viewer. Looking straight down from +Y onto the horizontal
 * XZ plane gives +X right and +Z down — the same handedness as SVG canvas
 * coordinates (x right, y down), so `(x, y) = (worldX, worldZ)` preserves room
 * chirality without mirroring.
 *
 * Pure geometry and parsing live here with no DOM dependency so every step can
 * be unit-tested cleanly.
 */

import { snapToWall } from "./render";
import { uid, type Opening, type Wall } from "./types";

/**
 * Default scale when a scan fits easily on the canvas. An ordinary 0.9 m door
 * lands at ~60 canvas units, matching the editor's default opening size.
 */
export const ROOMPLAN_DEFAULT_UNITS_PER_METER = 66;

/** Margin kept around the imported plan when auto-fitting to the canvas. */
export const ROOMPLAN_CANVAS_MARGIN = 40;

/** Upper bound on accepted JSON file size in the editor file picker. */
export const ROOMPLAN_MAX_FILE_BYTES = 20 * 1024 * 1024;

/** Minimum accepted surface length in metres (filters degenerate fragments). */
const MIN_SURFACE_LENGTH_M = 0.05;

/**
 * Maximum corner gap (in metres) closed by the post-parse corner weld. Small
 * enough to close typical LiDAR endpoint noise without bridging real doorways.
 */
const CORNER_SNAP_M = 0.08;

/** Maximum intersection projection reach (in metres) for non-parallel corners. */
const CORNER_INTERSECT_REACH_M = 0.14;

/** Minimum sine of angle between walls treated as a corner rather than collinear. */
const CORNER_MIN_SIN = Math.sin((15 * Math.PI) / 180);

/** Minimum opening length in canvas units. */
const MIN_OPENING_LENGTH = 4;

export type RoomPlanSurfaceKind = "wall" | "door" | "window" | "passage";

export interface RoomPlanRawSurface {
  id: string;
  kind: RoomPlanSurfaceKind;
  /** World-space horizontal centre in metres (ARKit X, Z). */
  cx: number;
  cz: number;
  /** Unit horizontal direction along the surface's local X axis (width). */
  dx: number;
  dz: number;
  /** Width along local X in metres. */
  length: number;
  /** Floor/story index from the scan (defaults to 0 when omitted). */
  story: number;
  /** Host wall identifier on iOS 17+ scans, if present. */
  parentId?: string;
  /** True when RoomPlan flagged the wall as curved (imported as a chord). */
  curved?: boolean;
}

export interface RoomPlanStorySummary {
  story: number;
  walls: number;
  doors: number;
  windows: number;
  passages: number;
}

export interface ParsedRoomPlan {
  surfaces: readonly RoomPlanRawSurface[];
  stories: readonly RoomPlanStorySummary[];
}

export interface RoomPlanImportOptions {
  canvasWidth: number;
  canvasHeight: number;
  /** When set, import only elements tagged with this RoomPlan story index. */
  story?: number;
  /** Explicit canvas units per metre; when omitted, fits the canvas up to default scale. */
  unitsPerMeter?: number;
  /** Rotate the scan so its dominant wall direction sits square to the axes (default true). */
  alignToAxes?: boolean;
  /** Weld near-touching wall corners within LiDAR noise tolerance (default true). */
  snapCorners?: boolean;
  /** Optional ID generator for deterministic tests. */
  idFactory?: (prefix: string) => string;
}

export interface RoomPlanImportResult {
  walls: Wall[];
  openings: Opening[];
  /** Canvas units per metre used for the import. */
  scale: number;
  /** Rotation applied in degrees to square the scan with the axes. */
  rotationDeg: number;
  counts: {
    walls: number;
    doors: number;
    windows: number;
    passages: number;
  };
  /** Count of curved walls approximated as straight wall segments. */
  curvedWalls: number;
}

interface Pt {
  x: number;
  y: number;
}

interface MetricWall {
  sourceId: string;
  p1: Pt;
  p2: Pt;
  curved: boolean;
}

function round1(v: number): number {
  const r = Math.round(v * 10) / 10;
  return Object.is(r, -0) ? 0 : r;
}

function normalizeAngle(deg: number): number {
  let a = deg % 360;
  if (a <= -180) a += 360;
  if (a > 180) a -= 360;
  return round1(a);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Extract a flat 16-number column-major transform matrix from either Swift's
 * standard 16-element array or a 4x4 array of column vectors.
 */
function parseTransform(raw: unknown): readonly number[] | null {
  if (!Array.isArray(raw)) return null;
  let flat: number[];
  if (raw.length === 16) {
    flat = raw as number[];
  } else if (raw.length === 4 && raw.every((col) => Array.isArray(col) && col.length === 4)) {
    flat = (raw as number[][]).flat();
  } else {
    return null;
  }
  for (let i = 0; i < 16; i++) {
    if (typeof flat[i] !== "number" || !Number.isFinite(flat[i])) return null;
  }
  return flat;
}

/** Extract surface length (local X extent in metres) from `[w, h, d]` or `{ x, y, z }`. */
function parseLength(raw: unknown): number | null {
  let w: unknown;
  if (Array.isArray(raw) && raw.length >= 1) {
    w = raw[0];
  } else if (isRecord(raw)) {
    w = raw.x;
  }
  if (typeof w !== "number" || !Number.isFinite(w) || w < MIN_SURFACE_LENGTH_M) return null;
  return w;
}

function parseSurface(
  raw: unknown,
  kind: RoomPlanSurfaceKind,
  fallbackId: string
): RoomPlanRawSurface | null {
  if (!isRecord(raw)) return null;
  const m = parseTransform(raw.transform);
  const length = parseLength(raw.dimensions);
  if (!m || length === null) return null;
  // Column 0 holds the surface's local X axis (along its width); column 3 is translation.
  const rawDx = m[0];
  const rawDz = m[2];
  const h = Math.hypot(rawDx, rawDz);
  if (h < 1e-4) return null;
  const id = typeof raw.identifier === "string" && raw.identifier ? raw.identifier : fallbackId;
  const story = typeof raw.story === "number" && Number.isInteger(raw.story) ? raw.story : 0;
  const parentId = typeof raw.parentIdentifier === "string" && raw.parentIdentifier
    ? raw.parentIdentifier
    : undefined;
  const curved = kind === "wall" && raw.curve != null;
  return {
    id,
    kind,
    cx: m[12],
    cz: m[14],
    dx: rawDx / h,
    dz: rawDz / h,
    length,
    story,
    ...(parentId ? { parentId } : {}),
    ...(curved ? { curved: true } : {}),
  };
}

function collectFromContainer(
  container: Record<string, unknown>,
  out: RoomPlanRawSurface[],
  seenIds: Set<string>,
  prefix: string
): void {
  const groups: readonly [string, RoomPlanSurfaceKind][] = [
    ["walls", "wall"],
    ["doors", "door"],
    ["windows", "window"],
    ["openings", "passage"],
  ];
  for (const [key, kind] of groups) {
    const arr = container[key];
    if (!Array.isArray(arr)) continue;
    arr.forEach((item, index) => {
      const parsed = parseSurface(item, kind, `${prefix}-${kind}-${index}`);
      if (!parsed) return;
      const dedupeKey = `${kind}:${parsed.id}`;
      if (seenIds.has(dedupeKey)) return;
      seenIds.add(dedupeKey);
      out.push(parsed);
    });
  }
}

/**
 * Parse an Apple RoomPlan JSON string or object (`CapturedRoom` or
 * `CapturedStructure`) into normalized metric surfaces and per-story counts.
 */
export function parseRoomPlanJson(input: string | unknown): ParsedRoomPlan {
  let data: unknown = input;
  if (typeof input === "string") {
    try {
      data = JSON.parse(input);
    } catch {
      throw new Error("This file is not valid JSON.");
    }
  }
  if (!isRecord(data)) {
    throw new Error("Expected a RoomPlan JSON object.");
  }

  const surfaces: RoomPlanRawSurface[] = [];
  const seenIds = new Set<string>();

  // CapturedStructure carries merged structure-level arrays alongside per-room
  // copies in `rooms`. Prefer top-level arrays when they contain walls so we
  // do not duplicate geometry across rooms.
  const hasTopLevelWalls = Array.isArray(data.walls) && data.walls.length > 0;
  if (hasTopLevelWalls) {
    collectFromContainer(data, surfaces, seenIds, "top");
  } else if (Array.isArray(data.rooms)) {
    data.rooms.forEach((room, i) => {
      if (isRecord(room)) collectFromContainer(room, surfaces, seenIds, `room-${i}`);
    });
  } else {
    collectFromContainer(data, surfaces, seenIds, "top");
  }

  const wallCount = surfaces.filter((s) => s.kind === "wall").length;
  if (wallCount === 0) {
    throw new Error("No RoomPlan walls found in this JSON file.");
  }

  const byStory = new Map<number, RoomPlanStorySummary>();
  for (const s of surfaces) {
    let entry = byStory.get(s.story);
    if (!entry) {
      entry = { story: s.story, walls: 0, doors: 0, windows: 0, passages: 0 };
      byStory.set(s.story, entry);
    }
    if (s.kind === "wall") entry.walls++;
    else if (s.kind === "door") entry.doors++;
    else if (s.kind === "window") entry.windows++;
    else entry.passages++;
  }

  const stories = [...byStory.values()].sort((a, b) => a.story - b.story);
  return { surfaces, stories };
}

/** Dominant wall angle modulo 90°, weighted by wall length (radians). */
function dominantAxisOffset(walls: readonly RoomPlanRawSurface[]): number {
  let sinSum = 0;
  let cosSum = 0;
  let total = 0;
  for (const w of walls) {
    const theta = Math.atan2(w.dz, w.dx);
    sinSum += w.length * Math.sin(4 * theta);
    cosSum += w.length * Math.cos(4 * theta);
    total += w.length;
  }
  if (!(total > 0)) return 0;
  const coherence = Math.hypot(sinSum, cosSum) / total;
  if (coherence < 0.25) return 0;
  const phi = Math.atan2(sinSum, cosSum) / 4;
  return Math.abs(phi) < 1e-4 ? 0 : phi;
}

function rotatePoint(x: number, y: number, cos: number, sin: number): Pt {
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

function distPt(a: Pt, b: Pt): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Closest point on segment AB to P, and distance. */
function projectOnSegment(p: Pt, a: Pt, b: Pt): { point: Pt; dist: number; t: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return { point: a, dist: distPt(p, a), t: 0 };
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  const point = { x: a.x + dx * t, y: a.y + dy * t };
  return { point, dist: distPt(p, point), t };
}

/** Intersection of infinite lines through AB and CD, or null when nearly parallel. */
function lineIntersection(a: Pt, b: Pt, c: Pt, d: Pt): Pt | null {
  const r = { x: b.x - a.x, y: b.y - a.y };
  const s = { x: d.x - c.x, y: d.y - c.y };
  const lr = Math.hypot(r.x, r.y);
  const ls = Math.hypot(s.x, s.y);
  if (lr < 1e-6 || ls < 1e-6) return null;
  const denom = r.x * s.y - r.y * s.x;
  if (Math.abs(denom) / (lr * ls) < CORNER_MIN_SIN) return null;
  const t = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / denom;
  return { x: a.x + t * r.x, y: a.y + t * r.y };
}

/**
 * Close small LiDAR corner gaps in metric space without bending walls:
 * - non-parallel walls whose ends nearly meet snap to their line intersection;
 * - nearly coinciding endpoints on collinear segments snap to their midpoint.
 */
function weldMetricCorners(walls: MetricWall[]): MetricWall[] {
  const next = walls.map((w) => ({ ...w, p1: { ...w.p1 }, p2: { ...w.p2 } }));
  const getEnd = (w: MetricWall, end: 0 | 1): Pt => (end === 0 ? w.p1 : w.p2);
  const setEnd = (w: MetricWall, end: 0 | 1, p: Pt): void => {
    if (end === 0) w.p1 = p;
    else w.p2 = p;
  };

  for (let i = 0; i < next.length; i++) {
    const a = next[i];
    for (const endA of [0, 1] as const) {
      const pa = getEnd(a, endA);
      let bestTarget: Pt | null = null;
      let bestDist = CORNER_SNAP_M;
      let partner: { wall: MetricWall; end: 0 | 1 } | null = null;

      for (let j = 0; j < next.length; j++) {
        if (i === j) continue;
        const b = next[j];
        const proj = projectOnSegment(pa, b.p1, b.p2);
        if (proj.dist > CORNER_SNAP_M) continue;

        const inter = lineIntersection(a.p1, a.p2, b.p1, b.p2);
        if (inter) {
          const distToInter = distPt(pa, inter);
          const interToB = projectOnSegment(inter, b.p1, b.p2).dist;
          if (distToInter <= CORNER_INTERSECT_REACH_M && interToB <= CORNER_INTERSECT_REACH_M && proj.dist < bestDist) {
            bestDist = proj.dist;
            bestTarget = inter;
            // If one of B's endpoints is also right at this corner, pull it to
            // the same intersection so both walls share the exact vertex.
            const d0 = distPt(b.p1, inter);
            const d1 = distPt(b.p2, inter);
            if (d0 <= CORNER_INTERSECT_REACH_M && d0 <= d1) {
              partner = { wall: b, end: 0 };
            } else if (d1 <= CORNER_INTERSECT_REACH_M) {
              partner = { wall: b, end: 1 };
            } else {
              partner = null;
            }
          }
        } else {
          // Collinear walls stopping slightly short of each other: snap to midpoint.
          const d0 = distPt(pa, b.p1);
          const d1 = distPt(pa, b.p2);
          const nearEnd: 0 | 1 = d0 <= d1 ? 0 : 1;
          const d = Math.min(d0, d1);
          if (d < bestDist) {
            const pb = getEnd(b, nearEnd);
            bestDist = d;
            bestTarget = { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 };
            partner = { wall: b, end: nearEnd };
          }
        }
      }

      if (bestTarget) {
        setEnd(a, endA, bestTarget);
        if (partner) setEnd(partner.wall, partner.end, bestTarget);
      }
    }
  }

  return next.filter((w) => distPt(w.p1, w.p2) >= MIN_SURFACE_LENGTH_M);
}

/**
 * Convert a parsed RoomPlan scan into scaled, centered Easy Floorplan walls
 * and openings for the target canvas size.
 */
export function buildRoomPlanImport(
  parsed: ParsedRoomPlan,
  options: RoomPlanImportOptions
): RoomPlanImportResult {
  const selected = options.story === undefined
    ? parsed.surfaces
    : parsed.surfaces.filter((s) => s.story === options.story);

  const allRawWalls = parsed.surfaces.filter((s) => s.kind === "wall");
  const rawWalls = selected.filter((s) => s.kind === "wall");
  const rawOpenings = selected.filter((s) => s.kind !== "wall");
  if (rawWalls.length === 0) {
    throw new Error("No walls found on the selected story.");
  }

  // Use every wall in the scan for axis alignment and framing so stories
  // imported separately from a multi-storey file share scale, rotation and
  // origin, keeping upper floors aligned directly over lower ones.
  const align = options.alignToAxes !== false;
  const phi = align ? dominantAxisOffset(allRawWalls) : 0;
  const cos = Math.cos(-phi);
  const sin = Math.sin(-phi);

  const wallEndpoints = (w: RoomPlanRawSurface): [Pt, Pt] => {
    const half = w.length / 2;
    return [
      rotatePoint(w.cx - w.dx * half, w.cz - w.dz * half, cos, sin),
      rotatePoint(w.cx + w.dx * half, w.cz + w.dz * half, cos, sin),
    ];
  };

  let metricWalls: MetricWall[] = rawWalls.map((w) => {
    const [p1, p2] = wallEndpoints(w);
    return { sourceId: w.id, p1, p2, curved: Boolean(w.curved) };
  });

  if (options.snapCorners !== false) {
    metricWalls = weldMetricCorners(metricWalls);
  }
  if (metricWalls.length === 0) {
    throw new Error("No usable walls remained after parsing the scan.");
  }

  const rotatedOpenings = rawOpenings.map((o) => {
    const center = rotatePoint(o.cx, o.cz, cos, sin);
    const dir = rotatePoint(o.dx, o.dz, cos, sin);
    return { ...o, center, dir };
  });

  // Compute metric bounds across all stories' walls so noisy pre-snap opening
  // centers do not shift the plan and multi-storey imports share one frame.
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const expand = (p: Pt) => {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  };
  const frameWalls = parsed.stories.length > 1
    ? allRawWalls.map((w) => wallEndpoints(w))
    : metricWalls.map((w): [Pt, Pt] => [w.p1, w.p2]);
  for (const [p1, p2] of frameWalls) {
    expand(p1);
    expand(p2);
  }

  const canvasW = options.canvasWidth > 0 ? options.canvasWidth : 1000;
  const canvasH = options.canvasHeight > 0 ? options.canvasHeight : 600;
  const spanX = Math.max(maxX - minX, 0.1);
  const spanY = Math.max(maxY - minY, 0.1);
  const availW = Math.max(canvasW - 2 * ROOMPLAN_CANVAS_MARGIN, canvasW * 0.5);
  const availH = Math.max(canvasH - 2 * ROOMPLAN_CANVAS_MARGIN, canvasH * 0.5);

  const explicitScale = options.unitsPerMeter;
  const scale = explicitScale && Number.isFinite(explicitScale) && explicitScale > 0
    ? explicitScale
    : Math.min(ROOMPLAN_DEFAULT_UNITS_PER_METER, availW / spanX, availH / spanY);

  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;
  const toCanvas = (p: Pt): Pt => ({
    x: round1(canvasW / 2 + (p.x - midX) * scale),
    y: round1(canvasH / 2 + (p.y - midY) * scale),
  });

  const makeId = options.idFactory ?? uid;
  const wallsBySourceId = new Map<string, Wall>();
  const walls: Wall[] = [];
  let curvedWalls = 0;

  for (const mw of metricWalls) {
    const p1 = toCanvas(mw.p1);
    const p2 = toCanvas(mw.p2);
    if (p1.x === p2.x && p1.y === p2.y) continue;
    const wall: Wall = {
      id: makeId("wall"),
      x1: p1.x,
      y1: p1.y,
      x2: p2.x,
      y2: p2.y,
    };
    walls.push(wall);
    wallsBySourceId.set(mw.sourceId, wall);
    if (mw.curved) curvedWalls++;
  }

  const snapThreshold = Math.max(12, 0.35 * scale);
  const openings: Opening[] = [];
  const counts = { walls: walls.length, doors: 0, windows: 0, passages: 0 };

  for (const o of rotatedOpenings) {
    const c = toCanvas(o.center);
    const parentWall = o.parentId ? wallsBySourceId.get(o.parentId) : undefined;
    const snapped = parentWall
      ? snapToWall(c.x, c.y, [parentWall], Infinity)
      : snapToWall(c.x, c.y, walls, snapThreshold);
    const x = round1(snapped?.x ?? c.x);
    const y = round1(snapped?.y ?? c.y);
    const rawAngle = snapped?.angle ?? (Math.atan2(o.dir.y, o.dir.x) * 180) / Math.PI;
    const length = round1(Math.max(MIN_OPENING_LENGTH, o.length * scale));
    const type = o.kind as "door" | "window" | "passage";
    openings.push({
      id: makeId(type),
      type,
      x,
      y,
      length,
      angle: normalizeAngle(rawAngle),
    });
    if (type === "door") counts.doors++;
    else if (type === "window") counts.windows++;
    else counts.passages++;
  }

  return {
    walls,
    openings,
    scale: round1(scale),
    rotationDeg: normalizeAngle((-phi * 180) / Math.PI),
    counts,
    curvedWalls,
  };
}
