/**
 * Electrical geometry of the atlas ventricles: which wall segment every vertex
 * belongs to, where each source site sits, and how far activation must travel
 * through myocardium from each site to every vertex.
 *
 * Distances run over a graph of the wall surfaces plus through-wall links
 * (endocardium ↔ epicardium, LV septum ↔ RV septum), so a wave never takes a
 * shortcut across a blood pool. Shortest paths by Dijkstra.
 */
import type { Atlas } from "./atlas";
import { ANTERIOR, add, centroid, cross, dot, lvFrame, normalize, scale, sub, vertex, type Vec3 } from "./anatomy";
import { lvShareField } from "./fields";
import type { ConductionPattern } from "../sim/conduction";
import { SEGMENTS, SOURCE_SITES, type SegmentTable, type SourceSite } from "../sim/segments";

export interface ConductionGeometry {
  /** Segment id (1–21) of every vertex; 0 = unassigned. */
  segmentOf: Int8Array;
  /** Per-vertex share of wall area (a third of each adjacent triangle), mm². */
  vertexArea: Float64Array;
  sourceVertex: Record<SourceSite, number>;
  /** Myocardial path length (mm) from each source to every vertex. */
  distance: Record<SourceSite, Float32Array>;
  /** The per-segment summary the simulation uses. */
  table: SegmentTable;
}

/** Longest through-wall link (mm): thicker than any wall, shorter than any cavity. */
const THROUGH_WALL_MM = 16;

/** Segment id (1–21) of every vertex: AHA 17 LV segments by height and angle, RV free wall 18–21. */
export function assignSegments(atlas: Atlas, positions: Float32Array): Int8Array {
  const n = atlas.nVertices;
  const frame = lvFrame(atlas, positions);
  const septal = frame.septal;
  const anterior = normalize(sub(ANTERIOR, add(scale(frame.axis, dot(ANTERIOR, frame.axis)), scale(septal, dot(ANTERIOR, septal)))));
  const lvShare = lvShareField(atlas);
  const pulmonaryCentre = centroid(positions, atlas.verticesOf("PULMONARY_VALVE"));
  const axial = (p: Vec3) => dot(sub(p, frame.base), frame.axis) / frame.length;
  const angle = (p: Vec3) => {
    const r = sub(p, frame.base);
    const deg = (Math.atan2(dot(r, septal), dot(r, anterior)) * 180) / Math.PI;
    return (deg + 360) % 360; // 0 anterior → 90 septal → 180 inferior → 270 lateral
  };
  const segmentOf = new Int8Array(n);
  for (let v = 0; v < n; v++) {
    const p = vertex(positions, v);
    const a = axial(p);
    if (lvShare[v] >= 0.5) {
      const phi = angle(p);
      if (a > 0.9) segmentOf[v] = 17;
      else if (a >= 2 / 3) segmentOf[v] = 13 + Math.floor(((phi + 45) % 360) / 90);
      else segmentOf[v] = (a >= 1 / 3 ? 7 : 1) + Math.floor(((phi + 30) % 360) / 60);
    } else {
      const d = Math.hypot(...sub(p, pulmonaryCentre));
      segmentOf[v] = d < 30 ? 21 : a < 1 / 3 ? 18 : a < 2 / 3 ? 19 : 20;
    }
  }

  return segmentOf;
}

