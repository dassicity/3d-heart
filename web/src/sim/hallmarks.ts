/**
 * Hallmarks: the textbook numbers a simulated condition must reproduce.
 *
 * Every variability (M2 onward) ships a hallmark spec; the test suite runs the
 * simulation and checks it. As conditions multiply and interact, these specs
 * are what keep the simulation honest.
 */
import type { BeatMetrics } from "./metrics";
import { flattenMetrics } from "./metrics";

export type Range = readonly [min: number, max: number];
/** Keys as produced by flattenMetrics: "lvEf", "aortic.peakVelocity", … */
export type HallmarkSpec = Record<string, Range>;

export interface Violation {
  key: string;
  value: number;
  range: Range;
}

export function checkHallmarks(m: BeatMetrics, spec: HallmarkSpec): Violation[] {
  const flat = flattenMetrics(m);
  const out: Violation[] = [];
  for (const [key, range] of Object.entries(spec)) {
    const value = flat[key];
    if (value === undefined) throw new Error(`hallmark refers to unknown metric '${key}'`);
    if (!(value >= range[0] && value <= range[1])) out.push({ key, value, range });
  }
  return out;
}

/**
 * Healthy adult at rest, 70 bpm. Ranges are normal adult values (ASE/EACVI
 * chamber and Doppler norms, standard catheter pressures), with the LV held to
 * the UK Biobank atlas mean it is drawn on (EDV 141, ESV 62 mL).
 */
export const HEALTHY: HallmarkSpec = {
  heartRate: [69, 71],
  lvEdv: [134, 148],
  lvEsv: [55, 69],
  lvEf: [0.52, 0.63],
  rvEf: [0.45, 0.62],
  laMax: [40, 65],
  laMin: [18, 35],
  co: [4.8, 6.3],
  aoSys: [110, 130],
  aoDia: [68, 85],
  aoMean: [85, 100],
  lvedp: [5, 12],
  laMean: [5, 12],
  raMean: [2, 7],
  rvsp: [18, 30],
  paDia: [6, 14],
  paMean: [10, 20],
  ejectionTime: [0.25, 0.33],
  qrsDuration: [70, 100],
  prInterval: [120, 200],
  // Weissler: PEP = 131 − 0.4·HR ms (103 ms at 70 bpm).
  preEjectionPeriod: [88, 120],
  // Diastolic function (ASE/EACVI 2016 normal ranges; e′ is a relaxation-based estimate).
  ivrt: [60, 100],
  decelerationTime: [140, 240],
  tau: [25, 45],
  eOverEPrime: [4, 10],
  qpQs: [0.95, 1.05],
  mitralE: [0.6, 1.3],
  eOverA: [1.0, 2.2],
  "aortic.peakVelocity": [0.9, 1.7],
  "pulmonary.peakVelocity": [0.6, 1.2],
  "aortic.regurgitantFraction": [0, 0.05],
  "mitral.regurgitantFraction": [0, 0.05],
  "tricuspid.regurgitantFraction": [0, 0.05],
  "pulmonary.regurgitantFraction": [0, 0.05],
};
