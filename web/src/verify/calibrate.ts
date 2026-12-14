/**
 * Calibration: settings solved so that named measurements match.
 *
 *  - Measured anatomy (walls, aortic root, LA) is drawn at its measured size.
 *    The solve is needed because what the virtual scanner reads depends on the
 *    simulated volumes and pressures. These measurements are inputs.
 *  - A few physiological settings the record does not give (circulating
 *    volume, pulmonary and systemic vascular resistance) are each set by one
 *    measurement, which then stops being a check (VERIFICATION.md marks it
 *    "calibration").
 *
 * Damped Newton on the normalised residuals, with a finite-difference
 * Jacobian (one extra simulation per knob per step). Each simulation takes
 * well under a second, so a full solve takes seconds.
 */
import type { Settings } from "../variabilities/types";
import { patientScenario, type TemplateReadings, type TunedSetting } from "./patientScenario";
import type { PatientRecord } from "./record";
import { scenarioOf, simulate } from "./simulate";

export interface Knob {
  condition: string;
  /**
   * data: measured anatomy drawn at its measured size (solved because what the
   * scanner reads depends on the simulated volumes and pressures);
   * tuned: physiology the record does not give, set by one measurement.
   */
  basis: "data" | "tuned";
  /** The knob's settings for value x. */
  settings(x: number): Settings;
  /** Panel-style description of value x. */
  describe(x: number): string;
  /** Starting value, and the solver's bounds. */
  start: number;
  min: number;
  max: number;
  /** The panel's own range (a calibrated value outside it is reported). */
  panel: [number, number];
  /** Record field(s) it is set by, and why this knob. */
  fields: string[];
  why: string;
  /** Simulated and measured values of the target, and the residual scale. */
  simulated(values: Record<string, number>): number;
  measured(r: PatientRecord): number;
  scale: number;
}

/** Mean arterial pressure from cuff systolic and diastolic, as a clinician estimates it. */
export const cuffMap = (sys: number, dia: number) => dia + (sys - dia) / 3;

const n = (r: PatientRecord, id: string) => {
  const v = r.fields[id]?.value;
  if (typeof v !== "number") throw new Error(`record has no numeric '${id}'`);
  return v;
};
const round1 = (x: number) => Math.round(x * 10) / 10;
const signed = (x: number) => (x > 0 ? `+${x}` : `${x}`);

/** A measured size, drawn so that the virtual echo reads it. */
const drawn = (condition: string, field: string, control: string, extra: Settings, describe: (x: number) => string, range: [number, number], scale: number, why: string): Knob => ({
  condition,
  basis: "data",
  settings: (x) => ({ ...extra, [control]: round1(x) }),
  describe,
  start: 0,
  min: range[0],
  max: range[1],
  panel: range,
  fields: [field],
  why,
  simulated: (v) => v[field],
  measured: (r) => n(r, field),
  scale,
});

/** Measured anatomy: walls, aortic root and LA drawn at their measured sizes. */
export const ANATOMY_KNOBS: readonly Knob[] = [
  drawn("lv-geometry", "ivsd", "septum", { size: 0, sphericity: 0 }, (x) => `septum ${signed(round1(x))} mm`, [-3, 25], 0.3,
    "septal thickness drawn so that the virtual M-mode reads the measured IVSd"),
  drawn("lv-geometry", "pwtd", "freeWall", { size: 0, sphericity: 0 }, (x) => `free wall ${signed(round1(x))} mm`, [-3, 20], 0.3,
    "free-wall thickness drawn so that the virtual M-mode reads the measured PWTd"),
  drawn("aortic-root-dilation", "aorticRoot", "extra", { cause: "other" }, (x) => `root ${signed(round1(x))} mm`, [-10, 35], 0.5,
    "root drawn so that it reads the measured diameter at the simulated aortic pressure"),
  {
    ...drawn("atrial-size", "laAp", "change", { atrium: "la" }, (x) => `LA ${signed(Math.round(x))} mL`, [-15, 300], 1,
      "the LA drawn at the measured diameter (Stage2_Brief §3: a parametric LA scaled to the measured diameter); its volume is part of the circulation"),
    settings: (x) => ({ atrium: "la", change: Math.round(x) }),
    start: 150,
    panel: [-15, 120],
  },
];

