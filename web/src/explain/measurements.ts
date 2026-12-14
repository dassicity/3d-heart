/**
 * Measurement explain: what a measured value is, where on the heart it is
 * taken, and what a low or high value does to the heart and body.
 *
 * Every value on screen (a vitals tile, an echo report row) belongs to one
 * measurement here; several values can share one (EF by Cube, by Teichholz
 * and from true volumes are all "ejection fraction"). The text lives in
 * ./text/measurements.ts, written in the plain style of PRIMER.md.
 */
import type { Summary } from "./consequences";
import { MEASUREMENTS } from "./text/measurements";
import { ECHO_MEASUREMENTS } from "./text/measurementsEcho";
import { VITAL_MEASUREMENTS } from "./text/measurementsVitals";
import type { PartKey } from "./parts";
import type { Affect } from "./types";

export type Side = "low" | "normal" | "high";

export interface MeasurementSideText {
  /** What a value on this side means, in a sentence or two. */
  meaning: string;
  /** What it does to the heart and body: each part, what happens, and why. */
  affects: readonly Affect[];
  /** What to look at on screen when the value is on this side. */
  watch?: readonly string[];
}

export interface Measurement {
  label: string;
  /** A few words for the label on the heart, e.g. "share pumped out each beat". */
  tagline: string;
  /** What it is and how it is measured, in plain words. */
  what: string;
  /** Where on the heart it is taken: these parts pulse. */
  site: readonly PartKey[];
  low?: MeasurementSideText;
  high?: MeasurementSideText;
  /** What to look at on screen, at any value. */
  watch: readonly string[];
}

export type MeasurementId =
  | "rhythm" | "conduction" | "heartRate" | "bloodPressure" | "cardiacOutput" | "strokeVolume"
  | "ef" | "lvSize" | "wallThickness" | "laSize" | "laPressure" | "aorticRoot"
  | "mitralInflow" | "mitralGradient" | "fillingPressure" | "aorticVelocity" | "rvsp"
  | "rvFunction" | "lvLongAxis" | "saO2" | "qpQs" | "pulsusParadoxus" | "ischaemia" | "pericardialPressure";

/** A value on screen: which measurement it belongs to, and its normal range when it has one. */
export interface ValueRef {
  /** The vitals tile or echo report row id. */
  id: string;
  measurement: MeasurementId;
  label: string;
  unit: string;
  value: number;
  /** The value as shown (e.g. "114/72", "no A wave"). */
  text: string;
  normal?: readonly [number, number];
  /** Set where one range cannot say it (QRS · PR: a wide QRS or a long or short PR; the rhythm: not sinus). */
  side?: Side;
}

/** Echo report row ids (echo/report.ts) → measurement. */
export const ECHO_ROW_MEASUREMENT: Record<string, MeasurementId> = {
  heartRate: "heartRate",
  bpSys: "bloodPressure",
  bpDia: "bloodPressure",
  ivsd: "wallThickness",
  pwtd: "wallThickness",
  rwt: "wallThickness",
  lvMass: "wallThickness",
  lvidd: "lvSize",
  lvids: "lvSize",
  fs: "ef",
  efCube: "ef",
  efTeichholz: "ef",
  efVolumetric: "ef",
  svTeichholz: "strokeVolume",
  laAp: "laSize",
  laAo: "laSize",
  aorticRoot: "aorticRoot",
  mitralE: "mitralInflow",
  mitralA: "mitralInflow",
  eOverA: "mitralInflow",
  dt: "mitralInflow",
  pht: "mitralGradient",
  mva: "mitralGradient",
  mitralPeakVelocity: "mitralGradient",
  mitralPeakGradient: "mitralGradient",
  mitralMeanGradient: "mitralGradient",
  ePrime: "fillingPressure",
  eOverEPrime: "fillingPressure",
  aorticPeakVelocity: "aorticVelocity",
  aorticPeakGradient: "aorticVelocity",
  aorticMeanGradient: "aorticVelocity",
  trVelocity: "rvsp",
  trGradient: "rvsp",
  rvsp: "rvsp",
  tapse: "rvFunction",
  mapse: "lvLongAxis",
};

