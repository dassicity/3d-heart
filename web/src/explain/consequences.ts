/**
 * What a condition changed in this simulation: the scenario run without it
 * and with it, compared measure by measure. A measure counts as changed when
 * it moved by more than a clinically noticeable amount; each belongs to a
 * part, which then glows as affected (the knock-on effects nobody scripted).
 */
import { compose } from "../variabilities/compose";
import { byId } from "../variabilities/registry";
import { resolveSettings, type Settings } from "../variabilities/types";
import { SimulationRun } from "../sim/run";
import type { PartKey } from "./parts";

export type Summary = ReturnType<SimulationRun["summary"]>;

interface Measure {
  label: string;
  unit: string;
  digits: number;
  /** Smallest change worth reporting. */
  noticeable: number;
  read: (m: Summary) => number;
  part: PartKey | null;
}

const valve = (v: "mitral" | "aortic" | "tricuspid" | "pulmonary", k: "meanGradient" | "peakVelocity" | "regurgitantFraction") => (m: Summary) => m.valves[v][k];
const pct = (f: (m: Summary) => number) => (m: Summary) => 100 * f(m);

export const MEASURES: readonly Measure[] = [
  { label: "Heart rate", unit: "bpm", digits: 0, noticeable: 5, read: (m) => m.heartRate, part: null },
  { label: "PR interval (atria → ventricles)", unit: "ms", digits: 0, noticeable: 20, read: (m) => m.prInterval, part: "avNode" },
  { label: "QRS width (ventricular activation)", unit: "ms", digits: 0, noticeable: 15, read: (m) => m.qrsDuration, part: null },
  { label: "Delay from QRS to ejection", unit: "ms", digits: 0, noticeable: 15, read: (m) => m.preEjectionPeriod, part: null },
  { label: "Systolic pressure", unit: "mmHg", digits: 0, noticeable: 6, read: (m) => m.aoSys, part: "aorta" },
  { label: "Diastolic pressure", unit: "mmHg", digits: 0, noticeable: 6, read: (m) => m.aoDia, part: "aorta" },
  { label: "Pulse pressure", unit: "mmHg", digits: 0, noticeable: 6, read: (m) => m.pulsePressure, part: "aorta" },
  { label: "Forward output", unit: "L/min", digits: 1, noticeable: 0.4, read: (m) => m.effectiveCo, part: null },
  { label: "LV end-diastolic volume", unit: "mL", digits: 0, noticeable: 12, read: (m) => m.lvEdv, part: "lv" },
  { label: "LV end-systolic volume", unit: "mL", digits: 0, noticeable: 12, read: (m) => m.lvEsv, part: "lv" },
  { label: "LV ejection fraction", unit: "%", digits: 0, noticeable: 4, read: pct((m) => m.lvEf), part: "lv" },
  { label: "LV peak pressure", unit: "mmHg", digits: 0, noticeable: 10, read: (m) => m.lvsp, part: "lv" },
  { label: "LV filling pressure (LVEDP)", unit: "mmHg", digits: 0, noticeable: 4, read: (m) => m.lvedp, part: "lv" },
  { label: "LA pressure", unit: "mmHg", digits: 0, noticeable: 3, read: (m) => m.laMean, part: "la" },
  { label: "LA largest volume", unit: "mL", digits: 0, noticeable: 15, read: (m) => m.laMax, part: "la" },
  { label: "RA pressure", unit: "mmHg", digits: 0, noticeable: 3, read: (m) => m.raMean, part: "ra" },
  { label: "RV end-diastolic volume", unit: "mL", digits: 0, noticeable: 12, read: (m) => m.rvEdv, part: "rv" },
  { label: "RV peak pressure (RVSP)", unit: "mmHg", digits: 0, noticeable: 6, read: (m) => m.rvsp, part: "rv" },
  { label: "Pulmonary artery pressure (mean)", unit: "mmHg", digits: 0, noticeable: 5, read: (m) => m.paMean, part: "pulmonaryArtery" },
  { label: "Mitral mean gradient", unit: "mmHg", digits: 1, noticeable: 3, read: valve("mitral", "meanGradient"), part: "mitral" },
  { label: "Mitral leak (share of each beat)", unit: "%", digits: 0, noticeable: 8, read: pct(valve("mitral", "regurgitantFraction")), part: "mitral" },
  { label: "Aortic peak velocity", unit: "m/s", digits: 1, noticeable: 0.4, read: valve("aortic", "peakVelocity"), part: "aortic" },
  { label: "Aortic mean gradient", unit: "mmHg", digits: 0, noticeable: 5, read: valve("aortic", "meanGradient"), part: "aortic" },
  { label: "Aortic leak (share of each beat)", unit: "%", digits: 0, noticeable: 8, read: pct(valve("aortic", "regurgitantFraction")), part: "aortic" },
  { label: "Tricuspid leak (share of each beat)", unit: "%", digits: 0, noticeable: 8, read: pct(valve("tricuspid", "regurgitantFraction")), part: "tricuspid" },
  { label: "Pulmonary valve peak velocity", unit: "m/s", digits: 1, noticeable: 0.4, read: valve("pulmonary", "peakVelocity"), part: "pulmonary" },
  { label: "Pulmonary leak (share of each beat)", unit: "%", digits: 0, noticeable: 8, read: pct(valve("pulmonary", "regurgitantFraction")), part: "pulmonary" },
  { label: "Septal shift in systole", unit: "mL", digits: 0, noticeable: 3, read: (m) => m.septalShiftSys, part: "septum" },
  { label: "Pericardial pressure", unit: "mmHg", digits: 0, noticeable: 3, read: (m) => m.pericardialPressure, part: "pericardium" },
  { label: "Arterial oxygen saturation", unit: "%", digits: 0, noticeable: 2, read: (m) => m.saO2, part: null },
  { label: "Lung : body flow (Qp:Qs)", unit: "", digits: 2, noticeable: 0.2, read: (m) => m.qpQs, part: null },
  { label: "Ischaemic share of the LV", unit: "%", digits: 0, noticeable: 5, read: pct((m) => m.ischaemia), part: "lv" },
];

