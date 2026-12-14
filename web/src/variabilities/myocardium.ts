/**
 * Left-ventricular function and regional myocardial disease.
 *
 * Global function acts on the chamber (Ees, relaxation, stiffness). Regional
 * disease acts per wall segment (AHA 17 + RV 18–21): each segment's
 * contractility weights its share of the ventricle's contraction in the
 * physiology and scales its motion on the drawn heart, where the remaining
 * segments work harder to eject what the circulation says they eject. Chronic
 * courses add the remodelling a heart builds: dilation, thinning, fluid
 * retention.
 *
 * Contractility per segment: 1 normal, 0.5 hypokinetic, 0 akinetic,
 * < 0 dyskinetic (bulges out in systole), > 1 hyperkinetic. Reductions use
 * `min` (the worst lesion on a segment wins); hyperkinesis uses `scale`, so it
 * can never revive a segment another condition has made akinetic.
 */
import { territory, type Artery, type Dominance, type Site } from "../sim/coronary";
import { SEGMENTS } from "../sim/segments";
import type { Effect, Settings, Variability } from "./types";

const fx = (path: string, op: Effect["op"], value: number | boolean | string): Effect => ({ path, op, value });
const choice = (label: string, options: readonly { value: string; label: string }[], def: string) => ({ kind: "choice", label, options, default: def }) as const;
const num = (label: string, min: number, max: number, step: number, unit: string, def: number) =>
  ({ kind: "number", label, min, max, step, unit, default: def }) as const;
const opts = (pairs: Record<string, string>) => Object.entries(pairs).map(([value, label]) => ({ value, label }));

const GROUP = "Left ventricle";
const LV = (key: string) => `circulation.chambers.lv.${key}`;

// ---------------------------------------------------------------- segments

const contract = (seg: number, op: Effect["op"], value: number) => fx(`circulation.segments.contractility.${seg - 1}`, op, value);
/** Cap each segment's contractility at `value` (the worst lesion wins). */
export const reduce = (segs: readonly number[], value: number): Effect[] => segs.map((s) => contract(s, "min", value));
/** Hyperkinesis: scales whatever function a segment has left. */
export const boost = (segs: readonly number[], factor: number): Effect[] => segs.map((s) => contract(s, "scale", factor));
export const thicken = (segs: readonly number[], mm: number): Effect[] => segs.map((s) => fx(`remodel.segmentWall.${s - 1}`, "add", mm));
export const bulge = (segs: readonly number[], mm: number): Effect[] => segs.map((s) => fx(`remodel.segmentBulge.${s - 1}`, "add", mm));

const BASAL = [1, 2, 3, 4, 5, 6];
const MID = [7, 8, 9, 10, 11, 12];
const APICAL = [13, 14, 15, 16, 17];

/** Piecewise-linear interpolation through (xs, ys); xs ascending. */
export function interp(x: number, xs: readonly number[], ys: readonly number[]): number {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) {
    if (x <= xs[i]) return ys[i - 1] + ((x - xs[i - 1]) / (xs[i] - xs[i - 1])) * (ys[i] - ys[i - 1]);
  }
  return ys[ys.length - 1];
}

// ---------------------------------------------------------------- coronary territories

export { territory, type Territory } from "../sim/coronary";
const artery = choice("Artery", opts({ lad: "Left anterior descending", lcx: "Circumflex", rca: "Right coronary" }), "lad");
const site = choice("Occlusion site", opts({ proximal: "Proximal", mid: "Mid", distal: "Distal" }), "proximal");
const dominance = choice("Dominance", opts({ right: "Right (85 %)", left: "Left", co: "Co-dominant" }), "right");
const territoryOf = (s: Settings) => territory(s.artery as Artery, s.site as Site, s.dominance as Dominance);
const ARTERY_SHORT: Record<string, string> = { lad: "LAD", lcx: "LCx", rca: "RCA" };

// ---------------------------------------------------------------- global function