/** Physiology the record does not give, for a rheumatic mitral stenosis record. */
export const MS_KNOBS: readonly Knob[] = [
  {
    condition: "venous-capacitance",
    basis: "tuned",
    settings: (x) => ({ capacity: Math.round(x / 10) * 10 }),
    describe: (x) => `${Math.round(x / 10) * 10} mL (more stressed volume)`,
    start: -1000,
    min: -2000, max: 0, panel: [-600, 800],
    fields: ["mitralMeanGradient"],
    why: "how full the circulation is (salt and water retention and venoconstriction in chronic MS), set by the flow the measured gradient needs through the measured valve",
    simulated: (v) => v.mitralMeanGradient,
    measured: (r) => n(r, "mitralMeanGradient"),
    scale: 1,
  },
  {
    condition: "pulmonary-vascular-resistance",
    basis: "tuned",
    settings: (x) => ({ wood: Math.round(x * 10) / 10 }),
    describe: (x) => `${(Math.round(x * 10) / 10).toFixed(1)} WU`,
    start: 4,
    min: 1, max: 12, panel: [0.5, 20],
    fields: ["trGradient"],
    why: "the pre-capillary part of his pulmonary hypertension (recorded as severe PAH), set by the TR gradient",
    simulated: (v) => v.trGradient,
    measured: (r) => n(r, "trGradient"),
    scale: 3,
  },
  {
    condition: "systemic-vascular-resistance",
    basis: "tuned",
    settings: (x) => ({ resistance: Math.round(x) }),
    describe: (x) => `${Math.round(x)} % of normal`,
    start: 150,
    min: 60, max: 250, panel: [40, 250],
    fields: ["bpSys", "bpDia"],
    why: "vascular tone, set by his mean arterial pressure (diastolic + a third of the pulse pressure); the pulse pressure stays a check",
    simulated: (v) => cuffMap(v.bpSys, v.bpDia),
    measured: (r) => cuffMap(n(r, "bpSys"), n(r, "bpDia")),
    scale: 3,
  },
];

export interface Calibration {
  /** Solved values, by the knob's first field (its target). */
  values: Record<string, number>;
  /** Normalised residuals at the solution (simulated − measured, over each knob's scale). */
  residuals: number[];
  iterations: number;
}

export function tunedSettings(knobs: readonly Knob[], values: readonly number[]): TunedSetting[] {
  return knobs.map((k, i) => ({
    condition: k.condition,
    settings: k.settings(values[i]),
    setting: k.describe(values[i]),
    why: k.why,
    fields: k.fields,
    basis: k.basis,
  }));
}

export function calibrate(
  record: PatientRecord,
  template: TemplateReadings,
  knobs: readonly Knob[],
  start: readonly number[] = knobs.map((k) => k.start),
  { iterations = 10, tolerance = 0.5 }: { iterations?: number; tolerance?: number } = {},
): Calibration {
  const clamp = (x: number, k: Knob) => Math.min(k.max, Math.max(k.min, x));
  const residuals = (x: readonly number[]) => {
    const v = simulate(scenarioOf(patientScenario(record, template, tunedSettings(knobs, x)).conditions)).values;
    return knobs.map((k) => (k.simulated(v) - k.measured(record)) / k.scale);
  };
  let x = start.map((s, i) => clamp(s, knobs[i]));
  let r = residuals(x);
  let it = 0;
  for (; it < iterations && Math.max(...r.map(Math.abs)) > tolerance; it++) {
    // Jacobian by forward differences, 3 % of each knob's range.
    const J = knobs.map(() => new Array<number>(knobs.length).fill(0));
    knobs.forEach((k, j) => {
      const h = 0.03 * (k.max - k.min);
      const xj = x.slice();
      xj[j] = x[j] + h <= k.max ? x[j] + h : x[j] - h;
      const rj = residuals(xj);
      for (let i = 0; i < knobs.length; i++) J[i][j] = (rj[i] - r[i]) / (xj[j] - x[j]);
    });
    const step = solve(J, r.map((v) => -v));
    // Backtrack until the residual falls.
    let accepted = false;
    for (let a = 1; a >= 0.125; a /= 2) {
      const xn = x.map((xi, i) => clamp(xi + a * step[i], knobs[i]));
      const rn = residuals(xn);
      if (norm(rn) < norm(r)) {
        x = xn;
        r = rn;
        accepted = true;
        break;
      }
    }
    if (!accepted) break;
  }
  return { values: Object.fromEntries(knobs.map((k, i) => [k.fields[0], x[i]])), residuals: r, iterations: it };
}

const norm = (v: readonly number[]) => Math.hypot(...v);

/** Solve A x = b by Gaussian elimination with partial pivoting (small systems). */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
    [M[c], M[p]] = [M[p], M[c]];
    if (Math.abs(M[c][c]) < 1e-12) continue;
    for (let i = c + 1; i < n; i++) {
      const f = M[i][c] / M[c][c];
      for (let k = c; k <= n; k++) M[i][k] -= f * M[c][k];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i][n];
    for (let k = i + 1; k < n; k++) s -= M[i][k] * x[k];
    x[i] = Math.abs(M[i][i]) < 1e-12 ? 0 : s / M[i][i];
  }
  return x;
}