export interface Change {
  label: string;
  unit: string;
  digits: number;
  before: number;
  after: number;
  part: PartKey | null;
  /** How many "noticeable" steps it moved. */
  size: number;
}

/** The measures that moved noticeably, largest first. */
export function changes(before: Summary, after: Summary): Change[] {
  const out: Change[] = [];
  for (const m of MEASURES) {
    const b = m.read(before), a = m.read(after);
    if (!Number.isFinite(a) && !Number.isFinite(b)) continue;
    const size = Number.isFinite(a) && Number.isFinite(b) ? Math.abs(a - b) / m.noticeable : Infinity;
    if (size >= 1) out.push({ label: m.label, unit: m.unit, digits: m.digits, before: b, after: a, part: m.part, size });
  }
  return out.sort((x, y) => y.size - x.size);
}

export interface ActiveCondition {
  id: string;
  settings: Settings;
}

export interface PairRequest {
  key: string;
  /** The scenario without the condition, and with it. */
  without: ActiveCondition[];
  with: ActiveCondition[];
  heartRate: number;
}

export interface PairResult {
  key: string;
  before: Summary;
  after: Summary;
}

function summaryOf(active: ActiveCondition[], heartRate: number): Summary {
  const scenario = compose(active.map((a) => ({ variability: byId(a.id), settings: resolveSettings(byId(a.id), a.settings) }))).scenario;
  scenario.circulation.heartRate = heartRate;
  const run = new SimulationRun(scenario.circulation);
  run.settle(60);
  return run.summary();
}

/** Run both scenarios to steady state (seconds of work: call it from a worker). */
export function runPair(req: PairRequest): PairResult {
  return { key: req.key, before: summaryOf(req.without, req.heartRate), after: summaryOf(req.with, req.heartRate) };
}
