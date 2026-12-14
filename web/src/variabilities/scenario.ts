/**
 * A scenario: everything a variability can change, in one object.
 *
 *   circulation  the 0-D physiology parameters (sim/params.ts)
 *   remodel      chronic geometric remodelling of the ventricles
 *   wallMotion   how the walls move through the beat (drawn only)
 *   anatomy      the population shape-mode weights the ventricles are drawn from
 *   looks        how each valve is drawn (cusps, thickening, doming, prolapse…)
 *   structures   drawn-only structures: pericardium, masses, aortic root and flap, fat
 *   display      where the heart sits in the chest (mirror image, axis)
 *
 * Variabilities never edit a scenario directly: they emit effects on dotted
 * paths ("circulation.valves.aortic.areaOpen", "remodel.lvWall"), and the
 * composer applies them to a fresh healthy scenario with explicit rules.
 */
import type { ValveId } from "../geometry/anatomy";
import { healthyAdult, type CirculationParams } from "../sim/params";
import { SEGMENTS } from "../sim/segments";
import { SHAPE_MODE_TABLE } from "../sim/shapeModes";

const SEGMENT_COUNT = SEGMENTS.length;
const SHAPE_MODE_COUNT = SHAPE_MODE_TABLE.modes.length;

export interface RemodelParams {
  /** Extra LV / RV wall thickness, mm (concentric hypertrophy). */
  lvWall: number;
  rvWall: number;
  /**
   * Chronic remodelling: refit the ventricle's drawn size to its steady-state
   * end-diastolic volume, so a dilated (or small) ventricle is drawn at rest
   * size rather than reached by extrapolating the beat.
   */
  lvResize: boolean;
  rvResize: boolean;
  /** Per-segment extra wall thickness, mm (negative thins: scar); index = segment id − 1. */
  segmentWall: number[];
  /** Per-segment outward bulge of the wall, mm (aneurysm, apical ballooning). */
  segmentBulge: number[];
  /** 0–1: trabeculated, non-compacted LV endocardium. */
  trabeculation: number;
  /** Fractional change in LV sphericity (short / long axis) at the same volume. */
  lvSphericity: number;
  /** Apical LV thrombus diameter, mm (drawn only). */
  lvThrombus: number;
}

export interface WallMotionParams {
  /** −1…1: contraction shifted toward long-axis shortening (+) or wall thickening (−). */
  longitudinal: number;
  /** Extra apical rotation at end-systole, degrees. */
  twist: number;
}

export interface AnatomyParams {
  /** Atlas shape-mode weights PC1–PC10, SD. */
  shape: number[];
}

export interface ValveLook {
  /** Leaflets or cusps drawn. */
  cusps: number;
  /** 0–1: leaflet thickening (rheumatic or calcific): drawn paler and matte. */
  thickening: number;
  /** 0–1: rheumatic doming and commissural fusion: tips held, bellies bow downstream. */
  doming: number;
  /** Prolapsing leaflet (index into the cusps) and segment 0–2 (e.g. P1–P3); −1 = none. */
  prolapseLeaflet: number;
  prolapseSegment: number;
  /** 0–1: how far it bows back upstream when shut (1 = flail). */
  prolapseDepth: number;
  /** Aortic only — where the obstruction sits: 0 valve, 1 below (membrane), 2 above (aortic narrowing). */
  level: number;
  /** Regurgitant jet tilt off the valve axis, rad (eccentric jets). */
  jetTilt: number;
  /** Leaflet the eccentric jet is directed toward (away from the diseased one); −1 = central. */
  jetToward: number;
}

/** Structures that are drawn (their physiology, if any, lives in `circulation`). */
export interface StructureLooks {
  /** Pericardial thickening, mm (constriction). */
  pericardialThickness: number;
  /** The pericardial fluid is blood (haemopericardium: rupture, dissection) rather than serous. */
  haemopericardium: boolean;
  /** Epicardial fat, mm. */
  epicardialFat: number;
  /** LA appendage thrombus and LA myxoma diameters, mm. */
  appendageThrombus: number;
  myxoma: number;
  /** Interatrial septal aneurysm: how far the septum swings either way, mm. */
  septalAneurysm: number;
  /** Aortic root dilation: extra sinus diameter, mm. */
  aorticRoot: number;
  /** Aortic dissection flap: 0 none, 1 type A (from the root), 2 type B (beyond the arch). */
  dissection: number;
  /** Where a VSD and an ASD are drawn. */
  vsdSite: "perimembranous" | "muscular" | "apical" | "inferoseptal";
  asdSite: "secundum" | "primum" | "sinus-venosus";
}

/** The heart's placement in the chest. */
export interface DisplayParams {
  /** Mirror image (dextrocardia). */
  mirrored: boolean;
  /** Rotation of the heart's axis in the frontal plane, degrees (+ = more vertical… − = more horizontal). */
  axis: number;
}

export interface Scenario {
  circulation: CirculationParams;
  remodel: RemodelParams;
  wallMotion: WallMotionParams;
  anatomy: AnatomyParams;
  looks: Record<ValveId, ValveLook>;
  structures: StructureLooks;
  display: DisplayParams;
}

const look = (cusps: number): ValveLook => ({
  cusps,
  thickening: 0,
  doming: 0,
  prolapseLeaflet: -1,
  prolapseSegment: 1,
  prolapseDepth: 0,
  level: 0,
  jetTilt: 0,
  jetToward: -1,
});

export function healthyScenario(): Scenario {
  return {
    circulation: healthyAdult(),
    remodel: {
      lvWall: 0,
      rvWall: 0,
      lvResize: false,
      rvResize: false,
      segmentWall: new Array(SEGMENT_COUNT).fill(0),
      segmentBulge: new Array(SEGMENT_COUNT).fill(0),
      trabeculation: 0,
      lvSphericity: 0,
      lvThrombus: 0,
    },
    wallMotion: { longitudinal: 0, twist: 0 },
    anatomy: { shape: new Array(SHAPE_MODE_COUNT).fill(0) },
    looks: { mitral: look(2), aortic: look(3), tricuspid: look(3), pulmonary: look(3) },
    structures: {
      pericardialThickness: 0,
      haemopericardium: false,
      epicardialFat: 0,
      appendageThrombus: 0,
      myxoma: 0,
      septalAneurysm: 0,
      aorticRoot: 0,
      dissection: 0,
      vsdSite: "perimembranous",
      asdSite: "secundum",
    },
    display: { mirrored: false, axis: 0 },
  };
}

/** A scenario leaf: a number, a flag, or a named mode (e.g. rhythm "af"). */
export type Value = number | boolean | string;

export function getPath(obj: unknown, path: string): Value {
  let cur: unknown = obj;
  for (const k of path.split(".")) {
    if (cur === null || typeof cur !== "object" || !(k in cur)) throw new Error(`unknown scenario path '${path}'`);
    cur = (cur as Record<string, unknown>)[k];
  }
  if (typeof cur !== "number" && typeof cur !== "boolean" && typeof cur !== "string") throw new Error(`scenario path '${path}' is not a leaf value`);
  return cur;
}

export function setPath(obj: unknown, path: string, value: Value): void {
  const keys = path.split(".");
  let cur = obj as Record<string, unknown>;
  for (const k of keys.slice(0, -1)) cur = cur[k] as Record<string, unknown>;
  cur[keys[keys.length - 1]] = value;
}