export function buildConductionGeometry(atlas: Atlas, positions: Float32Array): ConductionGeometry {
  const n = atlas.nVertices;
  const frame = lvFrame(atlas, positions);
  const septal = frame.septal;
  const anterior = normalize(sub(ANTERIOR, add(scale(frame.axis, dot(ANTERIOR, frame.axis)), scale(septal, dot(ANTERIOR, septal)))));
  const pulmonaryCentre = centroid(positions, atlas.verticesOf("PULMONARY_VALVE"));
  const axial = (p: Vec3) => dot(sub(p, frame.base), frame.axis) / frame.length;
  const segmentOf = assignSegments(atlas, positions);

  // ---- vertex areas
  const vertexArea = new Float64Array(n);
  const f = atlas.faces;
  for (let k = 0; k < f.length; k += 3) {
    const a = vertex(positions, f[k]), b = vertex(positions, f[k + 1]), c = vertex(positions, f[k + 2]);
    const cr = cross(sub(b, a), sub(c, a));
    const area = Math.hypot(...cr) / 2;
    for (let j = 0; j < 3; j++) vertexArea[f[k + j]] += area / 3;
  }

  // ---- graph: surface edges plus through-wall links
  const adj: Map<number, number>[] = Array.from({ length: n }, () => new Map());
  const link = (u: number, v: number) => {
    if (u === v) return;
    const d = Math.hypot(...sub(vertex(positions, u), vertex(positions, v)));
    if (!adj[u].has(v) || adj[u].get(v)! > d) {
      adj[u].set(v, d);
      adj[v].set(u, d);
    }
  };
  for (let k = 0; k < f.length; k += 3) {
    link(f[k], f[k + 1]);
    link(f[k + 1], f[k + 2]);
    link(f[k + 2], f[k]);
  }
  const nearestLinks = (from: Uint32Array, to: Uint32Array) => {
    for (const u of from) {
      const pu = vertex(positions, u);
      let best = -1, bestD = THROUGH_WALL_MM;
      for (const v of to) {
        const d = Math.hypot(...sub(pu, vertex(positions, v)));
        if (d < bestD) { bestD = d; best = v; }
      }
      if (best >= 0) link(u, best);
    }
  };
  nearestLinks(atlas.verticesOf("LV_ENDOCARDIAL"), atlas.verticesOf("LV_EPICARDIAL", "RV_SEPTUM"));
  nearestLinks(atlas.verticesOf("RV_FREEWALL"), atlas.verticesOf("RV_EPICARDIAL"));

  // ---- source sites, placed anatomically
  const at = (a: number, dir: Vec3, radius: number) => add(add(frame.base, scale(frame.axis, a * frame.length)), scale(dir, radius));
  const nearest = (surfaces: string[], target: Vec3) => {
    let best = -1, bestD = Infinity;
    for (const v of atlas.verticesOf(...surfaces)) {
      const d = Math.hypot(...sub(vertex(positions, v), target));
      if (d < bestD) { bestD = d; best = v; }
    }
    return best;
  };
  const lateral = scale(septal, -1);
  const anterolateral = normalize(add(lateral, anterior));
  const inferolateral = normalize(sub(lateral, anterior));
  const rvFree = atlas.verticesOf("RV_FREEWALL");
  let rvApex = rvFree[0];
  for (const v of rvFree) if (axial(vertex(positions, v)) > axial(vertex(positions, rvApex))) rvApex = v;
  const aorticCentre = centroid(positions, atlas.verticesOf("AORTA_VALVE"));
  const sourceVertex: Record<SourceSite, number> = {
    "lv-septum-mid": nearest(["LV_ENDOCARDIAL"], at(0.45, septal, 30)),
    "lv-anterior-papillary": nearest(["LV_ENDOCARDIAL"], at(0.6, anterolateral, 30)),
    "lv-posterior-papillary": nearest(["LV_ENDOCARDIAL"], at(0.6, inferolateral, 30)),
    "rv-septal-apical": nearest(["RV_SEPTUM"], at(0.7, septal, 30)),
    "rv-apex": rvApex,
    rvot: nearest(["RV_FREEWALL"], add(pulmonaryCentre, scale(frame.axis, 12))),
    "lv-lateral": nearest(["LV_EPICARDIAL"], at(0.4, lateral, 40)),
    "lv-apex": atlas.landmarks.APEX,
    lvot: nearest(["LV_ENDOCARDIAL"], add(aorticCentre, scale(frame.axis, 12))),
    "ap-left-lateral": nearest(["LV_EPICARDIAL"], at(0.06, lateral, 40)),
    "ap-posteroseptal": nearest(["LV_ENDOCARDIAL"], at(0.1, normalize(sub(septal, anterior)), 30)),
    "ap-right-free-wall": nearest(["RV_EPICARDIAL"], at(0.1, scale(lateral, -1), 70)),
  };

  // ---- distances
  const distance = {} as Record<SourceSite, Float32Array>;
  for (const s of SOURCE_SITES) distance[s] = dijkstra(adj, sourceVertex[s]);

  // ---- per-segment summary
  const segArea = new Float64Array(SEGMENTS.length);
  for (let v = 0; v < n; v++) if (segmentOf[v]) segArea[segmentOf[v] - 1] += vertexArea[v];
  const lvTotal = SEGMENTS.filter((s) => s.ventricle === "LV").reduce((t, s) => t + segArea[s.id - 1], 0);
  const rvTotal = SEGMENTS.filter((s) => s.ventricle === "RV").reduce((t, s) => t + segArea[s.id - 1], 0);
  const weight = SEGMENTS.map((s) => round(segArea[s.id - 1] / (s.ventricle === "LV" ? lvTotal : rvTotal), 4));
  const segDist = {} as Record<SourceSite, number[]>;
  for (const s of SOURCE_SITES) {
    const sum = new Float64Array(SEGMENTS.length);
    for (let v = 0; v < n; v++) if (segmentOf[v]) sum[segmentOf[v] - 1] += distance[s][v] * vertexArea[v];
    segDist[s] = SEGMENTS.map((g) => round(sum[g.id - 1] / segArea[g.id - 1], 1));
  }

  return { segmentOf, vertexArea, sourceVertex, distance, table: { weight, distance: segDist } };
}

/**
 * Activation time of every vertex (s after the first activation) for a
 * conduction pattern: the vertex-level version of sim/conduction.ts, for the
 * activation colour map.
 */
export function vertexActivation(geo: ConductionGeometry, pattern: ConductionPattern): Float32Array {
  const n = geo.segmentOf.length;
  const out = new Float32Array(n);
  const first = Math.min(...pattern.sources.map((s) => s.delay));
  for (let v = 0; v < n; v++) {
    const rv = geo.segmentOf[v] >= 18;
    const cv = (rv ? pattern.rvVelocity : pattern.lvVelocity) * 1000; // mm/s
    let best = Infinity;
    for (const s of pattern.sources) best = Math.min(best, s.delay + geo.distance[s.site][v] / cv);
    out[v] = best - first;
  }
  return out;
}

function dijkstra(adj: Map<number, number>[], source: number): Float32Array {
  // Work in float64: comparing heap keys against float32-rounded distances would
  // mistake live entries for stale ones and leave vertices unexpanded.
  const dist = new Float64Array(adj.length).fill(Infinity);
  dist[source] = 0;
  // Binary heap of [distance, vertex].
  const heap: [number, number][] = [[0, source]];
  const push = (item: [number, number]) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = (): [number, number] => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  while (heap.length) {
    const [d, u] = pop();
    if (d > dist[u]) continue;
    for (const [v, w] of adj[u]) {
      const nd = d + w;
      if (nd < dist[v]) {
        dist[v] = nd;
        push([nd, v]);
      }
    }
  }
  return Float32Array.from(dist);
}

function round(x: number, digits: number): number {
  const k = 10 ** digits;
  return Math.round(x * k) / k;
}