export const lvSystolicFunction: Variability = {
  id: "lv-systolic-function",
  group: GROUP,
  label: "LV systolic function",
  summary:
    "LV contractility (end-systolic elastance) from hyperdynamic to severely reduced. The chronic course of a weak LV dilates it and retains fluid to hold output up (HFrEF), with a blunted force–frequency response.",
  source: "simulated",
  fidelity: "full",
  controls: {
    severity: choice("Function", opts({ hyperdynamic: "Hyperdynamic", mild: "Mildly reduced", moderate: "Moderately reduced", severe: "Severely reduced" }), "moderate"),
    contractility: {
      kind: "number",
      label: "Contractility",
      min: 10,
      max: 200,
      step: 5,
      unit: "% of normal",
      default: 50,
      follows: { control: "severity", values: { hyperdynamic: 150, mild: 70, moderate: 50, severe: 30 } },
    },
    course: choice("Course", opts({ chronic: "Chronic (remodelled)", acute: "Acute" }), "chronic"),
  },
  effects: (s) => {
    const c = (s.contractility as number) / 100;
    const e = [fx(LV("ees"), "scale", c)];
    if (s.course === "chronic" && c < 1) {
      e.push(
        fx(LV("v0"), "add", interp(c, [0.2, 0.3, 0.5, 0.7, 1], [130, 100, 36, 16, 0])),
        fx("circulation.bloodVolume", "add", interp(c, [0.2, 0.3, 0.5, 0.7, 1], [480, 420, 230, 120, 0])),
        // Failing myocardium relaxes slowly and loses its rate-staircase.
        fx("circulation.activation.lvRelaxation", "max", interp(c, [0.3, 0.7, 1], [1.4, 1.15, 1])),
        fx("circulation.mechanics.forceFrequency", "min", interp(c, [0.3, 0.7, 1], [-0.3, -0.1, 0])),
        fx("remodel.lvWall", "add", interp(c, [0.3, 0.7, 1], [-1, -0.5, 0])),
        fx("remodel.lvSphericity", "add", interp(c, [0.3, 0.7, 1], [0.25, 0.1, 0])),
        // Neurohormonal vasoconstriction holds blood pressure up.
        fx("circulation.resistances.systemic", "scale", interp(c, [0.3, 0.7, 1], [1.3, 1.1, 1])),
        fx("remodel.lvResize", "set", true),
      );
    }
    return e;
  },
  status: (s) => `${s.contractility} % · ${s.course}`,
  hallmarks: [
    { name: "hyperdynamic", settings: { severity: "hyperdynamic" }, spec: { lvEf: [0.66, 0.8], aoSys: [112, 135] } },
    { name: "mildly reduced · chronic", settings: { severity: "mild" }, spec: { lvEf: [0.41, 0.5], lvEdv: [160, 215], co: [4.6, 6.2] } },
    { name: "moderately reduced · chronic", settings: { severity: "moderate" }, spec: { lvEf: [0.3, 0.4], lvEdv: [190, 260], laMean: [10, 20], co: [4.3, 6] } },
    { name: "severely reduced · chronic", settings: { severity: "severe" }, spec: { lvEf: [0.12, 0.3], lvEdv: [250, 360], laMean: [16, 32], lvedp: [18, 40] } },
    { name: "moderately reduced · acute", settings: { severity: "moderate", course: "acute" }, spec: { lvEf: [0.36, 0.46], lvEdv: [150, 175], co: [4, 5.2], aoSys: [85, 105] } },
  ],
};

const GRADE = { i: "I · impaired relaxation", ii: "II · pseudonormal", iii: "III · restrictive" } as const;

