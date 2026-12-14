/**
 * What is compared: each measured value in the record against the same
 * reading of the simulated heart, with a tolerance and a role.
 *
 * Roles, per scenario (from its setting notes):
 *   input        a setting was read from it (the reading can still differ)
 *   calibration  a physiological setting was solved to match it
 *   derived      the scanner computed it from other values (shown, not counted)
 *   check        held out: nothing was set from it
 *
 * Tolerances are about a repeat-measurement difference for that measurement,
 * so a pass means "within what a second echo could have read".
 */
import { cuffMap } from "./calibrate";
import type { SettingNote } from "./patientScenario";
import { list, num, text, type PatientRecord } from "./record";

export type Role = "input" | "calibration" | "derived" | "check";

export interface CheckSpec {
  id: string;
  group: string;
  label: string;
  unit: string;
  digits: number;
  /** Record fields it rests on (for roles and provenance). */
  fields: string[];
  measured(r: PatientRecord): number | undefined;
  simulated(v: Record<string, number>): number;
  /** Pass when |sim − measured| ≤ abs, or ≤ rel × measured, or (range) sim within [lo, hi]. */
  tol: { abs?: number; rel?: number; range?: [number, number] };
  /** Shown instead of a number when the measurement is qualitative. */
  measuredText?(r: PatientRecord): string | undefined;
  /** Forced role, where the fields alone would mislead. */
  role?: Role;
  /** Held out (a check) once a setting is solved to this field, e.g. the pulse pressure once the mean pressure is. */
  checkWhenTuned?: string;
  note?: string;
}

const field = (id: string) => (r: PatientRecord) => num(r, id);
const sim = (id: string) => (v: Record<string, number>) => v[id];
const VT = "Vitals", LV = "LV (PLAX M-mode)", LA = "LA and aortic root", MV = "Mitral valve", AV = "Aortic valve", RH = "Right heart";

const spec = (id: string, group: string, label: string, unit: string, digits: number, tol: CheckSpec["tol"], extra: Partial<CheckSpec> = {}): CheckSpec => ({
  id, group, label, unit, digits, tol, fields: [id], measured: field(id), simulated: sim(id), ...extra,
});

export const CHECKS: readonly CheckSpec[] = [
  spec("heartRate", VT, "Pulse", "bpm", 0, { abs: 10 }),
  spec("bpSys", VT, "Systolic pressure", "mmHg", 0, { abs: 8 }),
  spec("bpDia", VT, "Diastolic pressure", "mmHg", 0, { abs: 8 }),
  spec("pulsePressure", VT, "Pulse pressure", "mmHg", 0, { abs: 8 }, {
    fields: [],
    measured: (r) => (num(r, "bpSys") ?? NaN) - (num(r, "bpDia") ?? NaN),
    simulated: (v) => v.bpSys - v.bpDia,
    role: "derived",
    checkWhenTuned: "bpSys",
    note: "systolic − diastolic; a check once vascular tone is set by the mean pressure",
  }),
  spec("map", VT, "Mean arterial pressure", "mmHg", 0, { abs: 5 }, {
    fields: ["bpSys", "bpDia"],
    measured: (r) => cuffMap(num(r, "bpSys") ?? NaN, num(r, "bpDia") ?? NaN),
    simulated: (v) => cuffMap(v.bpSys, v.bpDia),
    role: "derived",
    note: "diastolic + a third of the pulse pressure",
  }),
  spec("spo2", VT, "SpO₂", "%", 0, { abs: 2 }, { simulated: sim("saO2") }),
  spec("jvp", VT, "JVP → RA pressure", "mmHg", 0, { range: [2, 8] }, {
    measured: () => undefined,
    measuredText: (r) => text(r, "jvp")?.toLowerCase(),
    simulated: sim("raMean"),
    note: "a normal JVP taken as a right atrial pressure of 2–8 mmHg",
  }),

  spec("ivsd", LV, "IVSd", "mm", 1, { abs: 1.5 }),
  spec("pwtd", LV, "PWTd", "mm", 1, { abs: 1.5 }),
  spec("lvWall", LV, "LV wall thickness (workbook)", "mm", 1, { abs: 1.5 }, {
    simulated: sim("pwtd"),
    note: "the workbook's single wall value, the posterior wall (Data.md C-5)",
    role: "derived",
  }),
  spec("lvidd", LV, "LVIDd", "mm", 1, { abs: 3 }),
  spec("lvids", LV, "LVIDs", "mm", 1, { abs: 3 }),
  spec("fs", LV, "Fractional shortening", "%", 1, { abs: 5 }),
  spec("efCube", LV, "EF (Cube)", "%", 1, { abs: 7 }),
  spec("efTeichholz", LV, "EF (Teichholz)", "%", 1, { abs: 7 }),
  spec("svTeichholz", LV, "SV (Teichholz)", "mL", 0, { rel: 0.2 }, { role: "derived", note: "the workbook's stroke volume: Teichholz EDV − ESV from LVIDd and LVIDs" }),
  spec("lvMass", LV, "LV mass (ASE)", "g", 0, { rel: 0.15 }),

  spec("laAp", LA, "LA AP diameter", "mm", 1, { abs: 4 }),
  spec("aorticRoot", LA, "Aortic root", "mm", 1, { abs: 2 }),
  spec("laAo", LA, "LA/Ao ratio", "", 2, { abs: 0.3 }),

  spec("mitralPeakVelocity", MV, "Peak velocity", "m/s", 2, { abs: 0.3 }),
  spec("mitralPeakGradient", MV, "Peak gradient", "mmHg", 1, { abs: 5 }, { role: "derived", note: "4 × peak velocity²" }),
  spec("mitralMeanGradient", MV, "Mean gradient", "mmHg", 1, { abs: 3 }),
  spec("eSpread", MV, "E velocity spread (fastest ÷ slowest beat)", "", 2, { rel: 0.4 }, {
    fields: ["mitralE"],
    measured: (r) => {
      const e = r.fields.mitralE?.value;
      return Array.isArray(e) ? Math.max(...e.map(Number)) / Math.min(...e.map(Number)) : undefined;
    },
    simulated: (v) => v.mitralEMax / v.mitralEMin,
    note: "his three E peaks 0.74, 2.02 and 1.38 m/s in AF; the simulation's over 20 s",
  }),
  spec("dt", MV, "Deceleration time", "ms", 0, { rel: 0.2 }),
  spec("pht", MV, "Pressure half-time", "ms", 0, { rel: 0.2 }),
  spec("mva", MV, "MVA by half-time (220/PHT)", "cm²", 2, { abs: 0.2 }, {
    fields: [],
    role: "derived",
    note: "the model's orifice is set to his area; this reading tests the simulated half-time",
  }),
  spec("ePrime", MV, "Lateral e′", "m/s", 3, { abs: 0.02 }, { fields: ["ePrimeLateral"], measured: field("ePrimeLateral"), note: "the model estimates e′ from relaxation (400/τ)" }),
  spec("eOverEPrime", MV, "E/e′", "", 1, { rel: 0.2 }),

  spec("eOverA", MV, "E/A", "", 2, { rel: 0.3 }, { note: "not measurable in AF (no A wave)" }),

  spec("aorticPeakVelocity", AV, "Peak velocity", "m/s", 2, { abs: 0.4 }, { fields: ["aorticPeakVelocity", "aorticPeakGradient"] }),
  spec("aorticPeakGradient", AV, "Peak gradient", "mmHg", 0, { abs: 10 }, { role: "derived", note: "4 × peak velocity²" }),
  spec("aorticMeanGradient", AV, "Mean gradient", "mmHg", 0, { rel: 0.25 }),

  spec("trVelocity", RH, "TR peak velocity", "m/s", 2, { abs: 0.3 }, { fields: ["trVelocity", "trGradient"] }),
  spec("trGradient", RH, "TR peak gradient (4V²)", "mmHg", 0, { abs: 8 }, { role: "derived", note: "4 × TR velocity²; recorded as \"RVSP 62 + RAP\", so the 62 is this gradient alone" }),
];

