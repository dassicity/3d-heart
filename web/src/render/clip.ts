/**
 * Anatomical clipping planes: cut the heart the way an echo or MRI slice does.
 *
 * three.js discards fragments on the negative side of a plane, so each normal
 * points at the half that is kept. Planes are built in the atlas frame from the
 * LV long-axis frame (or, for echo views, from the view planes of
 * geometry/echoViews.ts), then mapped to world space. A thin slice keeps only a
 * slab either side of the plane — a tomographic section, like the echo image.
 */
import * as THREE from "three";
import { SUPERIOR, add, scale, type LvFrame, type Vec3 } from "../geometry/anatomy";
import { echoViewPlane, type EchoAnatomy, type EchoView } from "../geometry/echoViews";

export type ClipMode = "off" | "shortAxis" | "fourChamber" | EchoView;

/** Half-width of the four-chamber slider's travel either side of the LV centre. */
const FOUR_CHAMBER_RANGE_MM = 40;
/** Echo views: how far the position slider moves the plane either side of its anatomical place, mm. */
const ECHO_RANGE_MM = 20;
/** Thickness of a thin slice, mm (about an echo beam's elevational width). */
export const SLICE_MM = 8;

const isEcho = (mode: ClipMode): mode is EchoView => mode !== "off" && mode !== "shortAxis" && mode !== "fourChamber";

/** The cut's plane in the atlas frame: a point on it and the normal toward the kept half. */
function planeOf(mode: Exclude<ClipMode, "off">, position: number, flip: boolean, lv: LvFrame, echo: EchoAnatomy): { point: Vec3; normal: Vec3 } {
  let normal: Vec3;
  let point: Vec3;
  if (mode === "shortAxis") {
    point = add(lv.base, scale(lv.axis, lv.length * position));
    normal = scale(lv.axis, -1); // keep the base side
  } else if (mode === "fourChamber") {
    const centre = add(lv.base, scale(lv.axis, lv.length / 2));
    point = add(centre, scale(lv.fourChamberNormal, (0.5 - position) * 2 * FOUR_CHAMBER_RANGE_MM));
    normal = lv.fourChamberNormal; // keep the posterior half
  } else {
    const v = echoViewPlane(mode, echo);
    normal = v.normal;
    point = add(v.point, scale(normal, (position - 0.5) * 2 * ECHO_RANGE_MM));
  }
  return { point, normal: flip ? scale(normal, -1) : normal };
}

/**
 * The clipping planes for a cut: one (keep the far half) or, as a thin
 * slice, two facing each other a slice-width apart.
 * @param position 0–1. Short axis: base → apex. Four-chamber: posterior → anterior
 *                 offset of the cut, 0.5 = through the LV centre. Echo views: ±20 mm
 *                 about the view's own plane.
 * @param flip     keep the other half.
 */
export function clipPlanes(
  mode: Exclude<ClipMode, "off">,
  position: number,
  flip: boolean,
  slice: boolean,
  lv: LvFrame,
  echo: EchoAnatomy,
  toWorld: (v: Vec3) => THREE.Vector3,
  dirToWorld: (v: Vec3) => THREE.Vector3 = toWorld,
): THREE.Plane[] {
  const { point, normal } = planeOf(mode, position, flip, lv, echo);
  const plane = (n: Vec3, p: Vec3) => new THREE.Plane().setFromNormalAndCoplanarPoint(dirToWorld(n).normalize(), toWorld(p));
  if (!slice) return [plane(normal, point)];
  const half = SLICE_MM / 2;
  return [plane(normal, add(point, scale(normal, -half))), plane(scale(normal, -1), add(point, scale(normal, half)))];
}

/**
 * Camera placement that looks straight down onto the cut face: from the side
 * that was removed, along the plane normal. Short axis keeps the patient's
 * superior as screen-up; four-chamber stands the long axis upright, base up;
 * echo views use their own screen orientation.
 */
export function viewForClip(mode: Exclude<ClipMode, "off">, flip: boolean, lv: LvFrame, echo: EchoAnatomy): { direction: Vec3; up: Vec3 } {
  const sign = flip ? -1 : 1;
  if (mode === "shortAxis") return { direction: scale(lv.axis, sign), up: SUPERIOR };
  if (mode === "fourChamber") return { direction: scale(lv.fourChamberNormal, -sign), up: scale(lv.axis, -1) };
  const v = echoViewPlane(mode, echo);
  return { direction: scale(v.toViewer, sign), up: v.up };
}

export { isEcho };
