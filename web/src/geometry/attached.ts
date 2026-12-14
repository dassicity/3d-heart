/**
 * Parametric anatomy attached to the atlas ventricles: both atria with their
 * appendages, the pulmonary veins, the venae cavae, the aorta with its arch
 * branches, and the pulmonary artery with its branches.
 *
 * None of this comes from the atlas, which models the ventricles only. Every
 * part is a parametric shape standing on a real labelled valve annulus, so it
 * sits where the anatomy sits and moves with the beating ventricles. Atrial
 * size follows the simulated atrial volume exactly; vessel calibre pulses with
 * simulated pressure. The viewer labels these parts as parametric.
 */
import { add, cross, dot, normalize, scale, sub, type ValveId, type Vec3 } from "./anatomy";
import { resampleRing, type AnnulusFrame } from "./annulus";
import { Grid, SurfaceGroup, catmullRom, resamplePath, smoothstep, writeTube } from "./surfaces";

export type AttachedPartId = "la" | "ra" | "pulmonaryVeins" | "cavae" | "aorta" | "pulmonaryArtery";
export const ATTACHED_PART_IDS: readonly AttachedPartId[] = ["la", "ra", "pulmonaryVeins", "cavae", "aorta", "pulmonaryArtery"];

export interface AttachedInputs {
  frames: Record<ValveId, AnnulusFrame>;
  /** Simulated atrial volumes, mL. */
  laVolume: number;
  raVolume: number;
  /** Simulated pressures, mmHg (vessel calibre pulses with them). */
  aorticPressure: number;
  pulmonaryPressure: number;
  /** Supravalvular aortic stenosis: lumen radius at the narrowing, mm (undefined: none). */
  supravalvularRadius?: number;
  /** Fibrillating atria quiver instead of contracting; `time` (s) drives the quiver. */
  fibrillating?: boolean;
  time?: number;
  /** Aortic root dilation: extra sinus diameter, mm (Marfan, root aneurysm). */
  aorticRootMm?: number;
  /** Coarctation: lumen radius at the isthmus, mm (undefined: none). */
  coarctationRadius?: number;
  /** Aortic dissection flap: 0 none, 1 from the root (type A), 2 beyond the arch (type B). */
  dissection?: number;
  /** Interatrial septum bowing into the LA (+) or RA (−), mm (septal aneurysm swinging with the pressure difference). */
  septalBulge?: number;
}

// Patient directions in the atlas frame (LPS).
const LEFT: Vec3 = [1, 0, 0];
const RIGHT: Vec3 = [-1, 0, 0];
const ANT: Vec3 = [0, -1, 0];
const POST: Vec3 = [0, 1, 0];
const SUP: Vec3 = [0, 0, 1];
const INF: Vec3 = [0, 0, -1];
const mix = (...terms: [Vec3, number][]): Vec3 => normalize(terms.reduce<Vec3>((s, [v, w]) => add(s, scale(v, w)), [0, 0, 0]));

const SAC_ROWS = 16;
/** Amplitude of the fibrillating atrial wall's ripple, mm. */
const QUIVER_MM = 0.9;
const SAC_COLS = 48;
const VESSEL_COLS = 32;
const BRANCH_COLS = 20;

/** An atrium: a dome standing on its valve ring, leaning toward where the real chamber lies. */
interface SacShape {
  /** Height along the annulus normal at scale 1, mm. */
  height: number;
  /** Body semi-axes at scale 1: `a` along the lean direction, `b` across it, mm. */
  a: number;
  b: number;
  /** Fraction of the height over which the ring flares into the body. */
  flare: number;
  /** Patient direction the chamber leans toward (projected into the annulus plane). */
  lean: Vec3;
  /** How far it leans, as a fraction of height. */
  leanAmount: number;
}

// The LA sits posterior and superior on the base, wider side-to-side (b) than along its lean (a).
const LA_SHAPE: SacShape = { height: 28, a: 22, b: 29, flare: 0.3, lean: mix([SUP, 1], [POST, 0.2]), leanAmount: 0.45 };
const RA_SHAPE: SacShape = { height: 32, a: 24, b: 22, flare: 0.3, lean: mix([RIGHT, 1], [SUP, 0.3]), leanAmount: 0.35 };