/** Normal ranges for the vitals tiles (echo rows carry their own). */
export const VITAL_NORMAL: Partial<Record<MeasurementId, readonly [number, number]>> = {
  heartRate: [60, 100],
  bloodPressure: [90, 130], // systolic
  cardiacOutput: [4, 8],
  ef: [52, 72],
  strokeVolume: [60, 100],
  lvSize: [65, 160], // end-diastolic volume, mL
  rvsp: [15, 35],
  laPressure: [4, 12],
  mitralInflow: [0.8, 2],
  saO2: [95, 100],
  qpQs: [0.95, 1.05],
  pulsusParadoxus: [0, 9], // above 10 mmHg is pulsus paradoxus
  ischaemia: [0, 2],
  pericardialPressure: [0, 2],
};

/**
 * Echo rows that point the opposite way to their measurement's low and high
 * sides: a long deceleration time or a tall A wave is slow relaxation (the
 * filling pattern's low side); a small mitral valve area is stenosis (the
 * gradient's high side); a low e′ goes with a high filling pressure.
 */
const INVERTED_ROWS = new Set(["dt", "mitralA", "mva", "ePrime"]);

/** An echo row's side, turned round where the row points the other way. */
export function rowSide(rowId: string, value: number, normal: readonly [number, number] | undefined): Side {
  const s = sideOf(value, normal);
  return INVERTED_ROWS.has(rowId) ? (s === "low" ? "high" : s === "high" ? "low" : s) : s;
}

export function sideOf(value: number, normal: readonly [number, number] | undefined): Side {
  if (!normal || !Number.isFinite(value)) return "normal";
  return value < normal[0] ? "low" : value > normal[1] ? "high" : "normal";
}

/** For comparing the current heart with a healthy one: one summary value per measurement. */
export const SUMMARY_READ: Partial<Record<MeasurementId, { label: string; unit: string; digits: number; read: (m: Summary) => number }>> = {
  heartRate: { label: "Heart rate", unit: "bpm", digits: 0, read: (m) => m.heartRate },
  bloodPressure: { label: "Systolic pressure", unit: "mmHg", digits: 0, read: (m) => m.aoSys },
  cardiacOutput: { label: "Forward output", unit: "L/min", digits: 1, read: (m) => m.effectiveCo },
  strokeVolume: { label: "LV stroke volume", unit: "mL", digits: 0, read: (m) => m.lvSv },
  ef: { label: "LV ejection fraction", unit: "%", digits: 0, read: (m) => 100 * m.lvEf },
  lvSize: { label: "LV end-diastolic volume", unit: "mL", digits: 0, read: (m) => m.lvEdv },
  laSize: { label: "LA largest volume", unit: "mL", digits: 0, read: (m) => m.laMax },
  laPressure: { label: "LA pressure", unit: "mmHg", digits: 0, read: (m) => m.laMean },
  mitralInflow: { label: "Mitral E velocity", unit: "m/s", digits: 2, read: (m) => m.mitralE },
  mitralGradient: { label: "Mitral mean gradient", unit: "mmHg", digits: 1, read: (m) => m.valves.mitral.meanGradient },
  fillingPressure: { label: "E/e′", unit: "", digits: 1, read: (m) => m.eOverEPrime },
  aorticVelocity: { label: "Aortic peak velocity", unit: "m/s", digits: 1, read: (m) => m.valves.aortic.peakVelocity },
  rvsp: { label: "RVSP", unit: "mmHg", digits: 0, read: (m) => m.rvsp },
  saO2: { label: "Arterial saturation", unit: "%", digits: 0, read: (m) => m.saO2 },
  qpQs: { label: "Qp:Qs", unit: "", digits: 2, read: (m) => m.qpQs },
  conduction: { label: "QRS width", unit: "ms", digits: 0, read: (m) => m.qrsDuration },
  ischaemia: { label: "Ischaemic share of the LV", unit: "%", digits: 0, read: (m) => 100 * m.ischaemia },
  pericardialPressure: { label: "Pericardial pressure", unit: "mmHg", digits: 0, read: (m) => m.pericardialPressure },
};

/** Every measurement's text. */
export const MEASUREMENT_TEXT: Partial<Record<MeasurementId, Measurement>> = { ...MEASUREMENTS, ...VITAL_MEASUREMENTS, ...ECHO_MEASUREMENTS };

export const MEASUREMENT_IDS: readonly MeasurementId[] = [
  "rhythm", "conduction", "heartRate", "bloodPressure", "cardiacOutput", "strokeVolume",
  "ef", "lvSize", "wallThickness", "laSize", "laPressure", "aorticRoot",
  "mitralInflow", "mitralGradient", "fillingPressure", "aorticVelocity", "rvsp",
  "rvFunction", "lvLongAxis", "saO2", "qpQs", "pulsusParadoxus", "ischaemia", "pericardialPressure",
];