export const diastolicDysfunction: Variability = {
  id: "diastolic-dysfunction",
  group: GROUP,
  label: "Diastolic dysfunction",
  summary:
    "Slow active relaxation (longer τ and IVRT) and a stiffer chamber. Grade I: relaxation alone, filled late by a harder-working atrium; II: raised filling pressure masks the pattern (pseudonormal); III: a stiff, overfilled LV fills early and abruptly (restrictive).",
  source: "simulated",
  fidelity: "full",
  controls: {
    grade: choice("Grade", opts(GRADE), "i"),
    relaxation: {
      kind: "number",
      label: "Relaxation slowing",
      min: 1,
      max: 4,
      step: 0.1,
      unit: "×",
      default: 2.5,
      follows: { control: "grade", values: { i: 2.5, ii: 2.5, iii: 2 } },
    },
    stiffness: {
      kind: "number",
      label: "Chamber stiffness",
      min: 1,
      max: 2.5,
      step: 0.05,
      unit: "×",
      default: 1,
      follows: { control: "grade", values: { i: 1, ii: 1.35, iii: 1.7 } },
    },
  },
  effects: (s) => {
    const stiff = s.stiffness as number;
    // The atrium compensates for slow early filling (booster pump), until it fails too.
    const booster = { i: 2.5, ii: 1.5, iii: 1.2 }[s.grade as keyof typeof GRADE];
    return [
      fx("circulation.activation.lvRelaxation", "max", s.relaxation as number),
      fx(LV("edB"), "scale", stiff),
      fx("circulation.chambers.la.ees", "scale", booster),
      // A stiff LV raises filling pressure: fluid is retained and the atrium enlarges.
      fx("circulation.bloodVolume", "add", 600 * (stiff - 1)),
      fx("circulation.chambers.la.v0", "add", 40 * (stiff - 1)),
    ];
  },
  status: (s) => `grade ${String(s.grade).toUpperCase()} · relaxation ×${s.relaxation} · stiffness ×${s.stiffness}`,
  hallmarks: [
    // ASE/EACVI 2016. The model's E wave is less sensitive to τ than real hearts:
    // grade I brings E/A to ~1 rather than below 0.8 (see FINDINGS.md).
    {
      name: "grade I",
      settings: { grade: "i" },
      spec: { tau: [46, 65], ivrt: [110, 170], decelerationTime: [200, 300], eOverA: [0.7, 1.2], laMean: [4, 12], lvEf: [0.52, 0.63] },
    },
    {
      name: "grade II",
      settings: { grade: "ii" },
      spec: { eOverA: [0.8, 2], decelerationTime: [140, 200], eOverEPrime: [14, 26], laMean: [13, 22], lvedp: [15, 30] },
    },
    {
      name: "grade III",
      settings: { grade: "iii" },
      spec: { eOverA: [2, 6], decelerationTime: [70, 160], ivrt: [50, 100], laMean: [20, 35], lvedp: [22, 45] },
    },
  ],
};

export const myocardialMechanics: Variability = {
  id: "myocardial-mechanics",
  group: GROUP,
  label: "Myocardial mechanics",
  summary:
    "How contractility responds beat to beat: to filling (Frank–Starling gain), to rate (Bowditch force–frequency staircase), after a pause (post-extrasystolic potentiation), and slowly to afterload (Anrep effect).",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    frankStarling: num("Frank–Starling gain", -1, 2, 0.1, "", 0.5),
    forceFrequency: num("Force–frequency", -0.5, 1, 0.05, "per 70 bpm", 0.3),
    potentiation: num("Post-pause potentiation", 0, 1, 0.05, "", 0.25),
    anrep: num("Anrep gain", 0, 1, 0.05, "", 0.3),
  },
  effects: (s) => [
    fx("circulation.mechanics.frankStarling", "set", s.frankStarling as number),
    fx("circulation.mechanics.forceFrequency", "set", s.forceFrequency as number),
    fx("circulation.mechanics.potentiation", "set", s.potentiation as number),
    fx("circulation.mechanics.anrep", "set", s.anrep as number),
  ],
  status: (s) => `FS ${s.frankStarling} · FFR ${s.forceFrequency} · PESP ${s.potentiation} · Anrep ${s.anrep}`,
  hallmarks: [{ name: "defaults at rest", settings: {}, spec: { lvEf: [0.52, 0.64], co: [4.8, 6.4], aoSys: [108, 132] } }],
};

