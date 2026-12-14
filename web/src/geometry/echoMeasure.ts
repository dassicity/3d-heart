/**
 * Virtual echo: the linear dimensions a sonographer measures, taken from the
 * drawn heart the way the scanner takes them.
 *
 *  - LV (PLAX 2D / M-mode): a line perpendicular to the LV long axis at the
 *    mitral leaflet tips, in the parasternal long-axis plane. Along it, at
 *    end-diastole and end-systole: septal thickness (IVS), LV internal
 *    diameter (LVID), posterior wall thickness (PW).
 *  - LA antero-posterior diameter (PLAX, end-systole, when the LA is largest).
 *  - Aortic root at the sinuses (end-diastole).
 *  - TAPSE and MAPSE: how far the lateral tricuspid and mitral annulus travel
 *    toward the apex between end-diastole and end-systole.
 *
 * The ventricles are posed at the beat's end-diastolic and end-systolic
 * volumes (with the simulated septal shift) and measured by ray casting
 * against the atlas surfaces; the atria are fitted to their simulated volumes.
 */
import type { Atlas } from "./atlas";
import { VALVES, add, cross, dot, lvFrame, normalize, scale, sub, vertex, type ValveId, type Vec3 } from "./anatomy";
import { annulusFrame, type AnnulusFrame, type AnnulusRing } from "./annulus";
import { AttachedAnatomy } from "./attached";
import type { VentricleMotion } from "./motion";

/** Where the M-mode line crosses the LV: this share of the base–apex length below the mitral annulus (leaflet tips). */
const LEAFLET_TIPS = 0.25;
const ANTERIOR: Vec3 = [0, -1, 0];

export interface EchoLinear {
  /** Septal thickness, LV internal diameter, posterior wall thickness, mm. */
  ivs: number;
  lvid: number;
  pw: number;
}

export interface EchoGeometry {
  ivsd: number;
  lvidd: number;
  pwtd: number;
  ivss: number;
  lvids: number;
  pwts: number;
  /** LA antero-posterior diameter (end-systole) and aortic root (sinuses), mm. */
  laAp: number;
  aorticRoot: number;
  /** Lateral tricuspid and mitral annular systolic excursion, mm. */
  tapse: number;
  mapse: number;
}

export interface EchoPose {
  lvEdv: number;
  lvEsv: number;
  rvEdv: number;
  rvEsv: number;
  /** Septal shift at end-diastole and through ejection, mL. */
  septalDia: number;
  septalSys: number;
  /** LA and RA volumes at end-systole (their largest), mL. */
  laMax: number;
  raMax: number;
  aorticPressure: number;
  pulmonaryPressure: number;
  /** Drawn aortic root enlargement, mm. */
  aorticRootMm: number;
}

/** Distance along `dir` from `origin` to the nearest triangle of `faces` (Möller–Trumbore), or Infinity. */
export function rayHit(positions: ArrayLike<number>, faces: ArrayLike<number>, origin: Vec3, dir: Vec3, minT = 0.5): number {
  let best = Infinity;
  for (let k = 0; k < faces.length; k += 3) {
    const a = vertex(positions, faces[k]), b = vertex(positions, faces[k + 1]), c = vertex(positions, faces[k + 2]);
    const e1 = sub(b, a), e2 = sub(c, a);
    const p = cross(dir, e2);
    const det = dot(e1, p);
    if (Math.abs(det) < 1e-9) continue;
    const inv = 1 / det;
    const s = sub(origin, a);
    const u = dot(s, p) * inv;
    if (u < 0 || u > 1) continue;
    const q = cross(s, e1);
    const v = dot(dir, q) * inv;
    if (v < 0 || u + v > 1) continue;
    const t = dot(e2, q) * inv;
    if (t > minT && t < best) best = t;
  }
  return best;
}

export class EchoMeasurer {
  private readonly lvEndo: Uint32Array;
  private readonly lvEpi: Uint32Array;
  private readonly rvSeptum: Uint32Array;
  private readonly anatomy = new AttachedAnatomy();

  constructor(private readonly atlas: Atlas, private readonly rings: Record<ValveId, AnnulusRing>) {
    this.lvEndo = atlas.facesFor("LV_ENDOCARDIAL");
    this.lvEpi = atlas.facesFor("LV_EPICARDIAL");
    this.rvSeptum = atlas.facesFor("RV_SEPTUM");
  }

