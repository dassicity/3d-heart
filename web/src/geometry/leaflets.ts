/**
 * Parametric valve leaflets, hinged on each valve's orifice rim and driven by
 * the simulated valve state.
 *
 * Each leaflet is a patch from its rim arc to a free edge. Shut, the free
 * edges meet at the coaptation point (a Y for three cusps, a line for two);
 * opening swings every leaflet about its hinge toward the flow direction.
 * The swing angle is chosen so the orifice area tracks the simulation:
 * orifice radius ∝ 1 − cos(swing), so swing = acos(1 − √(area fraction)).
 *
 *  - stenosis limits the swing (the valve never opens beyond its area)
 *  - rheumatic doming holds the commissures shut while the bellies bow
 *    downstream (fish-mouth orifice, "hockey-stick" leaflets)
 *  - regurgitation leaves the free edges short of coaptation (a visible gap)
 *  - prolapse bows one segment back upstream while shut; flail everts it
 *  - systolic anterior motion (obstructive HCM) drags the anterior mitral
 *    leaflet's tip into the LV outflow tract, off coaptation
 *
 * Aortic stenosis below the valve adds a membrane in the outflow tract.
 */
import { add, cross, dot, normalize, scale, sub, type ValveId, type Vec3 } from "./anatomy";
import { RingSampler, type AnnulusFrame } from "./annulus";
import { Grid, SurfaceGroup } from "./surfaces";
import type { ValveLook } from "../variabilities/scenario";

const ROWS = 7;
const COLS = 14;
const MEMBRANE_COLS = 32;
/** Forward flow runs along +normal for the outflow valves, −normal for the inflow valves. */
const FLOW_SIGN: Record<ValveId, 1 | -1> = { mitral: -1, aortic: 1, tricuspid: -1, pulmonary: 1 };
/** Mitral anterior leaflet arc, rad. */
const MITRAL_ANTERIOR_ARC = (140 * Math.PI) / 180;

export interface LeafletDrive {
  /** Valve opening from the simulation, 0 shut – 1 fully open. */
  zeta: number;
  areaOpen: number;
  areaClosed: number;
  /** Healthy fully-open area for this valve, cm². */
  areaNormal: number;
  /** 0–1: systolic anterior motion of the anterior leaflet (mitral only). */
  sam?: number;
}

export class ValveLeaflets {
  readonly groups: Record<ValveId, SurfaceGroup>;
  /** Each valve's orientation key (in its plane): mitral anterior leaflet centre, etc. Updated every frame. */
  readonly keys: Record<ValveId, Vec3> = { mitral: [1, 0, 0], aortic: [1, 0, 0], tricuspid: [1, 0, 0], pulmonary: [1, 0, 0] };

  constructor(private readonly looks: Record<ValveId, ValveLook>) {
    const leaflets = (n: number) => Array.from({ length: n }, () => new Grid(ROWS, COLS, false, false));
    this.groups = {
      mitral: new SurfaceGroup(leaflets(looks.mitral.cusps)),
      aortic: new SurfaceGroup([...leaflets(looks.aortic.cusps), new Grid(2, MEMBRANE_COLS, false)]),
      tricuspid: new SurfaceGroup(leaflets(looks.tricuspid.cusps)),
      pulmonary: new SurfaceGroup(leaflets(looks.pulmonary.cusps)),
    };
  }

  update(frames: Record<ValveId, AnnulusFrame>, drive: Record<ValveId, LeafletDrive>): void {
    const toward = (from: ValveId, to: ValveId) => {
      const n = frames[from].normal;
      const d = sub(frames[to].innerCentre, frames[from].innerCentre);
      return normalize(sub(d, scale(n, dot(d, n))));
    };
    // Anatomical orientation: the mitral anterior leaflet faces the aortic valve;
    // the tricuspid septal leaflet faces the septum; an aortic commissure sits at
    // the aorto-mitral continuity; the pulmonary cusps are keyed to the aorta.
    this.writeValve("mitral", frames.mitral, drive.mitral, toward("mitral", "aortic"));
    this.writeValve("aortic", frames.aortic, drive.aortic, toward("aortic", "mitral"));
    this.writeValve("tricuspid", frames.tricuspid, drive.tricuspid, toward("tricuspid", "mitral"));
    this.writeValve("pulmonary", frames.pulmonary, drive.pulmonary, toward("pulmonary", "aortic"));
    this.writeMembrane(frames.aortic, drive.aortic);
  }

