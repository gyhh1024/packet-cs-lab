import type { Bit, CircuitNode, CircuitWire, WirePoint } from './engine';
import { getPinPosition } from './engine';

const STUB = 14;

/** Convert a polyline of orthogonal points into a crisp PCB SVG path with subtle rounded corners. */
export function pointsToRoundedPath(pts: WirePoint[], radius = 4): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  // Remove consecutive duplicates
  const clean: WirePoint[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const prev = clean[clean.length - 1];
    if (Math.hypot(pts[i].x - prev.x, pts[i].y - prev.y) > 0.5) {
      clean.push(pts[i]);
    }
  }
  if (clean.length < 2) return `M ${clean[0].x} ${clean[0].y}`;

  let d = `M ${clean[0].x} ${clean[0].y}`;
  for (let i = 1; i < clean.length - 1; i++) {
    const p0 = clean[i - 1];
    const p1 = clean[i];
    const p2 = clean[i + 1];
    const dx1 = p1.x - p0.x;
    const dy1 = p1.y - p0.y;
    const dx2 = p2.x - p1.x;
    const dy2 = p2.y - p1.y;
    const l1 = Math.hypot(dx1, dy1);
    const l2 = Math.hypot(dx2, dy2);
    const r = Math.min(radius, l1 / 2, l2 / 2);
    if (r < 1) {
      d += ` L ${p1.x} ${p1.y}`;
      continue;
    }
    const ax = p1.x - (dx1 / l1) * r;
    const ay = p1.y - (dy1 / l1) * r;
    const bx = p1.x + (dx2 / l2) * r;
    const by = p1.y + (dy2 / l2) * r;
    d += ` L ${ax} ${ay} Q ${p1.x} ${p1.y} ${bx} ${by}`;
  }
  const last = clean[clean.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

/** Orthogonal Manhattan routing points for a real circuit PCB wire. */
export function buildOrthogonalPoints(
  p1: WirePoint,
  p2: WirePoint,
  waypoints?: WirePoint[],
  laneOffset = 0
): WirePoint[] {
  // Manual schematic waypoints: strictly H→V orthogonal legs between every consecutive pair!
  if (waypoints && waypoints.length > 0) {
    const pts: WirePoint[] = [p1];
    let cur = p1;
    for (const wp of waypoints) {
      if (Math.abs(wp.x - cur.x) > 0.5 && Math.abs(wp.y - cur.y) > 0.5) {
        pts.push({ x: wp.x, y: cur.y });
      }
      pts.push(wp);
      cur = wp;
    }
    if (Math.abs(p2.x - cur.x) > 0.5 && Math.abs(p2.y - cur.y) > 0.5) {
      pts.push({ x: cur.x, y: p2.y });
    }
    pts.push(p2);
    return pts;
  }

  // Straight horizontal trace!
  if (Math.abs(p1.y - p2.y) < 1 && p2.x >= p1.x) {
    return [p1, p2];
  }

  // Forward orthogonal H → V → H trace (with deterministic bus lane staggering!)
  if (p2.x >= p1.x + STUB * 2) {
    const midX = Math.round(((p1.x + p2.x) / 2 + laneOffset) / 10) * 10;
    const clampedX = Math.max(p1.x + STUB, Math.min(p2.x - STUB, midX));
    return [
      p1,
      { x: clampedX, y: p1.y },
      { x: clampedX, y: p2.y },
      p2,
    ];
  }

  // Backward / Feedback loop: crisp rectangular bus routing ABOVE both pins!
  const exitX = p1.x + STUB + 6;
  const enterX = p2.x - STUB - 6;
  const topY = Math.max(16, Math.min(p1.y, p2.y) - 46 - Math.abs(laneOffset) * 0.5);
  return [
    p1,
    { x: exitX, y: p1.y },
    { x: exitX, y: topY },
    { x: enterX, y: topY },
    { x: enterX, y: p2.y },
    p2,
  ];
}

export interface JunctionDot {
  x: number;
  y: number;
  val: Bit | null;
}

/**
 * Compute electrical junction dots (●) wherever 2+ wires fan out from the same output pin
 * and share a common orthogonal trunk vertex!
 */
export function computeJunctionDots(
  wires: CircuitWire[],
  nodeMap: Map<string, CircuitNode>,
  wireValues: Record<string, Bit | null>,
  laneMap: Map<string, number>
): JunctionDot[] {
  const bySource = new Map<string, { w: CircuitWire; pts: WirePoint[] }[]>();
  for (const w of wires) {
    const fn = nodeMap.get(w.fromNodeId);
    const tn = nodeMap.get(w.toNodeId);
    if (!fn || !tn) continue;
    const p1 = getPinPosition(fn, 'out', w.fromPinIndex);
    const p2 = getPinPosition(tn, 'in', w.toPinIndex);
    const pts = buildOrthogonalPoints(p1, p2, w.waypoints, laneMap.get(w.id) ?? 0);
    const key = `${w.fromNodeId}:${w.fromPinIndex}`;
    const list = bySource.get(key) ?? [];
    list.push({ w, pts });
    bySource.set(key, list);
  }

  const dots: JunctionDot[] = [];
  const seen = new Set<string>();
  const addDot = (x: number, y: number, val: Bit | null) => {
    const k = `${Math.round(x)},${Math.round(y)}`;
    if (seen.has(k)) return;
    seen.add(k);
    dots.push({ x, y, val });
  };

  for (const group of bySource.values()) {
    if (group.length < 2) continue;
    // Mark shared branch vertices (where 2+ wires split off a common trunk)
    const vertexCounts = new Map<string, { x: number; y: number; n: number; val: Bit | null }>();
    for (const item of group) {
      for (const pt of item.pts.slice(1, -1)) {
        const k = `${Math.round(pt.x)},${Math.round(pt.y)}`;
        const prev = vertexCounts.get(k);
        if (prev) prev.n += 1;
        else vertexCounts.set(k, { x: pt.x, y: pt.y, n: 1, val: wireValues[item.w.id] ?? null });
      }
    }
    let addedShared = false;
    for (const v of vertexCounts.values()) {
      if (v.n >= 2) {
        addDot(v.x, v.y, v.val);
        addedShared = true;
      }
    }
    if (!addedShared) {
      const first = group[0];
      const startPt = first.pts[0];
      addDot(startPt.x, startPt.y, wireValues[first.w.id] ?? null);
    }
  }
  return dots;
}

/** Stagger vertical bus channels deterministically so adjacent auto-routed wires don't overlap. */
export function assignWireLanes(wires: CircuitWire[]): Map<string, number> {
  const byBucket = new Map<string, CircuitWire[]>();
  for (const w of wires) {
    if (w.waypoints && w.waypoints.length > 0) continue;
    const key = w.fromNodeId + ':' + w.fromPinIndex;
    const list = byBucket.get(key) ?? [];
    list.push(w);
    byBucket.set(key, list);
  }
  const laneMap = new Map<string, number>();
  // Spread independent source nets slightly so crossings stay crisp & readable
  const sourceOrder = [...new Set(wires.map((w) => `${w.fromNodeId}:${w.fromPinIndex}`))];
  sourceOrder.forEach((srcKey, idx) => {
    const offset = ((idx % 5) - 2) * 10;
    const list = byBucket.get(srcKey) ?? [];
    for (const w of list) laneMap.set(w.id, offset);
  });
  return laneMap;
}