class Sac {
  /** Current size scale; solved each frame so the enclosed volume matches the simulation. */
  scale = 1;
  /** AF: a fine, fast, disorganised ripple of the wall (does not change the fitted volume meaningfully). */
  quiver: { amplitude: number; time: number } | null = null;
  /** A local bulge of the wall along its outward direction: at angle θ and height u, mm (negative dents inward). */
  bulge: { theta: number; u: number; mm: number } | null = null;
  private frame!: AnnulusFrame;
  private e1!: Vec3;
  private e2!: Vec3;
  private ring!: Vec3[];

  constructor(private readonly shape: SacShape, private readonly group: SurfaceGroup, private readonly g: number) {}

  /** Stand the sac on this frame's ring and resize it to hold `volume` mL. */
  fit(frame: AnnulusFrame, volume: number): void {
    this.frame = frame;
    const n = frame.normal;
    this.e1 = normalize(sub(this.shape.lean, scale(n, dot(this.shape.lean, n))));
    this.e2 = cross(n, this.e1);
    this.ring = resampleRing(frame, SAC_COLS, this.e1, this.e2);

    // Secant search on scale; volume grows monotonically with it.
    const f = (s: number) => {
      this.scale = s;
      this.write();
      return this.volume() - volume;
    };
    let s0 = this.scale, f0 = f(s0);
    let s1 = s0 * (f0 > 0 ? 0.97 : 1.03), f1 = f(s1);
    for (let k = 0; k < 10 && Math.abs(f1) > 0.05 && f1 !== f0; k++) {
      const s2 = Math.min(4, Math.max(0.2, s1 - (f1 * (s1 - s0)) / (f1 - f0)));
      s0 = s1; f0 = f1;
      s1 = s2; f1 = f(s1);
    }
    this.scale = s1;
    this.write();
  }

  /** Surface point at height fraction u ∈ [0, 1] and angle θ (from the lean direction). */
  point(u: number, theta: number): Vec3 {
    const { shape, frame, scale: s } = this;
    const beta = smoothstep(0, shape.flare, u);
    const dome = u <= shape.flare ? 1 : Math.sqrt(Math.max(0, 1 - ((u - shape.flare) / (1 - shape.flare)) ** 2));
    const body = add(scale(this.e1, s * shape.a * Math.cos(theta)), scale(this.e2, s * shape.b * Math.sin(theta)));
    const ring = sub(this.ringAt(theta), frame.centre);
    let p = add(add(this.axis(u), scale(ring, 1 - beta)), scale(body, beta * dome));
    if (this.quiver && u > 0) {
      const q = this.quiver;
      const ripple = Math.sin(2 * Math.PI * 7.3 * q.time + 5 * theta + 9 * u) * Math.sin(2 * Math.PI * 5.1 * q.time - 3 * theta);
      p = add(p, scale(normalize(body), q.amplitude * ripple * Math.sin(Math.PI * u)));
    }
    if (this.bulge && u > 0) {
      const b = this.bulge;
      let dTheta = Math.abs(theta - b.theta) % (2 * Math.PI);
      if (dTheta > Math.PI) dTheta = 2 * Math.PI - dTheta;
      const w = Math.exp(-((dTheta / 0.45) ** 2) - ((u - b.u) / 0.22) ** 2);
      p = add(p, scale(normalize(body), b.mm * w));
    }
    return p;
  }

  /** Outward direction from the sac's axis at (u, θ). */
  outward(u: number, theta: number): Vec3 {
    return normalize(sub(this.point(u, theta), this.axis(u)));
  }

  /** Angle θ of a patient direction, in this sac's frame. */
  angleOf(direction: Vec3): number {
    return Math.atan2(dot(direction, this.e2), dot(direction, this.e1));
  }

  private axis(u: number): Vec3 {
    const { shape, frame, scale: s } = this;
    const h = s * shape.height;
    return add(add(frame.centre, scale(frame.normal, h * u)), scale(this.e1, s * shape.leanAmount * shape.height * u ** 1.5));
  }

  private ringAt(theta: number): Vec3 {
    let x = ((theta / (2 * Math.PI)) * SAC_COLS) % SAC_COLS;
    if (x < 0) x += SAC_COLS;
    const j = Math.floor(x), f = x - j;
    const a = this.ring[j], b = this.ring[(j + 1) % SAC_COLS];
    return add(a, scale(sub(b, a), f));
  }

