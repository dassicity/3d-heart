/**
 * Chronic geometric remodelling of the atlas ventricles.
 *
 * Applied to the end-diastolic and end-systolic shapes alike, before the beat
 * is solved, so a remodelled heart still beats along the atlas's own motion.
 *
 *  - Wall thickening (concentric hypertrophy): the endocardium moves into the
 *    cavity and the epicardium out, 70/30, so wall thickness grows by exactly
 *    the requested millimetres mid-ventricle. It tapers to zero at the base so
 *    the valve rings keep their size (annuli do not thicken in LVH).
 *  - Sphericity: the LV grows around and shortens along its axis at the same
 *    volume (dilated cardiomyopathy, volume overload), or the reverse.
 *  - Resizing (chronic dilation or shrinkage): the ventricle is scaled about
 *    its own axis until its end-diastolic cavity holds the steady-state EDV of
 *    the remodelled circulation. Dilated ventricles grow more around than
 *    along — they become more spherical, as they do clinically.
 */
import { enclosedVolume, type Atlas } from "./atlas";
import { dot, lvFrame, normalize, scale, sub, add, centroid, vertex, type Vec3 } from "./anatomy";
import { assignSegments } from "./conduction";
import { segmentField } from "./fields";

export interface GeometryRemodel {
  /** Extra wall thickness, mm. */
  lvWall: number;
  rvWall: number;
  /** Refit the drawn size to these end-diastolic volumes (mL); undefined leaves size alone. */
  lvEdv?: number;
  rvEdv?: number;
  /** Per-segment extra wall thickness (mm, negative thins) and outward bulge (mm), index = segment id − 1. */
  segmentWall?: readonly number[];
  segmentBulge?: readonly number[];
  /** 0–1: endocardial trabeculation (LV non-compaction), apical and lateral. */
  trabeculation?: number;
  /** Fractional change in LV sphericity index (diameter / length) at constant volume. */
  lvSphericity?: number;
}

const INWARD_SHARE = 0.7;
/** Axial growth of a dilating LV relative to its radial growth (< 1: sphericalises). */
const AXIAL_RATIO = 0.5;