export const wallMechanics: Variability = {
  id: "wall-mechanics",
  group: GROUP,
  label: "Wall mechanics",
  summary:
    "How the walls move to eject the same volume: more long-axis shortening (base descent) or more wall thickening, and how much the apex wrings against the base (twist).",
  source: "simulated",
  fidelity: "visual",
  controls: {
    longitudinal: num("Long-axis share", -1, 1, 0.05, "", 0.3),
    twist: num("Extra twist", -20, 30, 1, "°", 12),
  },
  effects: (s) => [fx("wallMotion.longitudinal", "set", s.longitudinal as number), fx("wallMotion.twist", "set", s.twist as number)],
  status: (s) => `long-axis ${s.longitudinal} · twist ${s.twist}°`,
  hallmarks: [{ name: "defaults", settings: {}, spec: { lvEf: [0.52, 0.63] } }],
};

// ---------------------------------------------------------------- regional

const MOTION = { normal: 1, hyperkinetic: 1.35, hypokinetic: 0.5, akinetic: 0, dyskinetic: -0.35 } as const;
const MOTION_OPTIONS = opts({ normal: "Normal", hyperkinetic: "Hyperkinetic", hypokinetic: "Hypokinetic", akinetic: "Akinetic", dyskinetic: "Dyskinetic" });

export const regionalWallMotion: Variability = {
  id: "regional-wall-motion",
  group: GROUP,
  label: "Regional wall motion",
  summary:
    "Motion of each of the 17 LV and 4 RV free-wall segments, set one by one: the segment's share of contraction in the physiology and its movement on the heart.",
  source: "simulated",
  fidelity: "full",
  controls: Object.fromEntries(SEGMENTS.map((g) => [`s${g.id}`, choice(`${g.id} · ${g.name}`, MOTION_OPTIONS, "normal")])),
  effects: (s) =>
    SEGMENTS.flatMap((g) => {
      const m = s[`s${g.id}`] as keyof typeof MOTION;
      if (m === "normal") return [];
      return m === "hyperkinetic" ? boost([g.id], MOTION.hyperkinetic) : reduce([g.id], MOTION[m]);
    }),
  status: (s) => {
    const abnormal = SEGMENTS.filter((g) => s[`s${g.id}`] !== "normal").length;
    return abnormal ? `${abnormal} segment${abnormal > 1 ? "s" : ""} abnormal` : "all normal";
  },
  hallmarks: [
    { name: "apical segments akinetic", settings: Object.fromEntries(APICAL.map((id) => [`s${id}`, "akinetic"])), spec: { lvEf: [0.4, 0.53], lvedp: [8, 16] } },
    { name: "defaults (all normal)", settings: {}, spec: { lvEf: [0.52, 0.63] } },
  ],
};

export const ischaemia: Variability = {
  id: "ischaemia",
  group: GROUP,
  label: "Myocardial ischaemia",
  summary:
    "Reversible loss of function in one coronary territory (supply by artery, site and dominance): the territory becomes hypokinetic or akinetic and relaxes slowly; the rest of the wall moves more to compensate.",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    artery,
    site,
    dominance,
    severity: choice("Severity", opts({ mild: "Mild (hypokinetic)", moderate: "Moderate", severe: "Severe (akinetic)" }), "moderate"),
  },
  effects: (s) => {
    const t = territoryOf(s);
    const [core, border, relax] = { mild: [0.6, 0.85, 1.3], moderate: [0.35, 0.7, 1.6], severe: [0.05, 0.5, 1.9] }[s.severity as "mild"]!;
    return [...reduce(t.core, core), ...reduce(t.border, border), fx("circulation.activation.lvRelaxation", "max", relax), fx(LV("edB"), "scale", 1.1)];
  },
  status: (s) => `${ARTERY_SHORT[s.artery as string]} ${s.site} · ${s.severity}`,
  hallmarks: [
    { name: "proximal LAD · severe", settings: { severity: "severe" }, spec: { lvEf: [0.3, 0.46], lvedp: [12, 25], tau: [38, 75] } },
    { name: "RCA · moderate", settings: { artery: "rca", severity: "moderate" }, spec: { lvEf: [0.44, 0.56], rvEf: [0.35, 0.55] } },
    { name: "distal circumflex · mild", settings: { artery: "lcx", site: "distal", severity: "mild" }, spec: { lvEf: [0.5, 0.6] } },
  ],
};