  private write(): void {
    for (let r = 0; r < SAC_ROWS; r++) {
      for (let c = 0; c < SAC_COLS; c++) {
        this.group.set(this.g, r * SAC_COLS + c, this.point(r / SAC_ROWS, (2 * Math.PI * c) / SAC_COLS));
      }
    }
    this.group.set(this.g, SAC_ROWS * SAC_COLS, this.point(1, 0));
  }

  /** Enclosed volume, mL, closing the base across the valve ring. */
  private volume(): number {
    const pos = this.group.positions;
    const grid = this.group.grids[this.g];
    const base = this.offset() * 3;
    const at = (v: number): Vec3 => [pos[base + v * 3], pos[base + v * 3 + 1], pos[base + v * 3 + 2]];
    let vol = 0;
    const tri = (a: Vec3, b: Vec3, c: Vec3) => (vol += dot(a, cross(b, c)));
    for (let k = 0; k < grid.indices.length; k += 3) tri(at(grid.indices[k]), at(grid.indices[k + 1]), at(grid.indices[k + 2]));
    const c0 = this.frame.centre;
    for (let c = 0; c < SAC_COLS; c++) tri(c0, at(c), at((c + 1) % SAC_COLS));
    return Math.abs(vol) / 6 / 1000;
  }

  private offset(): number {
    let o = 0;
    for (let i = 0; i < this.g; i++) o += this.group.grids[i].vertexCount;
    return o;
  }
}

export type AnchorId = "la" | "ra" | "aorta" | "pulmonaryArtery";

/** Points the flow jets and drawn masses attach to, updated every frame. */
export interface AttachedLandmarks {
  /** Where the two atria face each other (interatrial septum), on the LA and RA walls. */
  septumLA: Vec3;
  septumRA: Vec3;
  /** Tip of the LA appendage. */
  appendageTip: Vec3;
  /** The aortic isthmus (just beyond the left subclavian) and the pulmonary bifurcation. */
  isthmus: Vec3;
  pulmonaryFork: Vec3;
}

export class AttachedAnatomy {
  readonly groups: Record<AttachedPartId, SurfaceGroup>;
  /** Label anchor points on the surface of each main part, updated every frame. */
  readonly anchors: Record<AnchorId, Vec3> = { la: [0, 0, 0], ra: [0, 0, 0], aorta: [0, 0, 0], pulmonaryArtery: [0, 0, 0] };
  readonly landmarks: AttachedLandmarks = { septumLA: [0, 0, 0], septumRA: [0, 0, 0], appendageTip: [0, 0, 0], isthmus: [0, 0, 0], pulmonaryFork: [0, 0, 0] };
  /** Aortic root diameter at the sinuses of Valsalva, mm (what echo reports as "aortic root"). */
  aorticRootDiameter = 0;
  private readonly la: Sac;
  private readonly ra: Sac;

  constructor() {
    const sac = () => new Grid(SAC_ROWS, SAC_COLS, true);
    this.groups = {
      la: new SurfaceGroup([sac(), new Grid(14, BRANCH_COLS, true)]),
      ra: new SurfaceGroup([sac(), new Grid(12, BRANCH_COLS, true)]),
      pulmonaryVeins: new SurfaceGroup([0, 1, 2, 3].map(() => new Grid(8, 16, false))),
      cavae: new SurfaceGroup([new Grid(12, 24, false), new Grid(10, 24, false)]),
      // Trunk, three arch branches, and a dissection flap (collapsed onto the centreline when absent).
      aorta: new SurfaceGroup([new Grid(56, VESSEL_COLS, false), ...[0, 1, 2].map(() => new Grid(8, 14, false)), new Grid(40, 3, false, false)]),
      pulmonaryArtery: new SurfaceGroup([new Grid(20, VESSEL_COLS, false), new Grid(18, BRANCH_COLS, false), new Grid(18, BRANCH_COLS, false)]),
    };
    this.la = new Sac(LA_SHAPE, this.groups.la, 0);
    this.ra = new Sac(RA_SHAPE, this.groups.ra, 0);
  }

