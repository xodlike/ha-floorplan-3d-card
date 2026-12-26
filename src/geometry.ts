import type {
  DoorConfig,
  EdgeKind,
  EdgeOverrideConfig,
  OpeningConfig,
  Point2D,
  Point3D,
  RoomConfig,
  Segment2D,
  SegmentOverrideConfig,
  ViewConfig,
} from "./types";

export const DEFAULT_VIEW: Required<ViewConfig> = {
  rotation: -9,
  tilt: 46,
  wall_height: 28,
  lower_offset: 46,
};

export interface WallSegment {
  a: Point2D;
  b: Point2D;
  kind: EdgeKind;
  zlo: number;
  zhiBase: number;
  rooms: string[];
}

export interface Projector {
  project: (x: number, y: number, z?: number) => Point3D;
  screen: (x: number, y: number, z?: number) => Point3D;
  width: number;
  height: number;
  scale: number;
  tiltRad: number;
}

const EPS = 1e-6;

function pointKey(p: Point2D): string {
  return `${Math.round(p[0] * 1000) / 1000},${Math.round(p[1] * 1000) / 1000}`;
}

export function polygonCentroid(poly: Point2D[]): Point2D {
  let area = 0;
  let cx = 0;
  let cy = 0;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[(i + 1) % n];
    const f = x0 * y1 - x1 * y0;
    area += f;
    cx += (x0 + x1) * f;
    cy += (y0 + y1) * f;
  }
  area /= 2;
  if (Math.abs(area) < EPS) {
    const sum = poly.reduce((acc, p) => [acc[0] + p[0], acc[1] + p[1]], [0, 0]);
    return [sum[0] / Math.max(1, n), sum[1] / Math.max(1, n)];
  }
  return [cx / (6 * area), cy / (6 * area)];
}

/**
 * Returns parameter t in (0, 1) if point p lies strictly on segment a-b, else null.
 */
export function pointOnSegment(p: Point2D, a: Point2D, b: Point2D): number | null {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lenSq = dx * dx + dy * dy;
  if (lenSq < EPS) return null;
  const cross = dx * (p[1] - a[1]) - dy * (p[0] - a[0]);
  if (Math.abs(cross) > 1e-4 * Math.sqrt(lenSq)) return null;
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq;
  return t > EPS && t < 1 - EPS ? t : null;
}