/** Remodel `ed` and `es` in place. `lvShare` is the per-vertex LV motion share (motion.ts). */
export function remodelShapes(atlas: Atlas, ed: Float32Array, es: Float32Array, lvShare: Float32Array, r: GeometryRemodel): void {
  const frame = lvFrame(atlas, ed);
  const n = atlas.nVertices;
  const rvCentre = centroid(ed, atlas.verticesOf("RV_FREEWALL", "RV_SEPTUM"));

  // Per-vertex axial fraction (0 base → 1 apex) and outward direction from the LV axis.
  const axial = new Float32Array(n);
  const outward: Vec3[] = new Array(n);
  for (let v = 0; v < n; v++) {
    const d = sub(vertex(ed, v), frame.base);
    const a = dot(d, frame.axis) / frame.length;
    axial[v] = a;
    const radial = sub(d, scale(frame.axis, a * frame.length));
    const t = smooth(0.8, 1.05, a); // near the apex, "outward" turns to point along the axis
    const rad = Math.hypot(...radial) > 1e-6 ? normalize(radial) : frame.axis;
    outward[v] = normalize(add(scale(rad, 1 - t), scale(frame.axis, t)));
  }
  const taper = (v: number) => smooth(0.05, 0.25, axial[v]);

  const offsets = new Float32Array(n * 3);
  const push = (v: number, dir: Vec3, mm: number) => {
    offsets[v * 3] += dir[0] * mm;
    offsets[v * 3 + 1] += dir[1] * mm;
    offsets[v * 3 + 2] += dir[2] * mm;
  };
  if (r.lvWall) {
    for (const v of atlas.verticesOf("LV_ENDOCARDIAL")) push(v, outward[v], -INWARD_SHARE * r.lvWall * taper(v));
    for (const v of atlas.verticesOf("LV_EPICARDIAL")) push(v, outward[v], (1 - INWARD_SHARE) * r.lvWall * taper(v));
    // The septum is LV wall: its RV face moves into the RV.
    for (const v of atlas.verticesOf("RV_SEPTUM")) push(v, outward[v], (1 - INWARD_SHARE) * r.lvWall * taper(v));
  }
  if (r.rvWall) {
    for (const v of atlas.verticesOf("RV_FREEWALL")) push(v, normalize(sub(rvCentre, vertex(ed, v))), INWARD_SHARE * r.rvWall * taper(v));
    for (const v of atlas.verticesOf("RV_EPICARDIAL")) push(v, normalize(sub(vertex(ed, v), rvCentre)), (1 - INWARD_SHARE) * r.rvWall * taper(v));
  }
  // Regional thickness and bulge, from per-segment values softened across segment borders.
  const hasWall = r.segmentWall?.some((x) => x !== 0);
  const hasBulge = r.segmentBulge?.some((x) => x !== 0);
  if (hasWall || hasBulge || r.trabeculation) {
    const segmentOf = assignSegments(atlas, ed);
    const wall = hasWall ? segmentField(atlas, segmentOf, r.segmentWall!) : null;
    const bulge = hasBulge ? segmentField(atlas, segmentOf, r.segmentBulge!) : null;
    const rvOut = (v: number) => normalize(sub(vertex(ed, v), rvCentre));
    // Thickening: the inner surface moves into the cavity, the outer surface out (70/30).
    // A bulge moves both outward, the inner surface further — the wall thins as it balloons.
    const apply = (vs: Uint32Array, dir: (v: number) => Vec3, inner: boolean) => {
      for (const v of vs) {
        const t = taper(v);
        if (wall) push(v, dir(v), (inner ? -INWARD_SHARE : 1 - INWARD_SHARE) * wall[v] * t);
        if (bulge) push(v, dir(v), (inner ? 1 : 0.6) * bulge[v] * t);
      }
    };
    const lvOut = (v: number) => outward[v];
    apply(atlas.verticesOf("LV_ENDOCARDIAL"), lvOut, true);
    apply(atlas.verticesOf("LV_EPICARDIAL"), lvOut, false);
    apply(atlas.verticesOf("RV_SEPTUM"), lvOut, false);
    apply(atlas.verticesOf("RV_FREEWALL"), rvOut, true);
    apply(atlas.verticesOf("RV_EPICARDIAL"), rvOut, false);
    if (r.trabeculation) {
      // Non-compaction: a deep, coarse, trabeculated inner surface, worst apically and laterally.
      for (const v of atlas.verticesOf("LV_ENDOCARDIAL")) {
        const seg = segmentOf[v];
        const weight = seg >= 13 ? 1 : seg === 11 || seg === 12 || seg === 5 || seg === 6 ? 0.7 : 0.2;
        const [x, y, z] = vertex(ed, v);
        const crypt = Math.max(0, Math.sin(0.55 * x + 1.3) * Math.sin(0.61 * y - 0.4) * Math.sin(0.57 * z + 2.1));
        push(v, outward[v], r.trabeculation * 4 * weight * crypt * taper(v));
      }
    }
  }

  for (let i = 0; i < offsets.length; i++) {
    ed[i] += offsets[i];
    es[i] += offsets[i];
  }

  const lvFaces = atlas.facesFor(...atlas.manifest.cavities.LV);
  const rvFaces = atlas.facesFor(...atlas.manifest.cavities.RV);

  if (r.lvSphericity) {
    // Radius × a, length × a⁻²: volume unchanged, diameter / length × a³.
    const a = Math.cbrt(Math.max(0.5, 1 + r.lvSphericity));
    for (const pos of [ed, es]) {
      for (let v = 0; v < n; v++) {
        const w = lvShare[v];
        if (w === 0) continue;
        const d = sub(vertex(pos, v), frame.base);
        const along = scale(frame.axis, dot(d, frame.axis));
        const radial = sub(d, along);
        const q = add(frame.base, add(scale(along, 1 + w * (a ** -2 - 1)), scale(radial, 1 + w * (a - 1))));
        pos.set(q, v * 3);
      }
    }
  }

  if (r.lvEdv !== undefined) {
    // p' = base + axial·(1 + ½αw) + radial·(1 + αw), w = LV motion share.
    const base = { ed: new Float32Array(ed), es: new Float32Array(es) };
    const apply = (alpha: number) => {
      for (const [src, dst] of [[base.ed, ed], [base.es, es]] as const) {
        for (let v = 0; v < n; v++) {
          const p = vertex(src, v);
          const d = sub(p, frame.base);
          const along = scale(frame.axis, dot(d, frame.axis));
          const radial = sub(d, along);
          const w = lvShare[v];
          const q = add(frame.base, add(scale(along, 1 + AXIAL_RATIO * alpha * w), scale(radial, 1 + alpha * w)));
          dst[v * 3] = q[0];
          dst[v * 3 + 1] = q[1];
          dst[v * 3 + 2] = q[2];
        }
      }
      return enclosedVolume(ed, lvFaces);
    };
    solveMonotone(apply, r.lvEdv, -0.45, 1.8);
  }

  if (r.rvEdv !== undefined) {
    // The RV free wall moves away from the RV centre; the septum (mostly LV) barely moves.
    const base = { ed: new Float32Array(ed), es: new Float32Array(es) };
    const apply = (beta: number) => {
      for (const [src, dst] of [[base.ed, ed], [base.es, es]] as const) {
        for (let v = 0; v < n; v++) {
          const k = beta * (1 - lvShare[v]);
          for (let d = 0; d < 3; d++) dst[v * 3 + d] = src[v * 3 + d] + k * (src[v * 3 + d] - rvCentre[d]);
        }
      }
      return enclosedVolume(ed, rvFaces);
    };
    solveMonotone(apply, r.rvEdv, -0.45, 1.8);
  }
}

/** Solve f(x) = target for increasing f on [lo, hi] (secant with bisection fallback). Leaves f applied at the root. */
function solveMonotone(f: (x: number) => number, target: number, lo: number, hi: number): number {
  let a = lo, b = hi;
  let fa = f(a) - target, fb = f(b) - target;
  if (fa > 0) { f(a); return a; } // cannot shrink enough: stay at the limit
  if (fb < 0) { f(b); return b; } // cannot grow enough
  let x = 0, fx = f(x) - target;
  for (let k = 0; k < 40 && Math.abs(fx) > 0.05; k++) {
    if (fx < 0) { a = x; fa = fx; } else { b = x; fb = fx; }
    const secant = a - (fa * (b - a)) / (fb - fa);
    x = secant > a && secant < b ? secant : (a + b) / 2;
    fx = f(x) - target;
  }
  return x;
}

function smooth(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}
