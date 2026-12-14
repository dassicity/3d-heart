/**
 * Coronary territories and myocardial supply against demand.
 *
 * Territories follow the AHA 17-segment assignment, with dominance deciding
 * who supplies the inferior wall (the posterior descending artery) and the RCA
 * supplying the RV free wall.
 *
 * Supply–demand: each territory's maximal flow is its flow reserve, cut by any
 * stenosis, scaled by coronary perfusion pressure and by the share of the
 * cycle spent in diastole (the LV is perfused in diastole). Demand is the
 * rate–pressure product, wall stress and contractile state, relative to
 * rest. Where demand beats maximal supply, the territory's contractility
 * falls, beat by beat. So a 95 % stenosis is ischaemic at rest, an 80 % one
 * only with exertion, and a hypertrophied LV with aortic stenosis (its flow
 * reserve cut by the hypertrophy) becomes ischaemic on exertion, with no
 * scripting.
 */
import type { CirculationParams } from "./params";

export type Artery = "lad" | "lcx" | "rca";
export type Site = "proximal" | "mid" | "distal";
export type Dominance = "right" | "left" | "co";

export interface Territory {
  /** Segments that lose the most function. */
  core: number[];
  /** Watershed segments shared with a neighbouring artery: partly affected. */
  border: number[];
}

/**
 * Segments supplied by an artery beyond a given site (AHA 2002 assignment,
 * with dominance deciding who supplies the inferior wall via the posterior
 * descending artery). RCA occlusion before its RV branches takes RV free wall
 * with it.
 */
export function territory(artery: Artery, site: Site, dominance: Dominance): Territory {
  const inferior = { core: [3, 4, 9, 10, 15], border: [5, 11] };
  switch (artery) {
    case "lad":
      return site === "proximal"
        ? { core: [1, 2, 7, 8, 13, 14, 17], border: [12, 16] }
        : site === "mid"
          ? { core: [7, 8, 13, 14, 17], border: [2, 12, 16] }
          : { core: [13, 14, 17], border: [15, 16] };
    case "lcx": {
      const t: Territory = site === "proximal" ? { core: [5, 6, 11, 12], border: [16] } : { core: [5, 11], border: [6, 12, 16] };
      if (dominance === "left") return { core: [...t.core, 4, 10, 15], border: [...t.border, 3, 9] };
      if (dominance === "co") return { core: t.core, border: [...t.border, 4, 10] };
      return t;
    }
    case "rca": {
      const rv = site === "proximal" ? [18, 19, 20] : [];
      if (dominance === "left") return { core: rv, border: [3] };
      if (dominance === "co") return { core: [...rv, 3, 9, 15], border: [4, 10] };
      if (site === "distal") return { core: [4, 10, 15], border: [3, 9] };
      return { core: [...rv, ...inferior.core], border: inferior.border };
    }
  }
}

/** The arteries supplying each segment (index = id − 1); two when co-dominant (shared supply). */
export function segmentSupply(dominance: Dominance): Artery[][] {
  const out: Artery[][] = Array.from({ length: 21 }, () => []);
  const give = (a: Artery, segs: number[]) => segs.forEach((s) => out[s - 1].push(a));
  give("lad", [1, 2, 7, 8, 13, 14, 17]);
  give("lcx", [5, 6, 11, 12, 16]);
  give("rca", [18, 19, 20, 21]);
  const inferior = [3, 4, 9, 10, 15];
  if (dominance === "right") give("rca", inferior);
  else if (dominance === "left") give("lcx", inferior);
  else {
    give("rca", [3, 9, 15]);
    give("rca", [4, 10]);
    give("lcx", [4, 10]);
  }
  return out;
}

/**
 * Maximal flow through a stenosis relative to an open artery (diameter
 * stenosis 0–1), after the classic pressure–flow curves (Gould): unaffected
 * below ~50 %, halved near 80 %, near zero above 95 %.
 */
export function stenosisReserve(s: number): number {
  const xs = [0, 0.5, 0.7, 0.8, 0.9, 0.95, 0.99, 1];
  const ys = [1, 0.95, 0.75, 0.5, 0.22, 0.12, 0.04, 0];
  if (s <= 0) return 1;
  for (let i = 1; i < xs.length; i++) {
    if (s <= xs[i]) return ys[i - 1] + ((s - xs[i - 1]) / (xs[i] - xs[i - 1])) * (ys[i] - ys[i - 1]);
  }
  return 0;
}

/** What the last beat asked of and offered the coronary circulation. */
export interface PerfusionState {
  heartRate: number;
  lvsp: number;
  rvsp: number;
  /** Mean aortic pressure while the aortic valve is shut (diastolic perfusion pressure source), mmHg. */
  aoDiastolicMean: number;
  aoMean: number;
  lvedp: number;
  rvDiastolicMean: number;
  /** Share of the cycle with the aortic valve shut. */
  diastolicFraction: number;
  lvEdv: number;
  /** Contractile state relative to rest (autonomic and drug inotropy): a third determinant of oxygen demand. */
  inotropy: number;
}

/** Healthy resting references (70 bpm calibration). */
const REST = { rpp: 70 * 115, cpp: 71, dtf: 0.63, edv: 141, rvRpp: 70 * 20, rvCpp: 88 };
/** Contractility lost per unit of supply deficit. */
const DEFICIT_GAIN = 1.6;

/**
 * Target contractility multiplier per segment (1 = fully perfused) for the
 * current coronary anatomy and last beat's haemodynamics.
 */
export function perfusionTargets(c: CirculationParams["coronary"], s: PerfusionState): number[] {
  const supply = segmentSupply(c.dominance);
  const reserve: Record<Artery, number> = { lad: stenosisReserve(c.lad), lcx: stenosisReserve(c.lcx), rca: stenosisReserve(c.rca) };
  const cpp = Math.max(0, s.aoDiastolicMean - s.lvedp) / REST.cpp;
  const timing = Math.sqrt(Math.max(0.05, s.diastolicFraction) / REST.dtf);
  const lvDemand = ((s.heartRate * s.lvsp) / REST.rpp) * Math.cbrt(Math.max(20, s.lvEdv) / REST.edv) * s.inotropy;
  // The RV is perfused through systole as well, unless its pressure nears aortic.
  const rvCpp = Math.max(0, s.aoMean - s.rvDiastolicMean) / REST.rvCpp;
  const rvDemand = (s.heartRate / 70) * Math.pow(Math.max(5, s.rvsp) / 20, 0.7) * s.inotropy;
  return supply.map((arteries, i) => {
    const rv = i >= 17;
    const r = arteries.reduce((sum, a) => sum + reserve[a], 0) / arteries.length;
    const maxSupply = c.flowReserve * r * (rv ? rvCpp : cpp * timing);
    const demand = rv ? rvDemand : lvDemand;
    const deficit = Math.max(0, 1 - maxSupply / demand);
    return Math.min(1, Math.max(0.05, 1 - DEFICIT_GAIN * deficit));
  });
}
