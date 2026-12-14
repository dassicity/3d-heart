/**
 * Fixed-topology parametric surfaces: rings of points stacked into a grid,
 * optionally closed by a pole. Topology is built once; positions are rewritten
 * every frame, so beating and dilating parts never reallocate.
 *
 * Two shapes are built on this: a sac (an atrium, standing on a valve ring)
 * and a swept tube (vessels, appendages, veins).
 */
import { add, cross, dot, normalize, scale, sub, type Vec3 } from "./anatomy";

/**
 * A rows × cols quad grid, wrapped around its columns (a tube or sac) or open
 * (a patch, such as a leaflet), with an optional pole after the last row.
 */
export class Grid {
  readonly vertexCount: number;
  readonly indices: Uint32Array;

  constructor(readonly rows: number, readonly cols: number, readonly pole: boolean, readonly wrap = true) {
    this.vertexCount = rows * cols + (pole ? 1 : 0);
    const idx: number[] = [];
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < (wrap ? cols : cols - 1); c++) {
        const a = r * cols + c, b = r * cols + ((c + 1) % cols);
        const d = a + cols, e = b + cols;
        idx.push(a, d, b, b, d, e);
      }
    }
    if (pole) {
      const p = rows * cols, last = (rows - 1) * cols;
      for (let c = 0; c < cols; c++) idx.push(last + c, p, last + ((c + 1) % cols));
    }
    this.indices = Uint32Array.from(idx);
  }
}

/** Several grids packed into one vertex/index buffer: one draw call per group. */
export class SurfaceGroup {
  readonly positions: Float32Array;
  readonly indices: Uint32Array;
  private readonly offsets: number[] = [];

  constructor(readonly grids: Grid[]) {
    let verts = 0, tris = 0;
    for (const g of grids) {
      this.offsets.push(verts);
      verts += g.vertexCount;
      tris += g.indices.length;
    }
    this.positions = new Float32Array(verts * 3);
    this.indices = new Uint32Array(tris);
    let k = 0;
    grids.forEach((g, i) => {
      for (const j of g.indices) this.indices[k++] = j + this.offsets[i];
    });
  }

  /** Write vertex `v` of grid `g`. */
  set(g: number, v: number, p: Vec3): void {
    const i = (this.offsets[g] + v) * 3;
    this.positions[i] = p[0];
    this.positions[i + 1] = p[1];
    this.positions[i + 2] = p[2];
  }
}

/** Uniform Catmull-Rom through control points, `per` samples per segment. */
export function catmullRom(ctrl: Vec3[], per: number): Vec3[] {
  const pts = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]];
  const out: Vec3[] = [];
  for (let i = 1; i < pts.length - 2; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((d) =>
        0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 +
          (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3),
      ) as Vec3);
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}

/** Resample a polyline to `count` points evenly spaced by arc length. */
export function resamplePath(path: Vec3[], count: number): Vec3[] {
  const cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(...sub(path[i], path[i - 1])));
  const total = cum[cum.length - 1];
  const out: Vec3[] = [];
  let j = 1;
  for (let k = 0; k < count; k++) {
    const target = (total * k) / (count - 1);
    while (j < cum.length - 1 && cum[j] < target) j++;
    const span = cum[j] - cum[j - 1] || 1;
    const f = Math.min(1, Math.max(0, (target - cum[j - 1]) / span));
    out.push(add(path[j - 1], scale(sub(path[j], path[j - 1]), f)));
  }
  return out;
}

export interface TubeSpec {
  /** Centreline, `grid.rows` points (see resamplePath). */
  path: Vec3[];
  /** Radius at fraction f ∈ [0, 1] along the path, mm. */
  radius: (f: number) => number;
  /** First ring to join exactly (length = grid.cols), blended into circles over `blendRows`. */
  startRing?: Vec3[];
  blendRows?: number;
  /** Direction of angle 0 at the start (must match `startRing`'s angle 0). */
  startNormal?: Vec3;
}

/**
 * Sweep circles along a path with parallel-transported frames (no twisting).
 * If the grid has a pole, the far end closes in a rounded tip.
 */
export function writeTube(group: SurfaceGroup, g: number, spec: TubeSpec): void {
  const grid = group.grids[g];
  const { path } = spec;
  const n = path.length;
  const tangent = (i: number) => normalize(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)]));

  let T = tangent(0);
  let N = normalize(perp(spec.startNormal ?? anyPerpendicular(T), T));
  for (let i = 0; i < n; i++) {
    if (i > 0) {
      const Ti = tangent(i);
      N = normalize(perp(N, Ti)); // parallel transport: remove the new tangent component
      T = Ti;
    }
    const B = cross(T, N);
    const r = spec.radius(i / (n - 1));
    const w = spec.startRing ? smoothstep(0, spec.blendRows ?? 1, i) : 1;
    for (let c = 0; c < grid.cols; c++) {
      const th = (2 * Math.PI * c) / grid.cols;
      let p = add(path[i], add(scale(N, r * Math.cos(th)), scale(B, r * Math.sin(th))));
      if (spec.startRing && w < 1) p = add(scale(spec.startRing[c], 1 - w), scale(p, w));
      group.set(g, i * grid.cols + c, p);
    }
  }
  if (grid.pole) group.set(g, n * grid.cols, add(path[n - 1], scale(T, spec.radius(1) * 0.8)));
}

export function smoothstep(a: number, b: number, x: number): number {
  if (b <= a) return x >= b ? 1 : 0;
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function perp(v: Vec3, axis: Vec3): Vec3 {
  return sub(v, scale(axis, dot(v, axis)));
}

function anyPerpendicular(t: Vec3): Vec3 {
  return Math.abs(t[2]) < 0.9 ? cross(t, [0, 0, 1]) : cross(t, [1, 0, 0]);
}