  update(input: AttachedInputs): void {
    const quiver = input.fibrillating ? { amplitude: QUIVER_MM, time: input.time ?? 0 } : null;
    this.la.quiver = quiver;
    this.ra.quiver = quiver;
    // The atria face each other roughly right–left: the LA's septal wall faces right, the RA's faces left and back.
    const bulge = input.septalBulge ?? 0;
    this.la.bulge = null;
    this.ra.bulge = null;
    this.la.fit(input.frames.mitral, input.laVolume);
    this.ra.fit(input.frames.tricuspid, input.raVolume);
    const laSeptal = this.la.angleOf(mix([RIGHT, 1], [ANT, 0.3])), raSeptal = this.ra.angleOf(mix([LEFT, 1], [POST, 0.6]));
    if (bulge !== 0) {
      // Bowing into the LA dents the LA's septal wall and swells the RA's (and vice versa); refit so volumes hold.
      this.la.bulge = { theta: laSeptal, u: 0.45, mm: -bulge };
      this.ra.bulge = { theta: raSeptal, u: 0.45, mm: bulge };
      this.la.fit(input.frames.mitral, input.laVolume);
      this.ra.fit(input.frames.tricuspid, input.raVolume);
    }
    this.landmarks.septumLA = this.la.point(0.45, laSeptal);
    this.landmarks.septumRA = this.ra.point(0.45, raSeptal);
    this.anchors.la = this.la.point(0.7, this.la.angleOf(POST));
    this.anchors.ra = this.ra.point(0.6, this.ra.angleOf(RIGHT));
    this.writeLeftAtrialBranches();
    this.writeRightAtrialBranches();
    this.writeAorta(input.frames.aortic, input.aorticPressure, input.supravalvularRadius, input.aorticRootMm ?? 0, input.coarctationRadius, input.dissection ?? 0);
    this.writePulmonaryArtery(input.frames.pulmonary, input.pulmonaryPressure);
  }

  /** Current atrial size scales (1 = the default shape), for diagnostics. */
  get atrialScales(): { la: number; ra: number } {
    return { la: this.la.scale, ra: this.ra.scale };
  }

  private writeLeftAtrialBranches(): void {
    const la = this.la;
    // Left atrial appendage: a hooked finger off the anterolateral wall, draping toward the ventricle.
    {
      const th = la.angleOf(mix([ANT, 1], [LEFT, 1]));
      const u = 0.5;
      const s0 = la.point(u, th), out = la.outward(u, th);
      const down = scale(normalize(sub(la.point(0, th), la.point(1, th))), 1);
      const k = la.scale;
      const ctrl = [
        add(s0, scale(out, -4)),
        add(s0, scale(out, 7 * k)),
        add(add(s0, scale(out, 15 * k)), scale(down, 5 * k)),
        add(add(s0, scale(out, 21 * k)), scale(down, 12 * k)),
      ];
      const path = resamplePath(catmullRom(ctrl, 6), 14);
      writeTube(this.groups.la, 1, { path, radius: (f) => k * (9 - 6 * f) });
      this.landmarks.appendageTip = path[path.length - 3];
    }
    // Pulmonary veins: four short trunks leaving the posterior wall, two each side.
    const veins: [Vec3, number][] = [
      [mix([POST, 1], [LEFT, 0.8], [SUP, 0.35]), 0.62],
      [mix([POST, 1], [LEFT, 0.8], [INF, 0.35]), 0.35],
      [mix([POST, 1], [RIGHT, 0.8], [SUP, 0.35]), 0.62],
      [mix([POST, 1], [RIGHT, 0.8], [INF, 0.35]), 0.35],
    ];
    veins.forEach(([dir, u], g) => {
      const th = la.angleOf(dir);
      const s0 = la.point(u, th);
      const d = normalize(add(scale(la.outward(u, th), 0.5), dir));
      writeTube(this.groups.pulmonaryVeins, g, {
        path: resamplePath([add(s0, scale(d, -3)), add(s0, scale(d, 17))], 8),
        radius: () => 6.5,
      });
    });
  }

