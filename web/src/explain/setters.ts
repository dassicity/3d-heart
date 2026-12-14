/**
 * Setting a measured value: "EF 35 %", "LA 55 mm", "blood pressure 150/95".
 *
 * A measured value is an outcome in the simulator, not a setting. Each
 * settable measurement names the condition and control behind it (EF: how
 * hard the LV contracts; LA size: the LA's resting volume) and the reading to
 * match. The solver adjusts that one control, with every other active
 * condition in place, until the reading matches; the result is added as an
 * ordinary condition, labelled as set to match the provided value.
 *
 * Two are set directly, without solving: heart rate (the rate itself) and
 * wall thickness (drawn from the template's own reading, approximate).
 */
import type { EchoGeometry } from "../geometry/echoMeasure";
import type { Settings } from "../variabilities/types";
import type { Summary } from "./consequences";
import type { MeasurementId } from "./measurements";

/** Short names for "set to match …" tags. */
export const SHORT_NAME: Partial<Record<MeasurementId, string>> = {
  ef: "EF",
  lvSize: "LV end-diastolic volume",
  wallThickness: "LV wall",
  laSize: "LA diameter",
  heartRate: "heart rate",
  bloodPressure: "BP",
  rvsp: "RVSP",
  mitralGradient: "mitral mean gradient",
  aorticVelocity: "aortic peak velocity",
};

export interface SetterInput {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
}

export type Reading = { from: "summary"; read: (m: Summary) => number } | { from: "echo"; read: (g: EchoGeometry) => number };

export interface SolveSetter {
  kind: "solve";
  measurement: MeasurementId;
  inputs: readonly SetterInput[];
  /** The value to match, from the inputs (blood pressure: the mean, from systolic and diastolic). */
  targetOf: (inputs: readonly number[]) => number;
  targetLabel: string;
  targetUnit: string;
  condition: string;
  /** The condition's settings for control value x, keeping what is already set (`current`); `inputs` are the values typed. */
  settings: (x: number, current: Settings | undefined, inputs?: readonly number[]) => Settings;
  range: readonly [number, number];
  reading: Reading;
  /**
   * A second number matched by a second control, solved in turn with the
   * first: blood pressure's mean through vascular tone, its pulse pressure
   * through aortic stiffness. Called on only when the first control alone
   * misses the second number.
   */
  second?: SecondStage;
  /** The result as the value was typed (blood pressure: systolic/diastolic), from the final simulation. */
  report?: (m: Summary) => string;
}

export interface SecondStage {
  condition: string;
  /** What it matches, for messages ("pulse pressure (systolic minus diastolic)"). */
  label: string;
  settings: (y: number, current: Settings | undefined) => Settings;
  range: readonly [number, number];
  targetOf: (inputs: readonly number[]) => number;
  read: (m: Summary) => number;
  tolerance: number;
}

export interface DirectSetter {
  kind: "direct";
  measurement: MeasurementId;
  inputs: readonly SetterInput[];
}

export type Setter = SolveSetter | DirectSetter;

/** Template readings at the leaflet tips (FINDINGS.md M6): wall drawn as the difference. */
export const TEMPLATE_WALL = { ivsd: 9.1, pwtd: 6.8 };

const areaSeverity = (area: number, severe: number, moderate: number) => (area < severe ? "severe" : area < moderate ? "moderate" : "mild");
export const cuffMap = (sys: number, dia: number) => dia + (sys - dia) / 3;
const efSeverity = (ef: number | undefined) =>
  ef === undefined ? undefined : ef < 30 ? "severe" : ef < 41 ? "moderate" : ef < 52 ? "mild" : ef > 70 ? "hyperdynamic" : undefined;

