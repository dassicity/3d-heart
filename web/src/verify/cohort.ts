/**
 * Cohort validation (M9): the unchanged simulator, built from each
 * participant's workbook record by the M7 rules alone (nothing tuned), compared
 * with what was measured; and where each participant's LV sits against the
 * atlas. Validation only: nothing is fitted across participants.
 *
 * `npm run verify:cohort` runs every participant and writes the results file
 * and COHORT.md; the report is rebuilt from the stored results in the tests.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { CHECKS, compare, type Role } from "./checks";
import { patientScenario, type TemplateReadings } from "./patientScenario";
import { list, num, text, type PatientRecord } from "./record";
import { FIT_DIMENSIONS, fitShape, placeIn, type Dimensions } from "./shapeFit";
import { loadAtlas, scenarioOf, simulate } from "./simulate";

const PATIENTS = resolve(import.meta.dirname, "../../../patients");
export const COHORT_FILE = resolve(PATIENTS, "cohort.json");
export const RESULTS_FILE = resolve(PATIENTS, "cohort-results.json");

export function loadCohort(): PatientRecord[] {
  return (JSON.parse(readFileSync(COHORT_FILE, "utf8")) as { records: PatientRecord[] }).records;
}

/**
 * The stored results. JSON writes a not-measurable value (NaN) as null; read
 * it back as NaN, or arithmetic would quietly treat it as 0.
 */
export function loadResults(): ParticipantResult[] {
  return JSON.parse(readFileSync(RESULTS_FILE, "utf8"), (key, value) => (value === null && key !== "shape" ? NaN : value)) as ParticipantResult[];
}

/** Checks that cannot tell anything in this cohort. */
const SKIPPED_CHECKS = new Set([
  "jvp", // recorded "Normal" for every participant: a default, not an examination
]);

export interface CheckResult {
  id: string;
  measured: number;
  simulated: number;
  role: Role;
  pass: boolean;
}

export interface ParticipantResult {
  id: string;
  group: "healthy" | "pathological" | "unlabelled";
  /** Graded lesions, e.g. "MS severe". */
  lesions: string[];
  af: boolean;
  /** The variabilities the rules switched on. */
  conditions: string[];
  /** Medications on the record the rules could not place. */
  unrecognised: string[];
  checks: CheckResult[];
  /** The atlas test: free-fit ‖b‖ (and how far that fit misses, RMS mm), and the place among sampled atlas shapes. */
  shape: { norm: number; misfit: number; mahalanobis: number; beyond: number; z: Dimensions; dims: string[] } | null;
  /** Set when the participant could not be simulated. */
  excluded?: string;
}

const LESION_FIELDS: [string, string][] = [
  ["msGrade", "MS"], ["mrGrade", "MR"], ["asGrade", "AS"], ["arGrade", "AR"],
  ["tsGrade", "TS"], ["trGrade", "TR"], ["psGrade", "PS"], ["prGrade", "PR"],
];

export function lesionsOf(r: PatientRecord): string[] {
  return LESION_FIELDS.flatMap(([f, name]) => {
    const g = text(r, f)?.toLowerCase();
    return g === "mild" || g === "moderate" || g === "severe" ? [`${name} ${g}`] : [];
  });
}

export function groupOf(r: PatientRecord): ParticipantResult["group"] {
  const h = text(r, "healthy")?.toLowerCase();
  return h === "yes" ? "healthy" : h === "no" ? "pathological" : "unlabelled";
}

/** Simulate one participant from their record and compare. */
export function validateParticipant(r: PatientRecord, template: TemplateReadings, population: readonly Dimensions[]): ParticipantResult {
  const base = { id: r.id, group: groupOf(r), lesions: lesionsOf(r), af: false, conditions: [] as string[], unrecognised: [] as string[], checks: [] as CheckResult[], shape: null };
  if (num(r, "lvidd") === undefined && num(r, "laAp") === undefined && num(r, "bpSys") === undefined) {
    return { ...base, excluded: "no echo or blood-pressure measurements" };
  }
  const ps = patientScenario(r, template);
  const scenario = scenarioOf(ps.conditions);
  if (ps.heartRate !== undefined) scenario.circulation.heartRate = ps.heartRate;
  const values = simulate(scenario).values;
  const checks = compare(r, ps.notes, values)
    .filter((row) => row.measured !== undefined && Number.isFinite(row.measured) && !SKIPPED_CHECKS.has(row.spec.id))
    .map((row) => ({ id: row.spec.id, measured: row.measured!, simulated: row.simulated, role: row.role, pass: row.pass }));

  // The atlas test on the LV dimensions the record has (the workbook's wall value is the posterior wall).
  const target = { lvidd: num(r, "lvidd") ?? NaN, lvids: num(r, "lvids") ?? NaN, ivsd: num(r, "ivsd") ?? NaN, pwtd: num(r, "pwtd") ?? num(r, "lvWall") ?? NaN } as Dimensions;
  let shape: ParticipantResult["shape"] = null;
  if (Number.isFinite(target.lvidd) && Number.isFinite(target.lvids) && Number.isFinite(target.pwtd)) {
    const { atlas, measurer } = loadAtlas();
    const fit = fitShape(atlas, measurer, target, false);
    const place = placeIn(population, target);
    const dims = FIT_DIMENSIONS.filter((d) => Number.isFinite(target[d.id]));
    const misfit = Math.sqrt(dims.reduce((s, d) => s + fit.misfit[d.id] ** 2, 0) / dims.length);
    shape = { norm: fit.norm, misfit, mahalanobis: place.mahalanobis, beyond: place.beyond, z: place.z, dims: dims.map((d) => d.id) };
  }
  return {
    ...base,
    af: "atrial-fibrillation" in ps.conditions,
    conditions: Object.keys(ps.conditions),
    unrecognised: ps.notes.filter((n) => n.why.startsWith("not recognised")).map((n) => n.setting),
    checks,
    shape,
  };
}

/** Diagnoses and medications on the records, for the report's data notes. */
export function recordFacts(records: readonly PatientRecord[]) {
  const implausibleSize = records.filter((r) => {
    const h = num(r, "height"), w = num(r, "weight");
    return (h !== undefined && (h < 130 || h > 210)) || (w !== undefined && (w < 30 || w > 200));
  }).length;
  const meds = new Map<string, number>();
  for (const r of records) for (const m of new Set(list(r, "medications").map((x) => x.toLowerCase()))) meds.set(m, (meds.get(m) ?? 0) + 1);
  return { implausibleSize, medicationSpellings: meds.size };
}

/** The checks, in report order, that any participant has. */
export function checkOrder(results: readonly ParticipantResult[]): string[] {
  const seen = new Set(results.flatMap((r) => r.checks.map((c) => c.id)));
  return CHECKS.map((c) => c.id).filter((id) => seen.has(id));
}
