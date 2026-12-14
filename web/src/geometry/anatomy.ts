/**
 * Anatomical reference frames derived from the atlas's labelled surfaces.
 *
 * Everything here is computed from vertex positions plus the frozen landmark
 * indices (FINDINGS.md §5), so it stays valid for any generated shape. Vectors
 * are in the atlas frame: LPS millimetres.
 */
import type { Atlas } from "./atlas";

export type Vec3 = [number, number, number];

export const VALVES = [
  { id: "mitral", label: "Mitral", plane: "MITRAL_VALVE", rim: "MITRAL_VALVE_CUT" },
  { id: "aortic", label: "Aortic", plane: "AORTA_VALVE", rim: "AORTA_VALVE_CUT" },
  { id: "tricuspid", label: "Tricuspid", plane: "TRICUSPID_VALVE", rim: "TRICUSPID_VALVE_CUT" },
  // Sic: the template spells this one with a double underscore.
  { id: "pulmonary", label: "Pulmonary", plane: "PULMONARY_VALVE", rim: "PULMONARY_VALVE__CUT" },
] as const;

export type ValveId = (typeof VALVES)[number]["id"];

/** LPS direction pointing from the patient's back to their front. */
export const ANTERIOR: Vec3 = [0, -1, 0];
export const SUPERIOR: Vec3 = [0, 0, 1];

export interface LvFrame {
  /** Mitral annulus centroid. */
  base: Vec3;
  apex: Vec3;
  /** Unit long axis, base → apex. */
  axis: Vec3;
  length: number;
  /** Unit vector from the LV lateral wall toward the septum, ⟂ axis. */
  septal: Vec3;
  /** Unit normal of the four-chamber plane (contains axis and septal), pointing posterior. */
  fourChamberNormal: Vec3;
}

export function lvFrame(atlas: Atlas, positions: ArrayLike<number>): LvFrame {
  const base = centroid(positions, atlas.verticesOf("MITRAL_VALVE", "MITRAL_VALVE_CUT"));
  const apex = vertex(positions, atlas.landmarks.APEX);
  const toApex = sub(apex, base);
  const length = norm(toApex);
  const axis = scale(toApex, 1 / length);

  const across = sub(vertex(positions, atlas.landmarks.LV_ENDO_SEPTAL),
                     vertex(positions, atlas.landmarks.LV_ENDO_LATERAL));
  const septal = normalize(sub(across, scale(axis, dot(across, axis))));

  let fourChamberNormal = normalize(cross(axis, septal));
  if (dot(fourChamberNormal, ANTERIOR) > 0) fourChamberNormal = scale(fourChamberNormal, -1);

  return { base, apex, axis, length, septal, fourChamberNormal };
}

export function centroid(positions: ArrayLike<number>, indices: ArrayLike<number>): Vec3 {
  const c: Vec3 = [0, 0, 0];
  for (let k = 0; k < indices.length; k++) {
    const i = indices[k] * 3;
    c[0] += positions[i];
    c[1] += positions[i + 1];
    c[2] += positions[i + 2];
  }
  return scale(c, 1 / indices.length);
}

export function vertex(positions: ArrayLike<number>, index: number): Vec3 {
  return [positions[index * 3], positions[index * 3 + 1], positions[index * 3 + 2]];
}

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
export const normalize = (a: Vec3): Vec3 => scale(a, 1 / norm(a));
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