export function buildWalls(
  rooms: RoomConfig[],
  lowerOffset: number,
  edges: EdgeOverrideConfig[] = [],
  segmentOverrides: SegmentOverrideConfig[] = [],
  doorways: Segment2D[] = [],
  openings: OpeningConfig[] = [],
  doors: DoorConfig[] = [],
): WallSegment[] {
  const pairMap = new Map<string, EdgeKind>();
  for (const e of edges) {
    pairMap.set([...e.rooms].sort().join("|"), e.kind);
  }

  const allVerts: Point2D[] = [];
  for (const r of rooms) {
    for (const p of r.polygon) allVerts.push(p);
  }

  const segMap = new Map<string, { a: Point2D; b: Point2D; rooms: RoomConfig[] }>();
  for (const r of rooms) {
    const n = r.polygon.length;
    for (let i = 0; i < n; i++) {
      const a = r.polygon[i];
      const b = r.polygon[(i + 1) % n];
      const ts = [0, 1];
      for (const v of allVerts) {
        const t = pointOnSegment(v, a, b);
        if (t !== null) ts.push(t);
      }
      ts.sort((x, y) => x - y);
      for (let j = 0; j < ts.length - 1; j++) {
        if (ts[j + 1] - ts[j] < EPS) continue;
        const p: Point2D = [a[0] + (b[0] - a[0]) * ts[j], a[1] + (b[1] - a[1]) * ts[j]];
        const q: Point2D = [
          a[0] + (b[0] - a[0]) * ts[j + 1],
          a[1] + (b[1] - a[1]) * ts[j + 1],
        ];
        const k = [pointKey(p), pointKey(q)].sort().join("|");
        let entry = segMap.get(k);
        if (!entry) {
          entry = { a: p, b: q, rooms: [] };
          segMap.set(k, entry);
        }
        entry.rooms.push(r);
      }
    }
  }

  let walls: WallSegment[] = [];
  for (const seg of segMap.values()) {
    const ids = seg.rooms.map((r) => r.id).sort();
    let kind: EdgeKind = "wall";
    if (ids.length === 2) {
      kind = pairMap.get(ids.join("|")) ?? "wall";
    }
    const mid: Point2D = [(seg.a[0] + seg.b[0]) / 2, (seg.a[1] + seg.b[1]) / 2];
    for (const ov of segmentOverrides) {
      if (pointOnSegment(mid, ov.a, ov.b) !== null) {
        kind = ov.kind;
      }
    }
    const bases = seg.rooms.map((r) => (r.level ?? 0) * lowerOffset);
    const outdoorEdge = seg.rooms.length === 1 && Boolean(seg.rooms[0].outdoor);
    walls.push({
      a: seg.a,
      b: seg.b,
      kind: outdoorEdge ? "rail" : kind,
      zlo: Math.min(...bases),
      zhiBase: Math.max(...bases),
      rooms: ids,
    });
  }

  // Cut out interior doorways, panelled doors, and non-window openings from walls
  const cuts: Segment2D[] = [
    ...doorways,
    ...doors.map((d) => d.segment),
    ...openings.filter((o) => o.kind !== "window").map((o) => o.segment),
  ];

  for (const [da, db] of cuts) {
    const next: WallSegment[] = [];
    for (const w of walls) {
      const ta = pointOnSegment(da, w.a, w.b);
      const tb = pointOnSegment(db, w.a, w.b);
      if (ta === null || tb === null) {
        next.push(w);
        continue;
      }
      const t0 = Math.min(ta, tb);
      const t1 = Math.max(ta, tb);
      const lerp = (t: number): Point2D => [
        w.a[0] + (w.b[0] - w.a[0]) * t,
        w.a[1] + (w.b[1] - w.a[1]) * t,
      ];
      next.push({ ...w, b: lerp(t0) });
      next.push({ ...w, a: lerp(t1) });
    }
    walls = next;
  }

  return walls;
}

export function createProjector(
  rooms: RoomConfig[],
  view: ViewConfig = {},
  targetWidth = 388,
  pad = 6,
): Projector {
  const rotation = view.rotation ?? DEFAULT_VIEW.rotation;
  const tilt = view.tilt ?? DEFAULT_VIEW.tilt;
  const wallHeight = view.wall_height ?? DEFAULT_VIEW.wall_height;
  const lowerOffset = view.lower_offset ?? DEFAULT_VIEW.lower_offset;

  // Compute plan center from all room vertices
  let sx = 0;
  let sy = 0;
  let count = 0;
  for (const r of rooms) {
    for (const p of r.polygon) {
      sx += p[0];
      sy += p[1];
      count++;
    }
  }
  const cx = count > 0 ? sx / count : 0;
  const cy = count > 0 ? sy / count : 0;

  const th = (rotation * Math.PI) / 180;
  const ph = (tilt * Math.PI) / 180;
  const c = Math.cos(th);
  const s = Math.sin(th);
  const ct = Math.cos(ph);
  const sp = Math.sin(ph);

  const project = (x: number, y: number, z = 0): Point3D => {
    const dx = x - cx;
    const dy = y - cy;
    const rx = dx * c - dy * s;
    const ry = dx * s + dy * c;
    return [rx, ry * ct - z * sp, ry * sp + z * ct];
  };

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const r of rooms) {
    const zb = (r.level ?? 0) * lowerOffset;
    for (const p of r.polygon) {
      for (const z of [zb, zb + wallHeight]) {
        const q = project(p[0], p[1], z);
        if (q[0] < minX) minX = q[0];
        if (q[0] > maxX) maxX = q[0];
        if (q[1] < minY) minY = q[1];
        if (q[1] > maxY) maxY = q[1];
      }
    }
  }

  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const scale = targetWidth / spanX;

  const screen = (x: number, y: number, z = 0): Point3D => {
    const q = project(x, y, z);
    return [(q[0] - minX) * scale + pad, (q[1] - minY) * scale + pad, q[2]];
  };

  return {
    project,
    screen,
    width: targetWidth + pad * 2,
    height: spanY * scale + pad * 2 + 4,
    scale,
    tiltRad: ph,
  };
}
