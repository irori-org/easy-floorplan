/** Work in plan coordinates so turning the view never changes the roof joints. */
type Point = { x: number; y: number; z: number };
type Plane = (p: Point) => number;
const EPS = 1e-7;

export function hipRoof(id: string, x0: number, y0: number, x1: number, y1: number,
  eaves: number, rise: number, horizontal: boolean) {
  const x = (x0 + x1) / 2, y = (y0 + y1) / 2;
  const inset = Math.min(x - x0, y - y0);
  const dx = horizontal ? inset : x - x0;
  const dy = horizontal ? y - y0 : inset;
  const [nw, ne, se, sw] = [
    { x: x0, y: y0, z: eaves }, { x: x1, y: y0, z: eaves },
    { x: x1, y: y1, z: eaves }, { x: x0, y: y1, z: eaves },
  ];
  const peak = eaves + rise;
  const a = { x: x0 + dx, y: y0 + dy, z: peak };
  const b = { x: x1 - dx, y: y1 - dy, z: peak };
  const faces = horizontal
    ? [[nw, ne, b, a], [ne, se, b], [se, sw, a, b], [sw, nw, a]]
    : [[nw, ne, a], [ne, se, b, a], [se, sw, b], [sw, nw, a, b]];
  // A hip's surface is the minimum of these four planes. The volume under
  // all four is convex, including when a short ridge shrinks to a point.
  const planes: Plane[] = [
    p => eaves + rise * (p.y - y0) / dy,
    p => eaves + rise * (x1 - p.x) / dx,
    p => eaves + rise * (y1 - p.y) / dy,
    p => eaves + rise * (p.x - x0) / dx,
  ];
  if (a.x === b.x && a.y === b.y) {
    for (const face of faces) if (face.length === 4) face.pop();
  }
  return { id, x0, y0, x1, y1, eaves, rise, faces, planes };
}

type Hip = ReturnType<typeof hipRoof>;

function split(face: Point[], plane: Plane) {
  const above: Point[] = [], below: Point[] = [];
  let a = face[face.length - 1]!;
  let da = a.z - plane(a);
  for (const b of face) {
    const db = b.z - plane(b);
    if ((da > EPS && db < -EPS) || (da < -EPS && db > EPS)) {
      const t = da / (da - db);
      const cut = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), z: a.z + t * (b.z - a.z) };
      above.push(cut);
      below.push(cut);
    }
    if (db >= -EPS) above.push(b);
    if (db <= EPS) below.push(b);
    a = b;
    da = db;
  }
  return { above, below };
}

// Keep the part above each plane, passing only the remainder to the next
// plane. If nothing is buried, keep the original polygon without extra seams.
function trim(face: Point[], other: Hip, keepShared: boolean): Point[][] {
  let rest = face;
  const visible: Point[][] = [];
  for (const plane of other.planes) {
    const { above, below } = split(rest, plane);
    if (below.length < 3) return [face];
    if (rest.every(p => Math.abs(p.z - plane(p)) <= EPS)) {
      if (keepShared) return [face];
    } else if (above.length >= 3) visible.push(above);
    rest = below;
  }
  return visible;
}

export function visibleHipFaces(roof: Hip, roofs: Hip[]) {
  const adjacent = roofs.filter(r => r !== roof && roof.rise > 0 && r.rise > 0 &&
    r.eaves === roof.eaves && r.x0 < roof.x1 && r.x1 > roof.x0 && r.y0 < roof.y1 && r.y1 > roof.y0);
  let faces = roof.faces;
  for (const other of adjacent) {
    // Use list order to break ties when copied YAML repeats or omits ids.
    const keepShared = (roof.id ?? "") === (other.id ?? "")
      ? roofs.indexOf(roof) < roofs.indexOf(other)
      : (roof.id ?? "") < (other.id ?? "");
    faces = faces.flatMap(face => trim(face, other, keepShared));
  }
  return faces.map(vertices => {
    // Split edges can extend beyond the actual intersection. Only outline
    // the original hips and eaves or a segment shared by both surfaces.
    if (!adjacent.length) return { vertices };
    const edges: number[] = [];
    for (let i = 0; i < vertices.length; i++) {
      const a = vertices[i]!, b = vertices[(i + 1) % vertices.length]!;
      const onEdge = (plane: Plane) =>
        Math.abs(plane(a) - a.z) <= EPS && Math.abs(plane(b) - b.z) <= EPS;
      const eave = a.z === roof.eaves && b.z === roof.eaves;
      const hip = roof.planes.filter(onEdge).length > 1;
      let continuous = false, valley = false;
      for (const other of adjacent) {
        if (!other.planes.every(plane => plane(a) >= a.z - EPS && plane(b) >= b.z - EPS)) continue;
        const active = other.planes.filter(onEdge);
        if (!active.length) continue;
        // A coplanar patch cannot form a valley. If the edge lies inside
        // a single slope it also hides the old hip, unlike a shared ridge.
        if (active.some(plane => vertices.every(p => Math.abs(plane(p) - p.z) <= EPS))) {
          if (active.length === 1) continuous = true;
        } else if (active.some(plane => vertices.some(p => p.z > plane(p) + EPS))) {
          valley = true;
        }
      }
      if (eave || (hip && !continuous) || valley) edges.push(i);
    }
    return { vertices, edges };
  });
}