export const SETTERS: Partial<Record<MeasurementId, Setter>> = {
  ef: {
    kind: "solve",
    measurement: "ef",
    inputs: [{ label: "EF", unit: "%", min: 10, max: 80, step: 1 }],
    targetOf: ([ef]) => ef,
    targetLabel: "LV ejection fraction",
    targetUnit: "%",
    condition: "lv-systolic-function",
    // The function's label follows the EF typed, in the ASE bands (below 30 % severe, 30–40 moderate,
    // 41–51 mild, above 70 hyperdynamic): with a high afterload, less weakening gives the same EF.
    settings: (x, _cur, inputs) => ({
      severity: efSeverity(inputs?.[0]) ?? (x >= 100 ? "hyperdynamic" : x >= 65 ? "mild" : x >= 40 ? "moderate" : "severe"),
      contractility: Math.round(x),
      course: "chronic",
    }),
    range: [10, 200],
    reading: { from: "summary", read: (m) => 100 * m.lvEf },
  },
  lvSize: {
    kind: "solve",
    measurement: "lvSize",
    inputs: [{ label: "LV end-diastolic volume", unit: "mL", min: 60, max: 320, step: 5 }],
    targetOf: ([v]) => v,
    targetLabel: "LV end-diastolic volume",
    targetUnit: "mL",
    condition: "lv-geometry",
    settings: (x, cur) => ({ septum: (cur?.septum as number) ?? 0, freeWall: (cur?.freeWall as number) ?? 0, sphericity: (cur?.sphericity as number) ?? 0, size: Math.round(x) }),
    range: [-40, 120],
    reading: { from: "summary", read: (m) => m.lvEdv },
  },
  wallThickness: {
    kind: "direct",
    measurement: "wallThickness",
    inputs: [{ label: "LV wall thickness", unit: "mm", min: 5, max: 30, step: 0.5 }],
  },
  laSize: {
    kind: "solve",
    measurement: "laSize",
    inputs: [{ label: "LA diameter (AP)", unit: "mm", min: 25, max: 85, step: 1 }],
    targetOf: ([d]) => d,
    targetLabel: "LA AP diameter",
    targetUnit: "mm",
    condition: "atrial-size",
    settings: (x) => ({ atrium: "la", change: Math.round(x) }),
    range: [-15, 320],
    reading: { from: "echo", read: (g) => g.laAp },
  },
  heartRate: {
    kind: "direct",
    measurement: "heartRate",
    inputs: [{ label: "Heart rate", unit: "bpm", min: 30, max: 180, step: 1 }],
  },
  bloodPressure: {
    kind: "solve",
    measurement: "bloodPressure",
    inputs: [
      { label: "Systolic", unit: "mmHg", min: 60, max: 230, step: 1 },
      { label: "Diastolic", unit: "mmHg", min: 30, max: 140, step: 1 },
    ],
    targetOf: ([s, d]) => cuffMap(s, d),
    targetLabel: "mean arterial pressure",
    targetUnit: "mmHg",
    condition: "systemic-vascular-resistance",
    settings: (x) => ({ resistance: Math.round(x) }),
    range: [40, 250],
    reading: { from: "summary", read: (m) => cuffMap(m.aoSys, m.aoDia) },
    second: {
      condition: "aortic-stiffness",
      label: "pulse pressure (systolic minus diastolic)",
      settings: (y) => ({ compliance: Math.round(y) }),
      range: [20, 150],
      targetOf: ([s, d]) => s - d,
      read: (m) => m.aoSys - m.aoDia,
      tolerance: 3,
    },
    report: (m) => `${Math.round(m.aoSys)}/${Math.round(m.aoDia)} mmHg`,
  },
  rvsp: {
    kind: "solve",
    measurement: "rvsp",
    inputs: [{ label: "RVSP", unit: "mmHg", min: 15, max: 120, step: 1 }],
    targetOf: ([v]) => v,
    targetLabel: "RV systolic pressure",
    targetUnit: "mmHg",
    condition: "pulmonary-vascular-resistance",
    settings: (x) => ({ wood: Math.round(x * 10) / 10 }),
    range: [0.5, 20],
    reading: { from: "summary", read: (m) => m.rvsp },
  },
  mitralGradient: {
    kind: "solve",
    measurement: "mitralGradient",
    inputs: [{ label: "Mitral mean gradient", unit: "mmHg", min: 2, max: 35, step: 0.5 }],
    targetOf: ([g]) => g,
    targetLabel: "mitral mean gradient",
    targetUnit: "mmHg",
    condition: "mitral-stenosis",
    settings: (x, cur) => ({ severity: areaSeverity(x, 1, 1.5), area: Math.round(x * 100) / 100, course: (cur?.course as string) ?? "chronic" }),
    range: [0.3, 5],
    reading: { from: "summary", read: (m) => m.valves.mitral.meanGradient },
  },
  aorticVelocity: {
    kind: "solve",
    measurement: "aorticVelocity",
    inputs: [{ label: "Aortic peak velocity", unit: "m/s", min: 1, max: 6.5, step: 0.1 }],
    targetOf: ([v]) => v,
    targetLabel: "aortic peak velocity",
    targetUnit: "m/s",
    condition: "aortic-stenosis",
    settings: (x, cur) => ({ ...(cur ?? {}), severity: areaSeverity(x, 1, 1.5), area: Math.round(x * 100) / 100, course: (cur?.course as string) ?? "chronic" }),
    range: [0.3, 3.8],
    reading: { from: "summary", read: (m) => m.valves.aortic.peakVelocity },
  },
};

export interface SolveResult {
  /** The control value found, and the reading it gives. */
  x: number;
  achieved: number;
  /** False when the target lies beyond what the control can reach: x is then the nearest end. */
  reached: boolean;
  evaluations: number;
}

/**
 * Find x in `range` whose reading matches `target`, for a reading that moves
 * one way with x (either way). Regula falsi with the Illinois modification:
 * a handful of evaluations, each a simulation to steady state.
 */
export function solveSetting(evaluate: (x: number) => number, range: readonly [number, number], target: number, tolerance: number, maxEvaluations = 12): SolveResult {
  let [a, b] = range;
  let fa = evaluate(a) - target, fb = evaluate(b) - target;
  let evaluations = 2;
  if (!Number.isFinite(fa) || !Number.isFinite(fb)) return { x: a, achieved: fa + target, reached: false, evaluations };
  if (fa * fb > 0) {
    // Out of reach: report the nearer end.
    const nearA = Math.abs(fa) < Math.abs(fb);
    return { x: nearA ? a : b, achieved: (nearA ? fa : fb) + target, reached: false, evaluations };
  }
  let side = 0, x = a, fx = fa;
  while (evaluations < maxEvaluations) {
    x = (a * fb - b * fa) / (fb - fa);
    fx = evaluate(x) - target;
    evaluations++;
    if (!Number.isFinite(fx)) break;
    if (Math.abs(fx) <= tolerance) return { x, achieved: fx + target, reached: true, evaluations };
    if (fx * fb > 0) {
      b = x;
      fb = fx;
      if (side === -1) fa /= 2;
      side = -1;
    } else {
      a = x;
      fa = fx;
      if (side === 1) fb /= 2;
      side = 1;
    }
  }
  return { x, achieved: fx + target, reached: Math.abs(fx) <= 2 * tolerance, evaluations };
}

/** How closely each target must be met. */
export const TOLERANCE: Partial<Record<MeasurementId, number>> = {
  ef: 0.75,
  lvSize: 3,
  laSize: 0.75,
  bloodPressure: 1,
  rvsp: 1,
  mitralGradient: 0.3,
  aorticVelocity: 0.05,
};
