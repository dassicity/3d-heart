/**
 * Beating ventricles, driven by simulated volumes.
 *
 * Every vertex moves along the atlas's own end-diastole → end-systole
 * displacement: p = ED + s · (ES − ED). The phase s is solved each frame so
 * the mesh cavity volumes equal the simulated volumes exactly. s = 0 is the
 * atlas ED shape, s = 1 its ES shape; s outside [0, 1] extrapolates along the
 * same measured motion (a larger or smaller stroke than the atlas mean).
 *
 * The LV and RV have separate phases. Each vertex blends them by how much of
 * its motion follows the LV: 1 on LV surfaces, 0 on the RV free wall, 0.75 on
 * the RV side of the septum (the septum is mostly LV muscle), and a smooth
 * transition across the epicardium where the two ventricles join.
 *
 * The septum can also be pushed toward the LV by the simulated septal shift
 * (pressure- or volume-loaded RV): a dome-shaped displacement of the septal
 * wall, sized so each millilitre of shift moves one millilitre of LV cavity —
 * the D-shaped LV of pulmonary hypertension or an RV volume load.
 */
import { enclosedVolume, type Atlas } from "./atlas";
import { add, cross, dot, lvFrame, scale, sub, vertex, type LvFrame, type Vec3 } from "./anatomy";
import { assignSegments } from "./conduction";
import { lvShareField, segmentField } from "./fields";
import { remodelShapes, type GeometryRemodel } from "./remodel";

/** How each region moves through the beat (visual and regional function). */
export interface RegionalMotion {
  /** Per-segment contractility (index = segment id − 1): scales that region's motion; < 0 bulges out in systole. */
  contractility?: readonly number[];
  /** −1…1: shift contraction toward long-axis shortening (+) or wall thickening (−). */
  longitudinal?: number;
  /** Extra apical rotation at end-systole, degrees (counter-clockwise viewed from the apex). */
  twist?: number;
}

/** Septal segments (1 inside, 0 elsewhere; softened across borders). */
const SEPTAL_SHARE = Array.from({ length: 21 }, (_, i) => ([2, 3, 8, 9, 14].includes(i + 1) ? 1 : 0));

/** Phase limits: beyond these the linear extrapolation stops resembling a heart. */
const PHASE_MIN = -1;
const PHASE_MAX = 2;
const VOLUME_TOLERANCE_ML = 0.02;

export class VentricleMotion {
  /** Current vertex positions (flat xyz, LPS mm). */
  readonly positions: Float32Array;
  phaseLV = 0;
  phaseRV = 0;

  private readonly ed: Float32Array;
  private readonly displacement: Float32Array;
  private readonly lvShare: Float32Array;
  private readonly lvFaces: Uint32Array;
  private readonly rvFaces: Uint32Array;
  /** LV cavity volume as a cubic in phaseLV: V(s) = c0 + c1 s + c2 s² + c3 s³. */
  private readonly lvCubic: [number, number, number, number];

  private readonly twist: number;
  private readonly frame: LvFrame;
  private readonly axial: Float32Array;
  /** Septal displacement toward the LV per mm of septal travel, and the LV volume it costs per mm (mL). */
  private readonly septalField: Float32Array;
  private readonly septalMlPerMm: number;
  private septalMm = 0;