  private writeRightAtrialBranches(): void {
    const ra = this.ra;
    // Right atrial appendage: broad and blunt, reaching anteriorly toward the aortic root.
    {
      const th = ra.angleOf(mix([ANT, 1], [LEFT, 0.6], [SUP, 0.4]));
      const u = 0.55;
      const s0 = ra.point(u, th), out = ra.outward(u, th);
      const k = ra.scale;
      const ctrl = [add(s0, scale(out, -4)), add(s0, scale(out, 8 * k)), add(add(s0, scale(out, 15 * k)), scale(SUP, 4 * k)), add(add(s0, scale(out, 20 * k)), scale(SUP, 7 * k))];
      writeTube(this.groups.ra, 1, { path: resamplePath(catmullRom(ctrl, 6), 12), radius: (f) => k * (12 - 8 * f) });
    }
    // Superior and inferior venae cavae.
    const cava = (g: number, dir: Vec3, u: number, length: number, radius: number) => {
      const th = ra.angleOf(dir);
      const s0 = ra.point(u, th);
      const d = normalize(add(scale(ra.outward(u, th), 0.3), dir));
      writeTube(this.groups.cavae, g, {
        path: resamplePath([add(s0, scale(d, -5)), add(s0, scale(d, length))], this.groups.cavae.grids[g].rows),
        radius: () => radius,
      });
    };
    cava(0, mix([SUP, 1], [POST, 0.15]), 0.8, 42, 10);
    cava(1, mix([INF, 1], [POST, 0.5]), 0.25, 24, 12);
  }

  private writeAorta(frame: AnnulusFrame, pressure: number, pinch: number | undefined, rootMm: number, coarctation: number | undefined, dissection: number): void {
    const { centre: c, normal: n, radius: r0 } = frame;
    const pulse = 1 + 0.0012 * (pressure - 95);
    const up = mix([n, 0.6], [SUP, 0.8], [ANT, 0.2]);
    const p1 = add(c, scale(n, 10));
    const p2 = add(p1, scale(up, 30));
    const p3 = add(add(add(p2, scale(SUP, 14)), scale(LEFT, 10)), scale(POST, 6));
    const p4 = add(add(add(p3, scale(LEFT, 18)), scale(POST, 16)), scale(SUP, 2));
    const p5 = add(add(add(p4, scale(LEFT, 6)), scale(POST, 14)), scale(INF, 10));
    const p6 = add(add(p5, scale(POST, 4)), scale(INF, 22));
    const grid = this.groups.aorta.grids[0];
    const path = resamplePath(catmullRom([c, p1, p2, p3, p4, p5, p6], 10), grid.rows);
    // Root → sinus bulge → sinotubular junction → ascending → arch → descending.
    const root = rootMm / 2; // extra radius at the sinuses, fading up the ascending aorta
    const profile: [number, number][] = [[0, r0], [0.05, r0 * 1.3 + root], [0.1, r0 * 1.05 + 0.8 * root], [0.25, 14.5 + 0.5 * root], [0.6, 13], [1, 11]];
    const radius = (f: number) => {
      let r = interp(profile, f) * (f < 0.1 ? 1 : pulse);
      // Supravalvular stenosis: an hourglass narrowing at the sinotubular junction.
      if (pinch !== undefined) r -= Math.max(0, r - pinch) * Math.exp(-(((f - 0.13) / 0.035) ** 2));
      // Coarctation: a shelf-like narrowing at the isthmus, just beyond the left subclavian.
      if (coarctation !== undefined) r -= Math.max(0, r - coarctation) * Math.exp(-(((f - ISTHMUS) / 0.03) ** 2));
      return r;
    };
    this.aorticRootDiameter = 2 * radius(0.05);
    writeTube(this.groups.aorta, 0, {
      path,
      radius,
      startRing: resampleRing(frame, VESSEL_COLS),
      blendRows: 3,
      startNormal: frame.e1,
    });
    const ascending = path[Math.round(0.28 * (path.length - 1))];
    this.anchors.aorta = add(ascending, scale(RIGHT, 14.5 * pulse));
    this.landmarks.isthmus = path[Math.round(ISTHMUS * (path.length - 1))];
    this.writeDissectionFlap(path, radius, dissection);
    // Arch branches: brachiocephalic, left common carotid, left subclavian.
    [[0.52, 6], [0.58, 4.5], [0.64, 5]].forEach(([f, r], i) => {
      const base = path[Math.round(f * (path.length - 1))];
      const d = mix([SUP, 1], [LEFT, 0.1 * i]);
      writeTube(this.groups.aorta, i + 1, {
        path: resamplePath([base, add(base, scale(d, 20))], 8),
        radius: () => r * pulse,
      });
    });
  }

