/**
 * Ventricular conduction patterns → activation time of every wall segment.
 *
 * A pattern is a set of sites where activation begins (with delays) and the
 * conduction velocity in each ventricle. A segment activates when the earliest
 * wave reaches it: t = min over sites (delay + path length / velocity), path
 * lengths from the atlas (segmentTable.generated.ts).
 *
 *  - normal: the His–Purkinje system delivers activation to both septal
 *    surfaces and both LV fascicle territories almost at once, and fast
 *    Purkinje-assisted conduction finishes the job — QRS ≈ 90 ms.
 *  - bundle branch block: the blocked side loses its sites and is activated
 *    slowly, muscle to muscle, from the other side — QRS ≥ 120 ms.
 *  - pacing, ectopic beats, VT: activation starts at one site and spreads
 *    through muscle alone — wide QRS, dyssynchronous contraction.
 *
 * The mechanics then follow automatically: each chamber's contraction is the
 * area-weighted sum of its segments' contractions (activation.ts), so a
 * spread-out activation gives a lower, slower, less efficient contraction.
 */
import { SEGMENTS, SEPTAL_SEGMENTS, type SourceSite } from "./segments";
import { SEGMENT_TABLE } from "./segmentTable.generated";

export interface ConductionPattern {
  sources: { site: SourceSite; delay: number /* s */ }[];
  /** Conduction velocity, mm/ms, in LV and RV muscle for this pattern. */
  lvVelocity: number;
  rvVelocity: number;
}

/** Purkinje-assisted conduction in a normally conducting ventricle, mm/ms. */
export const FAST_CV = 0.85;
/** Muscle-to-muscle conduction without the Purkinje network, mm/ms. */
export const SLOW_CV = 0.65;
/** A blocked right bundle leaves the thin RV wall conducting slowest of all, mm/ms. */
const RBBB_RV_CV = 0.55;
/** Focal beats engage some RV Purkinje fibres, so the RV conducts a little faster than LV muscle. */
const FOCAL_RV_FACTOR = 1.15;

const NORMAL_SOURCES: ConductionPattern["sources"] = [
  { site: "lv-septum-mid", delay: 0 },
  { site: "lv-anterior-papillary", delay: 0.005 },
  { site: "lv-posterior-papillary", delay: 0.005 },
  { site: "rv-septal-apical", delay: 0.005 },
];

export type BundleConduction = "normal" | "lbbb" | "rbbb" | "lafb" | "lpfb";

/** The pattern of a beat conducted through the AV node and bundles. */
export function conductedPattern(block: BundleConduction, cvScale: number, wpw?: { site: SourceSite; preexcitation: number }): ConductionPattern {
  let sources = NORMAL_SOURCES;
  let lv = FAST_CV, rv = FAST_CV;
  switch (block) {
    case "lbbb":
      sources = NORMAL_SOURCES.filter((s) => s.site === "rv-septal-apical").map((s) => ({ ...s, delay: 0 }));
      lv = SLOW_CV;
      break;
    case "rbbb":
      sources = NORMAL_SOURCES.filter((s) => s.site !== "rv-septal-apical");
      rv = RBBB_RV_CV;
      break;
    case "lafb":
      sources = NORMAL_SOURCES.filter((s) => s.site !== "lv-anterior-papillary");
      break;
    case "lpfb":
      sources = NORMAL_SOURCES.filter((s) => s.site !== "lv-posterior-papillary");
      break;
  }
  if (wpw) {
    // Pre-excitation: the accessory pathway starts activation early; the normal
    // system follows `preexcitation` seconds later (the short PR, the delta wave).
    sources = [{ site: wpw.site, delay: 0 }, ...sources.map((s) => ({ ...s, delay: s.delay + wpw.preexcitation }))];
  }
  return { sources, lvVelocity: lv * cvScale, rvVelocity: rv * cvScale };
}

/** A beat that starts at one site and spreads through muscle alone (ectopic, paced, VT). */
export function focalPattern(sites: { site: SourceSite; delay: number }[], cvScale: number): ConductionPattern {
  return { sources: sites, lvVelocity: SLOW_CV * cvScale, rvVelocity: SLOW_CV * FOCAL_RV_FACTOR * cvScale };
}

/** Activation time of each segment (s after the pattern's first activation), index = segment id − 1. */
export function segmentActivation(p: ConductionPattern): number[] {
  const t = SEGMENTS.map((seg, i) => {
    const v = seg.ventricle === "LV" ? p.lvVelocity : p.rvVelocity;
    let best = Infinity;
    for (const s of p.sources) best = Math.min(best, s.delay + SEGMENT_TABLE.distance[s.site][i] / v / 1000);
    return best;
  });
  const first = Math.min(...p.sources.map((s) => s.delay));
  return t.map((x) => x - first);
}

/** QRS duration: first to last segment activation, s. */
export function qrsDuration(activation: number[]): number {
  return Math.max(...activation) - Math.min(...activation, 0);
}

/** Weights of the segments that drive each ventricle's contraction (sum to 1 per ventricle). */
export const LV_WEIGHTS: number[] = SEGMENTS.map((s, i) => (s.ventricle === "LV" ? SEGMENT_TABLE.weight[i] : 0));
/** RV contraction: its free wall (75 %) and the septum it shares with the LV (25 %). */
export const RV_WEIGHTS: number[] = (() => {
  const septalTotal = SEPTAL_SEGMENTS.reduce((t, id) => t + SEGMENT_TABLE.weight[id - 1], 0);
  return SEGMENTS.map((s, i) =>
    s.ventricle === "RV" ? 0.75 * SEGMENT_TABLE.weight[i] : SEPTAL_SEGMENTS.includes(s.id) ? (0.25 * SEGMENT_TABLE.weight[i]) / septalTotal : 0,
  );
})();