export const myocardialInfarction: Variability = {
  id: "myocardial-infarction",
  group: GROUP,
  label: "Myocardial infarction",
  summary:
    "Dead myocardium in one coronary territory. Acute: the territory stops contracting. Healed: a thin scar that may move paradoxically, with the LV dilated and fluid retained (post-infarct remodelling). Subendocardial infarcts leave the outer wall working.",
  source: "simulated",
  fidelity: "full",
  controls: {
    artery,
    site,
    dominance,
    transmurality: choice("Transmurality", opts({ transmural: "Transmural", subendocardial: "Subendocardial" }), "transmural"),
    age: choice("Age", opts({ acute: "Acute", healed: "Healed (scar)" }), "acute"),
  },
  effects: (s) => {
    const t = territoryOf(s);
    const transmural = s.transmurality === "transmural";
    const healed = s.age === "healed";
    const core = transmural ? (healed ? -0.15 : 0) : 0.45;
    const e = [...reduce(t.core, core), ...reduce(t.border, transmural ? 0.45 : 0.75)];
    const lvCore = t.core.filter((g) => g <= 17).length;
    if (healed) {
      e.push(
        ...thicken(t.core.filter((g) => g <= 17), transmural ? -3.5 : -1),
        fx(LV("edB"), "scale", 1.1),
        fx(LV("v0"), "add", (transmural ? 9 : 3) * lvCore),
        fx("circulation.bloodVolume", "add", (transmural ? 30 : 10) * lvCore),
        fx("remodel.lvResize", "set", true),
      );
    } else {
      e.push(fx("circulation.activation.lvRelaxation", "max", 1.8), fx(LV("edB"), "scale", 1.15));
    }
    return e;
  },
  status: (s) => `${ARTERY_SHORT[s.artery as string]} ${s.site} · ${s.transmurality} · ${s.age}`,
  hallmarks: [
    { name: "acute anterior (proximal LAD)", settings: {}, spec: { lvEf: [0.28, 0.44], lvedp: [12, 28], aoSys: [80, 112] } },
    { name: "healed anterior (proximal LAD)", settings: { age: "healed" }, spec: { lvEf: [0.25, 0.4], lvEdv: [180, 260] } },
    { name: "acute inferior (proximal RCA)", settings: { artery: "rca" }, spec: { lvEf: [0.4, 0.55], rvEf: [0.28, 0.5] } },
    { name: "acute subendocardial circumflex", settings: { artery: "lcx", transmurality: "subendocardial" }, spec: { lvEf: [0.48, 0.6] } },
  ],
};

export const lvAneurysm: Variability = {
  id: "lv-aneurysm",
  group: GROUP,
  label: "LV aneurysm",
  summary: "A thin, scarred segment of wall that bulges outward and moves paradoxically in systole, stealing stroke volume; the rest of the LV dilates.",
  source: "simulated",
  fidelity: "full",
  controls: {
    site: choice("Site", opts({ apical: "Apical", anterior: "Anteroapical", inferobasal: "Inferobasal" }), "apical"),
    size: choice("Size", opts({ small: "Small", large: "Large" }), "large"),
  },
  effects: (s) => {
    const large = s.size === "large";
    const segs = {
      apical: large ? APICAL : [17, 13, 15],
      anterior: large ? [7, 13, 14, 17, 1, 8] : [13, 17, 7],
      inferobasal: large ? [4, 10, 3] : [4, 10],
    }[s.site as "apical"]!;
    return [
      ...reduce(segs, -0.4),
      ...thicken(segs, -4),
      ...bulge(segs, large ? 12 : 7),
      fx(LV("v0"), "add", large ? 60 : 30),
      fx("circulation.bloodVolume", "add", large ? 250 : 120),
      fx("remodel.lvResize", "set", true),
    ];
  },
  status: (s) => `${s.site} · ${s.size}`,
  hallmarks: [
    { name: "large apical", settings: {}, spec: { lvEf: [0.22, 0.4], lvEdv: [190, 280] } },
    { name: "small inferobasal", settings: { site: "inferobasal", size: "small" }, spec: { lvEf: [0.4, 0.55] } },
  ],
};