  /**
   * The intimal flap of an aortic dissection: a ribbon splitting the lumen into
   * true and false channels, spiralling slowly along the vessel. Collapsed onto
   * the centreline (invisible) when there is no dissection.
   */
  private writeDissectionFlap(path: Vec3[], radius: (f: number) => number, type: number): void {
    const g = this.groups.aorta.grids[4];
    const start = type === 1 ? 0.12 : type === 2 ? ISTHMUS + 0.03 : 0;
    for (let r = 0; r < g.rows; r++) {
      const f = start + ((1 - start) * r) / (g.rows - 1);
      const i = Math.min(path.length - 2, Math.round(f * (path.length - 1)));
      const c = path[i];
      const t = normalize(sub(path[i + 1], path[i]));
      const ref = Math.abs(dot(t, SUP)) > 0.9 ? LEFT : SUP;
      const u0 = normalize(cross(t, ref)), w0 = cross(t, u0);
      const twist = 2.2 * f;
      const u = add(scale(u0, Math.cos(twist)), scale(w0, Math.sin(twist)));
      const w = cross(t, u);
      const half = type === 0 ? 0 : 0.92 * radius(f);
      // A chord off-centre, so the false lumen is the larger crescent.
      const centre = add(c, scale(w, type === 0 ? 0 : 0.25 * radius(f)));
      for (let k = 0; k < g.cols; k++) this.groups.aorta.set(4, r * g.cols + k, add(centre, scale(u, half * (2 * (k / (g.cols - 1)) - 1))));
    }
  }

  private writePulmonaryArtery(frame: AnnulusFrame, pressure: number): void {
    const { centre: c, normal: n, radius: r0 } = frame;
    const pulse = 1 + 0.004 * (pressure - 15);
    const dir = mix([n, 1], [POST, 0.3], [LEFT, 0.25]);
    const p1 = add(c, scale(n, 10));
    const fork = add(p1, scale(dir, 22));
    const trunk = this.groups.pulmonaryArtery.grids[0];
    writeTube(this.groups.pulmonaryArtery, 0, {
      path: resamplePath(catmullRom([c, p1, fork], 8), trunk.rows),
      radius: (f) => (f < 0.1 ? r0 + (13.5 - r0) * (f / 0.1) : 13.5 * pulse),
      startRing: resampleRing(frame, VESSEL_COLS),
      blendRows: 3,
      startNormal: frame.e1,
    });
    this.anchors.pulmonaryArtery = add(fork, scale(ANT, 13.5 * pulse));
    this.landmarks.pulmonaryFork = fork;
    const start = add(fork, scale(dir, -6));
    const branch = (g: number, ctrl: Vec3[], r: number) =>
      writeTube(this.groups.pulmonaryArtery, g, {
        path: resamplePath(catmullRom([start, ...ctrl], 6), this.groups.pulmonaryArtery.grids[g].rows),
        radius: (f) => r * (1 - 0.15 * f) * pulse,
      });
    const at = (...t: [Vec3, number][]) => t.reduce<Vec3>((s, [v, w]) => add(s, scale(v, w)), fork);
    branch(1, [at([LEFT, 10], [POST, 6], [SUP, 3]), at([LEFT, 22], [POST, 14], [SUP, 2]), at([LEFT, 32], [POST, 20], [INF, 4])], 10);
    branch(2, [at([RIGHT, 10], [POST, 8]), at([RIGHT, 24], [POST, 14], [INF, 2]), at([RIGHT, 40], [POST, 16], [INF, 6])], 10.5);
  }
}

/** Where the isthmus sits along the aortic centreline (0 root → 1 descending). */
const ISTHMUS = 0.7;

/** Piecewise-linear interpolation through (x, y) knots sorted by x. */
function interp(knots: [number, number][], x: number): number {
  if (x <= knots[0][0]) return knots[0][1];
  for (let i = 1; i < knots.length; i++) {
    if (x <= knots[i][0]) {
      const [x0, y0] = knots[i - 1], [x1, y1] = knots[i];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return knots[knots.length - 1][1];
}