  constructor(atlas: Atlas, shapeWeights: ArrayLike<number> = [], remodel?: GeometryRemodel, regional: RegionalMotion = {}) {
    this.ed = atlas.shape(shapeWeights, "ED");
    const es = atlas.shape(shapeWeights, "ES");
    this.lvShare = lvShareField(atlas);
    if (remodel) remodelShapes(atlas, this.ed, es, this.lvShare, remodel);
    this.displacement = new Float32Array(es.length);
    for (let i = 0; i < es.length; i++) this.displacement[i] = es[i] - this.ed[i];
    this.positions = new Float32Array(this.ed);

    // Regional motion: each region moves by its contractility; the phase solve
    // below then makes the remaining regions work harder to hold the volume.
    this.frame = lvFrame(atlas, this.ed);
    this.axial = new Float32Array(atlas.nVertices);
    for (let v = 0; v < atlas.nVertices; v++) this.axial[v] = dot(sub(vertex(this.ed, v), this.frame.base), this.frame.axis) / this.frame.length;
    const c = regional.contractility;
    const scaleField = c && c.some((x) => x !== 1) ? segmentField(atlas, assignSegments(atlas, this.ed), c) : null;
    const L = regional.longitudinal ?? 0;
    if (scaleField || L !== 0) {
      const axis = this.frame.axis;
      for (let v = 0; v < atlas.nVertices; v++) {
        const d: Vec3 = [this.displacement[v * 3], this.displacement[v * 3 + 1], this.displacement[v * 3 + 2]];
        const along = scale(axis, dot(d, axis));
        const radial = sub(d, along);
        const m = scaleField ? Math.min(1.6, Math.max(-0.6, scaleField[v])) : 1;
        const out = scale(add(scale(along, 1 + L), scale(radial, 1 - 0.5 * L)), m);
        this.displacement.set(out, v * 3);
      }
    }
    this.twist = ((regional.twist ?? 0) * Math.PI) / 180;

    this.lvFaces = atlas.facesFor(...atlas.manifest.cavities.LV);
    this.rvFaces = atlas.facesFor(...atlas.manifest.cavities.RV);

    // Septal field: a dome over the septal segments (LV side and RV side move together), 1 mm at its crest.
    const segmentOf = assignSegments(atlas, this.ed);
    const septalShare = segmentField(atlas, segmentOf, SEPTAL_SHARE);
    this.septalField = new Float32Array(this.ed.length);
    const towardLv = scale(this.frame.septal, -1);
    for (const v of atlas.verticesOf("LV_ENDOCARDIAL", "RV_SEPTUM")) {
      const a = Math.min(1, Math.max(0, this.axial[v]));
      const w = Math.max(0, septalShare[v]) * Math.sin(Math.PI * Math.min(1, a / 0.9));
      this.septalField.set(scale(towardLv, w), v * 3);
    }
    const v0 = enclosedVolume(this.ed, this.lvFaces);
    const probe = Float32Array.from(this.ed, (x, i) => x + this.septalField[i]);
    this.septalMlPerMm = Math.max(1e-3, v0 - enclosedVolume(probe, this.lvFaces));

    // LV cavity vertices all have share 1, so its volume is an exact cubic in phaseLV.
    const samples = [0, 1 / 3, 2 / 3, 1].map((s) => {
      this.write(s, 0);
      return enclosedVolume(this.positions, this.lvFaces);
    });
    this.lvCubic = cubicThrough(samples);
    this.write(0, 0);
  }

  /** Mesh cavity volumes at end-diastole / end-systole of the (remodelled) atlas shape, mL. */
  get atlasVolumes(): { lvEd: number; lvEs: number } {
    const [c0, c1, c2, c3] = this.lvCubic;
    return { lvEd: c0, lvEs: c0 + c1 + c2 + c3 };
  }

  /**
   * Deform the mesh so its LV and RV cavities hold the given volumes (mL),
   * with the septum shifted by `septalShift` mL (negative: toward the LV).
   */
  update(lvVolume: number, rvVolume: number, septalShift = 0): void {
    this.septalMm = septalShift < 0 ? -septalShift / this.septalMlPerMm : 0;
    // The septum's share of the LV volume is taken first; the phase supplies the rest.
    let target = lvVolume + this.septalMm * this.septalMlPerMm;
    this.phaseLV = solveCubic(this.lvCubic, target, this.phaseLV);
    // The septal volume is only linear to first order: correct on the measured cavity.
    for (let k = 0; k < 2 && this.septalMm > 0; k++) {
      this.write(this.phaseLV, this.phaseRV);
      const error = enclosedVolume(this.positions, this.lvFaces) - lvVolume;
      if (Math.abs(error) < VOLUME_TOLERANCE_ML) break;
      target -= error;
      this.phaseLV = solveCubic(this.lvCubic, target, this.phaseLV);
    }

    // RV volume depends on both phases (via the septum): secant search on phaseRV.
    const f = (s: number) => {
      this.write(this.phaseLV, s);
      return enclosedVolume(this.positions, this.rvFaces) - rvVolume;
    };
    let s0 = this.phaseRV, f0 = f(s0);
    if (Math.abs(f0) > VOLUME_TOLERANCE_ML) {
      let s1 = s0 + (f0 > 0 ? 0.05 : -0.05), f1 = f(s1);
      for (let k = 0; k < 8 && Math.abs(f1) > VOLUME_TOLERANCE_ML && f1 !== f0; k++) {
        const s2 = clamp(s1 - (f1 * (s1 - s0)) / (f1 - f0));
        s0 = s1; f0 = f1;
        s1 = s2; f1 = f(s1);
      }
      s0 = s1;
    }
    this.phaseRV = s0;
    this.write(this.phaseLV, this.phaseRV);
    if (this.twist !== 0) this.applyTwist();
  }

