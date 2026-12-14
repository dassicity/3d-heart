/**
 * Standard transthoracic echo views as planes through the heart, built from
 * its own anatomy (LV long axis, valve centres), each with the screen
 * orientation sonographers use:
 *
 *   PLAX   the LV long axis through the aortic valve; apex left, aorta right,
 *          anterior (RV) at the top
 *   PSAX   perpendicular to the long axis at the aortic valve, the mitral
 *          valve, the papillary muscles or the apex; seen from below (apex),
 *          anterior up, patient's left on the right
 *   A4C    the long axis through both ventricles and atria; apex at the top,
 *          LV on the right
 *   A2C    the long axis through the anterior and inferior walls (no RV);
 *          apex up, anterior wall on the right
 *   A3C    the apical long axis (the PLAX plane from the apex); apex up,
 *          outflow tract on the right
 */
import { add, cross, dot, normalize, scale, sub, type LvFrame, type ValveId, type Vec3 } from "./anatomy";

export type EchoView = "plax" | "psaxAv" | "psaxMv" | "psaxPm" | "psaxApex" | "a4c" | "a2c" | "a3c";

export const ECHO_VIEWS: Record<EchoView, string> = {
  plax: "PLAX · parasternal long axis",
  psaxAv: "PSAX · aortic valve level",
  psaxMv: "PSAX · mitral valve level",
  psaxPm: "PSAX · papillary muscle level",
  psaxApex: "PSAX · apical level",
  a4c: "A4C · apical four-chamber",
  a2c: "A2C · apical two-chamber",
  a3c: "A3C · apical long axis",
};

export interface EchoAnatomy {
  lv: LvFrame;
  /** Valve orifice centres (atlas frame). */
  centres: Record<ValveId, Vec3>;
}

export interface ViewPlane {
  /** A point on the imaging plane. */
  point: Vec3;
  /** Plane normal, pointing away from the viewer (into the half that is kept). */
  normal: Vec3;
  /** Direction from the heart toward the viewer, and screen-up (atlas frame). */
  toViewer: Vec3;
  up: Vec3;
}

const ANTERIOR: Vec3 = [0, -1, 0];
const LEFT: Vec3 = [1, 0, 0];

/** `v` with its component along unit `n` removed, normalised. */
const perp = (v: Vec3, n: Vec3): Vec3 => normalize(sub(v, scale(n, dot(v, n))));

/**
 * Pick the viewer direction (±n) so that screen-right (up × toward-viewer)
 * points along `right`.
 */
function orient(point: Vec3, n: Vec3, up: Vec3, right: Vec3): ViewPlane {
  const toViewer = dot(cross(up, n), right) >= 0 ? n : scale(n, -1);
  return { point, normal: scale(toViewer, -1), toViewer, up };
}

export function echoViewPlane(view: EchoView, a: EchoAnatomy): ViewPlane {
  const { lv, centres } = a;
  const axis = lv.axis; // base → apex
  const at = (fraction: number) => add(lv.base, scale(axis, fraction * lv.length));
  const toAorta = perp(sub(centres.aortic, lv.base), axis);
  const anterior = perp(ANTERIOR, axis);
  switch (view) {
    case "plax": {
      const n = normalize(cross(axis, toAorta));
      // Anterior up, apex on the left (so base and aorta on the right).
      return orient(at(0.3), n, perp(ANTERIOR, n), scale(axis, -1));
    }
    case "a3c": {
      const n = normalize(cross(axis, toAorta));
      return orient(at(0.3), n, axis, toAorta);
    }
    case "a4c": {
      const septal = perp(lv.septal, axis);
      const n = normalize(cross(axis, septal));
      // LV lateral wall on the right: away from the septum.
      return orient(at(0.4), n, axis, scale(septal, -1));
    }
    case "a2c": {
      const n = normalize(cross(axis, anterior));
      return orient(at(0.4), n, axis, anterior);
    }
    default: {
      // Short axis: seen from the apex, anterior up, patient's left on the right.
      const point = view === "psaxAv" ? centres.aortic : at({ psaxMv: 0.12, psaxPm: 0.45, psaxApex: 0.75 }[view]);
      return orient(point, axis, anterior, perp(LEFT, axis));
    }
  }
}

/** Screen-right direction of a view plane (atlas frame). */
export function screenRight(p: ViewPlane): Vec3 {
  return normalize(cross(p.up, p.toViewer));
}