  private writeValve(id: ValveId, frame: AnnulusFrame, d: LeafletDrive, key: Vec3): void {
    this.keys[id] = key;
    const look = this.looks[id];
    const group = this.groups[id];
    const n = frame.normal;
    const e1 = key;
    const e2 = normalize(cross(n, e1));
    const ring = new RingSampler(frame.inner, frame.innerCentre, e1, e2);
    const R = frame.innerRadius;
    const flow = scale(n, FLOW_SIGN[id]);

    // Leaflet arcs (angles from e1).
    const arcs: [number, number][] = [];
    if (id === "mitral" && look.cusps === 2) {
      arcs.push([-MITRAL_ANTERIOR_ARC / 2, MITRAL_ANTERIOR_ARC / 2], [MITRAL_ANTERIOR_ARC / 2, 2 * Math.PI - MITRAL_ANTERIOR_ARC / 2]);
    } else {
      // The key direction is a commissure (aortic, pulmonary) or a leaflet centre (tricuspid).
      const start = id === "tricuspid" ? -Math.PI / look.cusps : 0;
      for (let k = 0; k < look.cusps; k++) {
        arcs.push([start + (2 * Math.PI * k) / look.cusps, start + (2 * Math.PI * (k + 1)) / look.cusps]);
      }
    }
    // Coaptation: the centre; for the mitral valve shifted posteriorly (the anterior leaflet is longer).
    const coapt = id === "mitral" ? add(frame.innerCentre, scale(e1, -0.22 * R)) : frame.innerCentre;

    const openFraction = Math.min(1, d.zeta * (d.areaOpen / d.areaNormal));
    const gap = 0.9 * Math.sqrt(Math.min(1, d.areaClosed / d.areaNormal));
    const fusion = 0.85 * look.doming;

    arcs.forEach(([ta, tb], g) => {
      const commA = ring.at(ta), commB = ring.at(tb);
      for (let c = 0; c < COLS; c++) {
        const s = c / (COLS - 1);
        const rim = ring.at(ta + s * (tb - ta));
        const edge = s < 0.5 ? lerp(commA, coapt, 2 * s) : lerp(coapt, commB, 2 * s - 1);
        const bellyShape = Math.sin(Math.PI * s);
        const shut = lerp(edge, rim, gap * bellyShape);
        const toEdge = sub(shut, rim);
        const L = Math.max(1e-3, Math.hypot(...toEdge));
        const inward = scale(toEdge, 1 / L);
        // Commissural fusion keeps the leaflet edges near the commissures shut.
        const f = openFraction * (1 - fusion * (1 - bellyShape));
        const swing = Math.min(1.5, Math.acos(Math.max(-1, 1 - Math.sqrt(Math.max(0, f)))));
        // At a commissure the leaflet has zero length: any direction will do, but it must be finite.
        const dir = L < 1e-2 ? flow : normalize(add(scale(inward, Math.cos(swing)), scale(flow, Math.sin(swing))));

        const sam = id === "mitral" && g === 0 ? (d.sam ?? 0) : 0;
        const prolapse =
          g === look.prolapseLeaflet && look.prolapseDepth > 0
            ? look.prolapseDepth * Math.exp(-(((s - (look.prolapseSegment + 0.5) / 3) / 0.16) ** 2)) * (1 - d.zeta)
            : 0;

        for (let r = 0; r < ROWS; r++) {
          const t = r / (ROWS - 1);
          const bow = Math.sin(Math.PI * t) * bellyShape * L;
          let p = add(rim, scale(dir, t * L));
          // Shut leaflets billow slightly upstream under the closing pressure.
          p = add(p, scale(flow, -0.12 * (1 - d.zeta) * bow));
          // Rheumatic doming: bellies bow downstream while the tips are held.
          p = add(p, scale(flow, 0.4 * look.doming * d.zeta * bow));
          // Prolapse / flail: the segment bows back upstream, tip first.
          p = add(p, scale(flow, -0.55 * prolapse * t * L));
          // SAM: the anterior leaflet's distal half is pulled into the LV and toward the outflow tract.
          if (sam > 0) p = add(p, scale(add(scale(flow, 0.5), scale(e1, 0.55)), sam * t * t * bellyShape * L));
          group.set(g, r * COLS + c, p);
        }
      }
    });
  }

  /** Subvalvular membrane (aortic stenosis below the valve), or collapsed out of sight. */
  private writeMembrane(frame: AnnulusFrame, d: LeafletDrive): void {
    const group = this.groups.aortic;
    const g = group.grids.length - 1;
    const active = this.looks.aortic.level === 1;
    const n = frame.normal;
    const centre = add(frame.innerCentre, scale(n, -9));
    const hole = active ? Math.sqrt(d.areaOpen / Math.PI) * 10 : 0; // cm² → mm radius
    const outer = active ? frame.innerRadius * 1.15 : 0;
    for (let c = 0; c < MEMBRANE_COLS; c++) {
      const th = (2 * Math.PI * c) / MEMBRANE_COLS;
      const dir = add(scale(frame.e1, Math.cos(th)), scale(frame.e2, Math.sin(th)));
      group.set(g, c, add(centre, scale(dir, outer)));
      group.set(g, MEMBRANE_COLS + c, add(centre, scale(dir, Math.min(hole, outer))));
    }
  }
}

function lerp(a: Vec3, b: Vec3, t: number): Vec3 {
  return add(a, scale(sub(b, a), t));
}