  /**
   * Wring the ventricles: rotate each vertex about the LV long axis in
   * proportion to its contraction phase and distance from the base. Rotation
   * about the axis leaves cavity volumes unchanged, so it follows the solve.
   */
  private applyTwist(): void {
    const { base, axis } = this.frame;
    const p = this.positions;
    for (let v = 0; v < this.axial.length; v++) {
      const s = this.lvShare[v] * this.phaseLV + (1 - this.lvShare[v]) * this.phaseRV;
      const angle = this.twist * Math.min(1.5, Math.max(0, s)) * Math.min(1, Math.max(0, this.axial[v]));
      if (angle === 0) continue;
      const r = sub([p[v * 3], p[v * 3 + 1], p[v * 3 + 2]], base);
      const cos = Math.cos(angle), sin = Math.sin(angle);
      // Rodrigues' rotation about the (unit) axis.
      const rot = add(add(scale(r, cos), scale(cross(axis, r), sin)), scale(axis, dot(axis, r) * (1 - cos)));
      p.set(add(base, rot), v * 3);
    }
  }

  private write(sLV: number, sRV: number): void {
    const { ed, displacement: d, lvShare: w, positions: out, septalField: f } = this;
    const c = this.septalMm;
    for (let v = 0; v < w.length; v++) {
      const s = w[v] * sLV + (1 - w[v]) * sRV;
      const i = v * 3;
      out[i] = ed[i] + s * d[i] + c * f[i];
      out[i + 1] = ed[i + 1] + s * d[i + 1] + c * f[i + 1];
      out[i + 2] = ed[i + 2] + s * d[i + 2] + c * f[i + 2];
    }
  }
}

/** Coefficients of the cubic through (0, y0), (1/3, y1), (2/3, y2), (1, y3). */
function cubicThrough([y0, y1, y2, y3]: number[]): [number, number, number, number] {
  // Newton forward differences at step h = 1/3, converted to power form.
  const d1 = y1 - y0, d2 = y2 - 2 * y1 + y0, d3 = y3 - 3 * y2 + 3 * y1 - y0;
  // p(s) = y0 + d1·x + d2·x(x−1)/2 + d3·x(x−1)(x−2)/6 with x = 3s.
  const c3 = (d3 / 6) * 27;
  const c2 = (d2 / 2 - d3 / 2) * 9;
  const c1 = (d1 - d2 / 2 + d3 / 3) * 3;
  return [y0, c1, c2, c3];
}

function solveCubic([c0, c1, c2, c3]: [number, number, number, number], target: number, guess: number): number {
  let s = guess;
  for (let k = 0; k < 20; k++) {
    const v = c0 + s * (c1 + s * (c2 + s * c3)) - target;
    if (Math.abs(v) < VOLUME_TOLERANCE_ML * 0.1) break;
    const dv = c1 + s * (2 * c2 + 3 * s * c3);
    if (dv === 0) break;
    s = clamp(s - v / dv);
  }
  return s;
}

function clamp(s: number): number {
  return Math.min(PHASE_MAX, Math.max(PHASE_MIN, s));
}