export const lvThrombus: Variability = {
  id: "lv-thrombus",
  group: GROUP,
  label: "LV thrombus",
  summary: "A laminated clot in the LV apex, drawn only — pair it with an akinetic apex (infarct, aneurysm, Takotsubo) where it forms.",
  source: "simulated",
  fidelity: "visual",
  controls: { size: num("Size", 5, 40, 1, "mm", 18) },
  effects: (s) => [fx("remodel.lvThrombus", "max", s.size as number)],
  status: (s) => `${s.size} mm`,
  hallmarks: [{ name: "drawn only", settings: {}, spec: { lvEf: [0.52, 0.63] } }],
};

export const takotsubo: Variability = {
  id: "takotsubo",
  group: GROUP,
  label: "Takotsubo syndrome",
  summary:
    "Stress cardiomyopathy: a band of the LV stops contracting outside any single coronary territory — typically the apex balloons while the base contracts hard, sometimes enough to obstruct the outflow tract.",
  source: "simulated",
  fidelity: "full",
  controls: {
    pattern: choice("Pattern", opts({ apical: "Apical ballooning (typical)", midventricular: "Mid-ventricular", basal: "Basal (inverted)" }), "apical"),
    lvot: choice("LVOT obstruction", opts({ no: "No", yes: "Yes" }), "no"),
  },
  effects: (s) => {
    const e: Effect[] = [fx("circulation.activation.lvRelaxation", "max", 1.5)];
    if (s.pattern === "apical") e.push(...reduce(APICAL, -0.2), ...reduce(MID, 0.25), ...boost(BASAL, 1.15), ...bulge(APICAL, 4));
    else if (s.pattern === "midventricular") e.push(...reduce(MID, -0.1), ...boost([...BASAL, ...APICAL], 1.1), ...bulge(MID, 3));
    else e.push(...reduce(BASAL, 0), ...reduce(MID, 0.4), ...boost(APICAL, 1.2));
    // The hypercontracting base can pull the mitral leaflet into the outflow (SAM), as in HCM.
    if (s.lvot === "yes") {
      e.push(fx("circulation.lvot.obstructive", "set", true), fx("circulation.lvot.samStartVolume", "set", 155), fx("circulation.lvot.samFullVolume", "set", 110), ...boost(BASAL, 1.3));
    }
    return e;
  },
  status: (s) => `${s.pattern}${s.lvot === "yes" ? " · LVOT obstruction" : ""}`,
  hallmarks: [
    { name: "apical ballooning", settings: {}, spec: { lvEf: [0.25, 0.45], lvedp: [10, 28] } },
    { name: "mid-ventricular", settings: { pattern: "midventricular" }, spec: { lvEf: [0.35, 0.52] } },
    { name: "apical, with LVOT obstruction", settings: { lvot: "yes" }, spec: { aorticPeakGradient: [25, 110], lvEf: [0.25, 0.5] } },
  ],
};