export interface CheckRow {
  spec: CheckSpec;
  measured: number | undefined;
  measuredText: string | undefined;
  simulated: number;
  role: Role;
  pass: boolean;
}

/**
 * A check's role in a scenario: calibration or input when a setting was solved to or read
 * from one of its fields; otherwise its forced role, or derived when the scanner computed it.
 */
export function roleOf(c: CheckSpec, r: PatientRecord, notes: readonly SettingNote[]): Role {
  const touched = (basis: SettingNote["basis"][]) => notes.some((n) => basis.includes(n.basis) && n.fields.some((f) => c.fields.includes(f)));
  if (c.checkWhenTuned && notes.some((n) => n.basis === "tuned" && n.fields.includes(c.checkWhenTuned!))) return "check";
  if (touched(["tuned"])) return "calibration";
  if (touched(["data"])) return "input";
  if (c.role) return c.role;
  if (c.fields.some((f) => r.fields[f]?.derived)) return "derived";
  return "check";
}

export function passes(c: CheckSpec, measured: number | undefined, simulated: number): boolean {
  if (!Number.isFinite(simulated)) return false;
  if (c.tol.range) return simulated >= c.tol.range[0] && simulated <= c.tol.range[1];
  if (measured === undefined || !Number.isFinite(measured)) return false;
  const d = Math.abs(simulated - measured);
  return (c.tol.abs !== undefined && d <= c.tol.abs) || (c.tol.rel !== undefined && d <= c.tol.rel * Math.abs(measured));
}

export function compare(r: PatientRecord, notes: readonly SettingNote[], values: Record<string, number>): CheckRow[] {
  return CHECKS.filter((c) => c.measured(r) !== undefined || c.measuredText?.(r) !== undefined).map((c) => {
    const measured = c.measured(r);
    const simulated = c.simulated(values);
    return { spec: c, measured, measuredText: c.measuredText?.(r), simulated, role: roleOf(c, r, notes), pass: passes(c, measured, simulated) };
  });
}

/** Record fields not compared, and why. */
export function notCompared(r: PatientRecord): { field: string; value: string; why: string }[] {
  const show = (id: string) => {
    const v = r.fields[id]?.value;
    return Array.isArray(v) ? v.join(", ") : String(v);
  };
  const out: { field: string; value: string; why: string }[] = [];
  const add = (id: string, why: string) => r.fields[id] && out.push({ field: r.fields[id].label, value: `${show(id)}${r.fields[id].unit ? ` ${r.fields[id].unit}` : ""}`, why });
  add("ecgHeartRate", "12-lead ECG rate at another moment (the ECG is outside this stage); shows the pulse deficit of AF against the 94 bpm pulse");
  add("rvspRecorded", "recorded as \"62 + RAP\": compared as the TR gradient");
  add("mitralVti", "the model's mitral VTI is not reported yet");
  add("ankleOedemaLeft", "qualitative; the model has no tissue fluid");
  add("echoRemarks", "free text; the mean gradient in it is read into the record");
  if (list(r, "diagnoses").length) out.push({ field: "Diagnoses", value: list(r, "diagnoses").join("; "), why: "read by the rules (rheumatic, pulmonary hypertension severity)" });
  return out;
}
