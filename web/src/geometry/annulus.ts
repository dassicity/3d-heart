/**
 * Valve annuli: the four labelled orifices of the atlas, as ordered rings
 * with a local frame. Atria and great vessels attach here, so they sit where
 * the real anatomy sits and ride along with the beating ventricles.
 *
 * Each valve has a cap (the `*_VALVE` disc across the orifice at the inner
 * wall) and a cut ring (`*_CUT`, the wall's cross-section joining the inner
 * rim to the outer rim). Attached parts join the outer rim.
 */
import type { Atlas } from "./atlas";
import { VALVES, add, centroid, cross, dot, normalize, scale, sub, vertex, type ValveId, type Vec3 } from "./anatomy";

export interface AnnulusRing {
  valve: ValveId;
  /** Outer rim vertex indices, ordered around the ring. */
  outer: Uint32Array;
  /** Inner (orifice) rim vertex indices, ordered the same way. */
  inner: Uint32Array;
  /** Reference in-plane direction, fixed at the atlas mean so frames never spin. */
  reference: Vec3;
  /** Unit normal at the atlas mean, pointing out of the ventricle. */
  normal0: Vec3;
}

export interface AnnulusFrame {
  /** Outer-rim centroid. */
  centre: Vec3;
  /** Unit normal pointing out of the ventricle, into the atrium or vessel. */
  normal: Vec3;
  /** In-plane unit axes, e1 × e2 = normal. */
  e1: Vec3;
  e2: Vec3;
  /** Mean outer-rim radius, mm. */
  radius: number;
  /** Outer rim points in ring order. */
  outer: Vec3[];
  /** Inner (orifice) rim, where the leaflets hinge: points, centroid and mean radius. */
  inner: Vec3[];
  innerCentre: Vec3;
  innerRadius: number;
}

const CAVITY: Record<ValveId, string[]> = {
  mitral: ["LV_ENDOCARDIAL"],
  aortic: ["LV_ENDOCARDIAL"],
  tricuspid: ["RV_FREEWALL", "RV_SEPTUM"],
  pulmonary: ["RV_FREEWALL", "RV_SEPTUM"],
};

export function extractAnnuli(atlas: Atlas, positions: Float32Array): Record<ValveId, AnnulusRing> {
  const out = {} as Record<ValveId, AnnulusRing>;
  for (const v of VALVES) {
    const cap = new Set(atlas.verticesOf(v.plane));
    const cut = atlas.verticesOf(v.rim);
    const inner = [...cut].filter((i) => cap.has(i));
    const outer = [...cut].filter((i) => !cap.has(i));

    const c = centroid(positions, outer);
    // The rim is unordered here, so take the plane from the cap disc's triangles.
    let n = capNormal(atlas.facesFor(v.plane), positions);
    const cavity = centroid(positions, atlas.verticesOf(...CAVITY[v.id]));
    if (dot(n, sub(c, cavity)) < 0) n = scale(n, -1);

    // Any in-plane direction will do as the angular reference; fix it now.
    const reference = inPlane(sub(vertex(positions, outer[0]), c), n);
    const e2 = cross(n, reference);
    const angle = (i: number) => {
      const d = sub(vertex(positions, i), c);
      return Math.atan2(dot(d, e2), dot(d, reference));
    };
    const byAngle = (a: number, b: number) => angle(a) - angle(b);
    out[v.id] = {
      valve: v.id,
      outer: Uint32Array.from(outer.sort(byAngle)),
      inner: Uint32Array.from(inner.sort(byAngle)),
      reference,
      normal0: n,
    };
  }
  return out;
}

/** The ring's current frame, for the current (beating) vertex positions. */
export function annulusFrame(ring: AnnulusRing, positions: Float32Array): AnnulusFrame {
  const outer = Array.from(ring.outer, (i) => vertex(positions, i));
  const centre = centroid(positions, ring.outer);
  let normal = newellNormal(outer, centre);
  if (dot(normal, ring.normal0) < 0) normal = scale(normal, -1);
  const e1 = inPlane(ring.reference, normal);
  const e2 = cross(normal, e1);
  let radius = 0;
  for (const p of outer) radius += Math.hypot(...sub(p, centre));
  const inner = Array.from(ring.inner, (i) => vertex(positions, i));
  const innerCentre = centroid(positions, ring.inner);
  let innerRadius = 0;
  for (const p of inner) innerRadius += Math.hypot(...sub(p, innerCentre));
  return { centre, normal, e1, e2, radius: radius / outer.length, outer, inner, innerCentre, innerRadius: innerRadius / inner.length };
}