  /** The PLAX M-mode line through these ventricle positions. */
  mMode(positions: Float32Array): EchoLinear {
    const lv = lvFrame(this.atlas, positions);
    const aortic = annulusFrame(this.rings.aortic, positions).innerCentre;
    // In the PLAX plane, perpendicular to the long axis, toward the anteroseptum (under the aortic valve).
    const d = sub(aortic, lv.base);
    const toSeptum = normalize(sub(d, scale(lv.axis, dot(d, lv.axis))));
    const origin = add(lv.base, scale(lv.axis, LEAFLET_TIPS * lv.length));
    const septalEndo = rayHit(positions, this.lvEndo, origin, toSeptum);
    const septalRv = rayHit(positions, this.rvSeptum, origin, toSeptum);
    const back = scale(toSeptum, -1);
    const posteriorEndo = rayHit(positions, this.lvEndo, origin, back);
    const posteriorEpi = rayHit(positions, this.lvEpi, origin, back);
    return { ivs: septalRv - septalEndo, lvid: septalEndo + posteriorEndo, pw: posteriorEpi - posteriorEndo };
  }

  /**
   * Pose `motion` at the beat's end-diastole and end-systole and measure.
   * Leaves `motion` at end-systole: the caller re-poses it for display.
   */
  measure(motion: VentricleMotion, pose: EchoPose): EchoGeometry {
    motion.update(pose.lvEdv, pose.rvEdv, pose.septalDia);
    const ed = Float32Array.from(motion.positions);
    motion.update(pose.lvEsv, pose.rvEsv, pose.septalSys);
    const es = Float32Array.from(motion.positions);
    const d = this.mMode(ed), s = this.mMode(es);

    // Annular excursion toward the apex (lateral tricuspid and lateral mitral points).
    const lv = lvFrame(this.atlas, ed);
    const lateral = (ring: Uint32Array, sign: 1 | -1) => {
      let best = ring[0], bestD = -Infinity;
      for (const v of ring) {
        const x = sign * dot(vertex(ed, v), lv.septal);
        if (x > bestD) { bestD = x; best = v; }
      }
      return best;
    };
    const tv = lateral(this.rings.tricuspid.outer, 1); // the RV free wall lies beyond the septum
    const mv = lateral(this.rings.mitral.outer, -1);
    const excursion = (v: number) => Math.abs(dot(sub(vertex(es, v), vertex(ed, v)), lv.axis));

    // Atria and aortic root: fit the attached anatomy at end-systole.
    const frames = Object.fromEntries(VALVES.map((v) => [v.id, annulusFrame(this.rings[v.id], es)])) as Record<ValveId, AnnulusFrame>;
    this.anatomy.update({
      frames,
      laVolume: pose.laMax,
      raVolume: pose.raMax,
      aorticPressure: pose.aorticPressure,
      pulmonaryPressure: pose.pulmonaryPressure,
      aorticRootMm: pose.aorticRootMm,
    });
    return {
      ivsd: d.ivs,
      lvidd: d.lvid,
      pwtd: d.pw,
      ivss: s.ivs,
      lvids: s.lvid,
      pwts: s.pw,
      laAp: this.laAp(ed, frames.mitral),
      aorticRoot: this.anatomy.aorticRootDiameter,
      tapse: excursion(tv),
      mapse: excursion(mv),
    };
  }

  /** LA antero-posterior diameter through the sac's centre, in the PLAX plane. */
  private laAp(ed: Float32Array, mitral: AnnulusFrame): number {
    const g = this.anatomy.groups.la;
    const sac = g.grids[0];
    const faces = g.indices.subarray(0, sac.indices.length);
    let c: Vec3 = [0, 0, 0];
    for (let v = 0; v < sac.vertexCount; v++) c = add(c, vertex(g.positions, v));
    c = scale(c, 1 / sac.vertexCount);
    // PLAX plane normal from the ventricles; its in-plane anterior direction.
    const lv = lvFrame(this.atlas, ed);
    const aortic = annulusFrame(this.rings.aortic, ed).innerCentre;
    const toAorta = normalize(sub(sub(aortic, lv.base), scale(lv.axis, dot(sub(aortic, lv.base), lv.axis))));
    const n = normalize(cross(lv.axis, toAorta));
    const ap = normalize(sub(ANTERIOR, scale(n, dot(ANTERIOR, n))));
    // The sac is open at the mitral ring: close it with the annulus plane.
    const hit = (dir: Vec3) => {
      let t = rayHit(g.positions, faces, c, dir, 0);
      const denom = dot(dir, mitral.normal);
      if (Math.abs(denom) > 1e-6) {
        const tp = dot(sub(mitral.centre, c), mitral.normal) / denom;
        if (tp > 0 && Math.hypot(...sub(add(c, scale(dir, tp)), mitral.centre)) < 1.2 * mitral.radius) t = Math.min(t, tp);
      }
      return t;
    };
    const fwd = hit(ap), bwd = hit(scale(ap, -1));
    return Number.isFinite(fwd) && Number.isFinite(bwd) ? fwd + bwd : NaN;
  }
}