export const papillaryMuscle: Variability = {
  id: "papillary-muscle",
  group: GROUP,
  label: "Papillary muscle dysfunction / rupture",
  summary:
    "An ischaemic papillary muscle lets its leaflet scallops sag (dysfunction) or tears loose so they flail (rupture): acute mitral regurgitation into an unprepared, small LA, with the base of the wall it arises from hypokinetic.",
  source: "simulated",
  fidelity: "full",
  controls: {
    muscle: choice("Muscle", opts({ posteromedial: "Posteromedial (single supply, commoner)", anterolateral: "Anterolateral" }), "posteromedial"),
    severity: choice("Severity", opts({ dysfunction: "Dysfunction", partial: "Partial rupture", complete: "Complete rupture" }), "partial"),
  },
  effects: (s) => {
    const pm = s.muscle === "posteromedial";
    const [eroa, depth] = { dysfunction: [0.15, 0.4], partial: [0.45, 0.9], complete: [0.9, 1] }[s.severity as "partial"]!;
    return [
      fx("circulation.valves.mitral.areaClosed", "max", eroa),
      // Each papillary muscle holds the adjacent halves of both leaflets: A3/P3 (posteromedial) or A1/P1.
      fx("looks.mitral.prolapseLeaflet", "set", 1),
      fx("looks.mitral.prolapseSegment", "set", pm ? 2 : 0),
      fx("looks.mitral.prolapseDepth", "max", depth),
      fx("looks.mitral.jetTilt", "max", 0.5),
      fx("looks.mitral.jetToward", "set", 0),
      ...reduce(pm ? [4, 10, 5] : [6, 12, 5], 0.45),
    ];
  },
  status: (s) => `${s.muscle} · ${s.severity}`,
  hallmarks: [
    { name: "dysfunction", settings: { severity: "dysfunction" }, spec: { "mitral.regurgitantFraction": [0.15, 0.4] } },
    {
      name: "partial rupture",
      settings: {},
      // A hyperdynamic LV with a small, fast-filling LA; the model's LA is too compliant for the
      // full acute v-wave (see FINDINGS.md, acute MR), so laPeak is held to the same bound as there.
      spec: { "mitral.regurgitantFraction": [0.45, 0.72], laPeak: [16, 60], lvEf: [0.65, 0.9], effectiveCo: [2.6, 4.6] },
    },
    { name: "complete rupture", settings: { severity: "complete" }, spec: { "mitral.regurgitantFraction": [0.55, 0.85], effectiveCo: [1.8, 4] } },
  ],
};

export const postInfarctVsd: Variability = {
  id: "post-mi-vsd",
  group: GROUP,
  label: "Post-infarct septal rupture",
  summary:
    "A hole torn through infarcted septum a few days after an MI: blood shunts left to right, flooding the lungs (Qp:Qs > 1) while forward output falls.",
  source: "simulated",
  fidelity: "full",
  controls: {
    location: choice("Location", opts({ apical: "Apical (anterior MI)", basal: "Basal inferoseptal (inferior MI)" }), "apical"),
    severity: choice("Severity", opts({ small: "Small", moderate: "Moderate", large: "Large" }), "moderate"),
    size: {
      kind: "number",
      label: "Defect size",
      min: 0.05,
      max: 2,
      step: 0.05,
      unit: "cm²",
      default: 0.5,
      follows: { control: "severity", values: { small: 0.15, moderate: 0.5, large: 1.2 } },
    },
  },
  effects: (s) => {
    const t = s.location === "apical" ? territory("lad", "mid", "right") : territory("rca", "mid", "right");
    return [fx("circulation.shunts.vsd", "max", s.size as number), ...reduce(t.core, 0), ...reduce(t.border, 0.45)];
  },
  status: (s) => `${s.location} · ${Number(s.size).toFixed(2)} cm²`,
  hallmarks: [
    { name: "small", settings: { severity: "small" }, spec: { qpQs: [1.2, 1.9] } },
    { name: "moderate", settings: {}, spec: { qpQs: [1.8, 3.2], paSys: [28, 60] } },
    { name: "large", settings: { severity: "large" }, spec: { qpQs: [2.5, 5], effectiveCo: [1.8, 3.8] } },
  ],
};

export const MYOCARDIUM_VARIABILITIES: readonly Variability[] = [
  lvSystolicFunction,
  diastolicDysfunction,
  myocardialMechanics,
  wallMechanics,
  regionalWallMotion,
  ischaemia,
  myocardialInfarction,
  lvAneurysm,
  lvThrombus,
  takotsubo,
  papillaryMuscle,
  postInfarctVsd,
];