/** Samples a closed ring at any angle (measured from e1 toward e2 about its centre). */
export class RingSampler {
  private readonly pts: { a: number; p: Vec3 }[];

  constructor(points: Vec3[], centre: Vec3, e1: Vec3, e2: Vec3) {
    this.pts = points
      .map((p) => {
        const d = sub(p, centre);
        let a = Math.atan2(dot(d, e2), dot(d, e1));
        if (a < 0) a += 2 * Math.PI;
        return { a, p };
      })
      .sort((x, y) => x.a - y.a);
  }

  at(theta: number): Vec3 {
    let t = theta % (2 * Math.PI);
    if (t < 0) t += 2 * Math.PI;
    const pts = this.pts;
    let k = pts.findIndex((q) => q.a > t);
    if (k < 0) k = 0;
    const hi = pts[k], lo = pts[(k - 1 + pts.length) % pts.length];
    let span = hi.a - lo.a;
    let off = t - lo.a;
    if (span <= 0) span += 2 * Math.PI;
    if (off < 0) off += 2 * Math.PI;
    return add(lo.p, scale(sub(hi.p, lo.p), off / span));
  }
}

/**
 * Resample a ring to `count` points at equal angles, starting along `e1`.
 * Used to join a parametric part (with its own resolution) exactly onto the rim.
 */
export function resampleRing(frame: AnnulusFrame, count: number, e1 = frame.e1, e2 = frame.e2): Vec3[] {
  const pts = frame.outer.map((p) => {
    const d = sub(p, frame.centre);
    let a = Math.atan2(dot(d, e2), dot(d, e1));
    if (a < 0) a += 2 * Math.PI;
    return { a, p };
  }).sort((x, y) => x.a - y.a);
  const out: Vec3[] = [];
  for (let j = 0; j < count; j++) {
    const target = (2 * Math.PI * j) / count;
    let k = pts.findIndex((q) => q.a > target);
    if (k < 0) k = 0;
    const hi = pts[k];
    const lo = pts[(k - 1 + pts.length) % pts.length];
    let span = hi.a - lo.a;
    let off = target - lo.a;
    if (span <= 0) span += 2 * Math.PI;
    if (off < 0) off += 2 * Math.PI;
    out.push(add(lo.p, scale(sub(hi.p, lo.p), off / span)));
  }
  return out;
}

/** Mean normal of a triangle set, each face flipped to agree with the first (winding-agnostic). */
function capNormal(faces: Uint32Array, positions: Float32Array): Vec3 {
  let sum: Vec3 = [0, 0, 0];
  let first: Vec3 | undefined;
  for (let k = 0; k < faces.length; k += 3) {
    const a = vertex(positions, faces[k]);
    let fn = cross(sub(vertex(positions, faces[k + 1]), a), sub(vertex(positions, faces[k + 2]), a));
    first ??= fn;
    if (dot(fn, first) < 0) fn = scale(fn, -1);
    sum = add(sum, fn);
  }
  return normalize(sum);
}

/** Plane normal of an ordered polygon (Newell's method): robust for noisy rings. */
function newellNormal(pts: Vec3[], c: Vec3): Vec3 {
  const n: Vec3 = [0, 0, 0];
  for (let i = 0; i < pts.length; i++) {
    const a = sub(pts[i], c), b = sub(pts[(i + 1) % pts.length], c);
    const x = cross(a, b);
    n[0] += x[0]; n[1] += x[1]; n[2] += x[2];
  }
  return normalize(n);
}

function inPlane(v: Vec3, n: Vec3): Vec3 {
  return normalize(sub(v, scale(n, dot(v, n))));
}
