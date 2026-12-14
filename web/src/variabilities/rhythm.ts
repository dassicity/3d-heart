/**
 * Rhythm and conduction variabilities. Each sets rhythm-engine parameters
 * (sim/rhythm.ts); what follows — irregular filling, lost atrial kick, cannon
 * waves, compensatory pauses, dyssynchronous contraction — emerges from the
 * circulation and the activation map, and is checked by the hallmarks.
 */
import { SOURCE_LABEL, type SourceSite } from "../sim/segments";
import type { Effect, Variability } from "./types";

const fx = (path: string, op: Effect["op"], value: number | boolean | string): Effect => ({ path, op, value });
const R = (key: string) => `circulation.rhythm.${key}`;
const site = (sites: SourceSite[]) => sites.map((s) => ({ value: s, label: SOURCE_LABEL[s] }));
const choice = (label: string, options: readonly { value: string; label: string }[], def: string) => ({ kind: "choice", label, options, default: def }) as const;
const num = (label: string, min: number, max: number, step: number, unit: string, def: number) =>
  ({ kind: "number", label, min, max, step, unit, default: def }) as const;

const GROUP = "Rhythm & conduction";

export const heartRateVariability: Variability = {
  id: "heart-rate-variability",
  group: GROUP,
  label: "Heart rate variability",
  summary: "Healthy beat-to-beat variation of the sinus rate: random variability plus respiratory sinus arrhythmia (faster on inspiration).",
  source: "simulated",
  fidelity: "full",
  controls: {
    sdnn: num("Beat-to-beat SD", 5, 150, 5, "ms", 50),
    rsa: num("Respiratory arrhythmia", 0, 25, 1, "% of RR", 8),
    breathing: num("Breathing rate", 6, 30, 1, "/min", 12),
  },
  effects: (s) => [fx(R("hrvSd"), "set", (s.sdnn as number) / 1000), fx(R("rsa"), "set", (s.rsa as number) / 100), fx(R("breathRate"), "set", s.breathing as number)],
  status: (s) => `SD ${s.sdnn} ms · RSA ${s.rsa} %`,
  hallmarks: [{ name: "defaults", settings: {}, spec: { heartRate: [66, 74], rrCv: [0.04, 0.12], lvEf: [0.52, 0.63] } }],
};

export const sinusNodeDysfunction: Variability = {
  id: "sinus-node-dysfunction",
  group: GROUP,
  label: "Sinus node dysfunction",
  summary: "The sinus node pauses (sinus arrest) or alternates runs of atrial tachycardia with pauses and bradycardia (tachy-brady syndrome).",
  source: "simulated",
  fidelity: "full",
  controls: {
    type: choice("Type", [{ value: "pauses", label: "Sinus pauses" }, { value: "tachy-brady", label: "Tachy-brady" }], "pauses"),
    frequency: num("Pauses per 100 beats", 1, 30, 1, "", 6),
    pause: num("Pause length", 1.5, 5, 0.1, "s", 2.8),
  },
  effects: (s) =>
    s.type === "tachy-brady"
      ? [fx(R("tachyBrady"), "set", true)]
      : [fx(R("sinusPauses"), "set", (s.frequency as number) / 100), fx(R("pauseLength"), "set", s.pause as number)],
  status: (s) => (s.type === "tachy-brady" ? "tachy-brady" : `${s.frequency}/100 beats · ${s.pause} s`),
  hallmarks: [
    { name: "pauses", settings: { type: "pauses" }, spec: { rrCv: [0.2, 1.2], heartRate: [55, 70] } },
    { name: "tachy-brady", settings: { type: "tachy-brady" }, spec: { rrCv: [0.3, 1.5] } },
  ],
};

export const prematureAtrial: Variability = {
  id: "premature-atrial-contractions",
  group: GROUP,
  label: "Premature atrial contractions",
  summary: "Early atrial beats that conduct normally but fill the ventricle less; the sinus node resets, so there is no compensatory pause.",
  source: "simulated",
  fidelity: "full",
  controls: {
    burden: num("Burden", 1, 50, 1, "% of beats", 15),
    coupling: num("Coupling", 50, 90, 1, "% of RR", 65),
  },
  effects: (s) => [fx(R("pacRate"), "set", (s.burden as number) / 100), fx(R("pacCoupling"), "set", (s.coupling as number) / 100)],
  status: (s) => `${s.burden} % · coupling ${s.coupling} %`,
  hallmarks: [{ name: "defaults", settings: {}, spec: { heartRate: [72, 86], rrCv: [0.08, 0.35], svCv: [0.04, 0.5] } }],
};

const PVC_SITES: SourceSite[] = ["rvot", "lvot", "rv-apex", "lv-lateral", "lv-apex"];

export const prematureVentricular: Variability = {
  id: "premature-ventricular-contractions",
  group: GROUP,
  label: "Premature ventricular contractions",
  summary: "Early beats from a ventricular focus: wide, dyssynchronous and underfilled, so they eject little; a compensatory pause and a stronger next beat follow.",
  source: "simulated",
  fidelity: "full",
  controls: {
    pattern: choice(
      "Pattern",
      [
        { value: "bigeminy", label: "Bigeminy (every other beat)" },
        { value: "trigeminy", label: "Trigeminy (every third)" },
        { value: "random", label: "Isolated, random" },
        { value: "couplets", label: "Couplets" },
      ],
      "bigeminy",
    ),
    burden: num("Burden (random, couplets)", 1, 40, 1, "% of beats", 15),
    origin: choice("Origin", site(PVC_SITES), "rvot"),
    coupling: num("Coupling", 40, 80, 1, "% of RR", 60),
  },
  effects: (s) => [
    fx(R("pvcRate"), "set", s.pattern === "bigeminy" || s.pattern === "trigeminy" ? 1 : (s.burden as number) / 100),
    fx(R("pvcPattern"), "set", s.pattern as string),
    fx(R("pvcOrigin"), "set", s.origin as string),
    fx(R("pvcCoupling"), "set", (s.coupling as number) / 100),
  ],
  status: (s) => `${s.pattern} · ${SOURCE_LABEL[s.origin as SourceSite]}`,
  hallmarks: [
    // Half the beats are PVCs: wide, ejecting ~30 % less than the potentiated sinus beat after
    // each compensatory pause (sinus-to-sinus spacing = exactly two sinus cycles).
    { name: "bigeminy", settings: { pattern: "bigeminy" }, spec: { qrsDuration: [115, 160], svCv: [0.12, 1.5], rrCv: [0.2, 0.4] } },
    { name: "isolated", settings: { pattern: "random" }, spec: { rrCv: [0.08, 0.5], svCv: [0.1, 1.5] } },
  ],
};

export const atrialFibrillation: Variability = {
  id: "atrial-fibrillation",
  group: GROUP,
  label: "Atrial fibrillation",
  summary: "The atria quiver instead of contracting: no atrial kick (no A wave) and an irregularly irregular ventricular response, so every beat fills — and ejects — differently.",
  source: "simulated",
  fidelity: "full",
  controls: {
    rate: num("Ventricular rate", 50, 180, 1, "bpm", 100),
    irregularity: num("RR irregularity (CV)", 8, 35, 1, "%", 22),
  },
  effects: (s) => [fx(R("atrial"), "set", "af"), fx(R("afRate"), "set", s.rate as number), fx(R("afIrregularity"), "set", (s.irregularity as number) / 100)],
  status: (s) => `${s.rate} bpm · CV ${s.irregularity} %`,
  hallmarks: [{ name: "defaults", settings: {}, spec: { heartRate: [90, 112], rrCv: [0.15, 0.35], svCv: [0.08, 0.6], mitralA: [0, 0.01] } }],
};

export const atrialFlutter: Variability = {
  id: "atrial-flutter",
  group: GROUP,
  label: "Atrial flutter",
  summary: "A re-entrant circuit drives the atria at ~300/min with weak contractions; the AV node passes every 2nd, 3rd or 4th wave, or a varying number.",
  source: "simulated",
  fidelity: "full",
  controls: {
    rate: num("Atrial rate", 240, 350, 5, "bpm", 300),
    ratio: choice(
      "Conduction",
      [
        { value: "2", label: "2:1" },
        { value: "3", label: "3:1" },
        { value: "4", label: "4:1" },
        { value: "0", label: "Variable" },
      ],
      "2",
    ),
  },
  effects: (s) => [fx(R("atrial"), "set", "flutter"), fx(R("flutterRate"), "set", s.rate as number), fx(R("flutterRatio"), "set", Number(s.ratio))],
  status: (s) => `${s.rate}/min · ${s.ratio === "0" ? "variable" : `${s.ratio}:1`}`,
  hallmarks: [
    { name: "2:1", settings: { ratio: "2" }, spec: { heartRate: [145, 155] } },
    { name: "4:1", settings: { ratio: "4" }, spec: { heartRate: [72, 78] } },
  ],
};

export const svt: Variability = {
  id: "supraventricular-tachycardia",
  group: GROUP,
  label: "Supraventricular tachycardia",
  summary: "AV-nodal re-entry: a fast, regular, narrow-complex rhythm with atria and ventricles firing together, so the atria contract against closed valves (cannon waves).",
  source: "simulated",
  fidelity: "full",
  controls: { rate: num("Rate", 140, 250, 5, "bpm", 180) },
  effects: (s) => [fx(R("ventricular"), "set", "svt"), fx(R("svtRate"), "set", s.rate as number)],
  status: (s) => `${s.rate} bpm`,
  hallmarks: [{ name: "180 bpm", settings: {}, spec: { heartRate: [175, 185], qrsDuration: [70, 100], raPeak: [6, 40] } }],
};

export const junctionalRhythm: Variability = {
  id: "junctional-rhythm",
  group: GROUP,
  label: "Junctional rhythm",
  summary: "The AV junction paces the heart; the atria are activated backwards, during ventricular systole, so the atrial kick is lost.",
  source: "simulated",
  fidelity: "full",
  controls: { rate: num("Rate", 35, 70, 1, "bpm", 50) },
  effects: (s) => [fx(R("ventricular"), "set", "junctional"), fx(R("junctionalRate"), "set", s.rate as number)],
  status: (s) => `${s.rate} bpm`,
  hallmarks: [{ name: "50 bpm", settings: {}, spec: { heartRate: [48, 52], qrsDuration: [70, 100], mitralA: [0, 0.2] } }],
};

const VT_SITES: SourceSite[] = ["lv-lateral", "rvot", "lv-apex", "lvot", "rv-apex"];

export const ventricularTachycardia: Variability = {
  id: "ventricular-tachycardia",
  group: GROUP,
  label: "Ventricular tachycardia",
  summary: "A fast ventricular focus: wide, dyssynchronous beats with little filling time; the atria beat on independently (AV dissociation). Output falls sharply.",
  source: "simulated",
  fidelity: "full",
  controls: {
    rate: num("Rate", 120, 250, 5, "bpm", 170),
    origin: choice("Origin", site(VT_SITES), "lv-lateral"),
  },
  effects: (s) => [fx(R("ventricular"), "set", "vt"), fx(R("vtRate"), "set", s.rate as number), fx(R("vtOrigin"), "set", s.origin as string)],
  status: (s) => `${s.rate} bpm · ${SOURCE_LABEL[s.origin as SourceSite]}`,
  hallmarks: [{ name: "170 bpm", settings: {}, spec: { heartRate: [165, 175], qrsDuration: [140, 220], effectiveCo: [1, 4.8], aoSys: [50, 110] } }],
};

export const ventricularFibrillation: Variability = {
  id: "ventricular-fibrillation",
  group: GROUP,
  label: "Ventricular fibrillation",
  summary: "Chaotic ventricular activity with no organised contraction: no output, and arterial pressure falls toward the mean filling pressure. Cardiac arrest.",
  source: "simulated",
  fidelity: "approximate",
  controls: {},
  effects: () => [fx(R("ventricular"), "set", "vf")],
  status: () => "cardiac arrest",
  // No effective output (under a tenth of normal); arterial pressure sinks to the mean filling pressure.
  hallmarks: [{ name: "after 30 s", settings: {}, spec: { effectiveCo: [0, 0.5], aoMean: [0, 20] } }],
};

export const avBlock: Variability = {
  id: "av-block",
  group: GROUP,
  label: "AV block",
  summary: "Delay or failure of AV-node conduction: a long PR (first degree), progressive PR lengthening then a dropped beat (Mobitz I), sudden dropped beats (Mobitz II), or complete dissociation with a slow escape rhythm.",
  source: "simulated",
  fidelity: "full",
  controls: {
    degree: choice(
      "Degree",
      [
        { value: "first-degree", label: "First degree" },
        { value: "mobitz-1", label: "Second degree · Mobitz I (Wenckebach)" },
        { value: "mobitz-2", label: "Second degree · Mobitz II" },
        { value: "complete", label: "Third degree (complete)" },
      ],
      "first-degree",
    ),
    pr: num("PR (first degree)", 200, 450, 10, "ms", 300),
    ratio: num("Conduction ratio N (N:N−1)", 2, 6, 1, "", 4),
    escape: choice("Escape (complete)", [{ value: "junctional", label: "Junctional (narrow)" }, { value: "ventricular", label: "Ventricular (wide)" }], "junctional"),
    escapeRate: num("Escape rate", 25, 60, 1, "bpm", 40),
  },
  effects: (s) => [
    fx(R("av"), "set", s.degree as string),
    fx(R("prFirstDegree"), "set", (s.pr as number) / 1000),
    fx(R("mobitzRatio"), "set", s.ratio as number),
    fx(R("escapeVentricular"), "set", s.escape === "ventricular"),
    fx(R("escapeRate"), "set", s.escapeRate as number),
  ],
  status: (s) =>
    s.degree === "first-degree" ? `first degree · PR ${s.pr} ms` : s.degree === "complete" ? `complete · ${s.escape} escape ${s.escapeRate} bpm` : `${s.degree} · ${s.ratio}:${Number(s.ratio) - 1}`,
  hallmarks: [
    { name: "first degree", settings: { degree: "first-degree" }, spec: { prInterval: [290, 310], heartRate: [69, 71] } },
    // 4:3 Wenckebach at a sinus rate of 70: three of every four atrial beats conduct → ~52 bpm.
    { name: "Mobitz I 4:3", settings: { degree: "mobitz-1" }, spec: { heartRate: [49, 56] } },
    { name: "Mobitz II 2:1", settings: { degree: "mobitz-2", ratio: 2 }, spec: { heartRate: [33, 37] } },
    { name: "complete · junctional escape", settings: { degree: "complete" }, spec: { heartRate: [38, 42], qrsDuration: [70, 100], lvSv: [85, 140] } },
  ],
};

export const bundleBranchBlock: Variability = {
  id: "bundle-branch-block",
  group: GROUP,
  label: "Bundle branch block",
  summary: "A blocked bundle branch or fascicle: its territory is activated late and slowly, muscle to muscle. LBBB makes the LV dyssynchronous (early septum, late lateral wall) and costs ejection fraction.",
  source: "simulated",
  fidelity: "full",
  controls: {
    type: choice(
      "Block",
      [
        { value: "lbbb", label: "Left bundle (LBBB)" },
        { value: "rbbb", label: "Right bundle (RBBB)" },
        { value: "lafb", label: "Left anterior fascicle" },
        { value: "lpfb", label: "Left posterior fascicle" },
      ],
      "lbbb",
    ),
  },
  effects: (s) => [fx(R("conduction"), "set", s.type as string)],
  status: (s) => (s.type as string).toUpperCase(),
  hallmarks: [
    { name: "LBBB", settings: { type: "lbbb" }, spec: { qrsDuration: [140, 180], lvEf: [0.4, 0.555], preEjectionPeriod: [120, 200] } },
    { name: "RBBB", settings: { type: "rbbb" }, spec: { qrsDuration: [120, 140] } },
  ],
};

const AP_SITES: SourceSite[] = ["ap-left-lateral", "ap-posteroseptal", "ap-right-free-wall"];

export const preExcitation: Variability = {
  id: "pre-excitation",
  group: GROUP,
  label: "Pre-excitation (WPW)",
  summary: "An accessory pathway bypasses the AV node: a short PR, and the pathway's region of ventricle activates early (the delta wave) before normal conduction catches up.",
  source: "simulated",
  fidelity: "approximate",
  controls: { pathway: choice("Pathway", site(AP_SITES), "ap-left-lateral") },
  effects: (s) => [fx(R("wpw"), "set", true), fx(R("wpwSite"), "set", s.pathway as string)],
  status: (s) => SOURCE_LABEL[s.pathway as SourceSite],
  hallmarks: [{ name: "left lateral", settings: {}, spec: { prInterval: [95, 105], qrsDuration: [100, 150] } }],
};

export const pacing: Variability = {
  id: "pacing",
  group: GROUP,
  label: "Pacing",
  summary: "A pacemaker drives the ventricles. RV apical pacing activates the LV late and dyssynchronously (like LBBB); biventricular pacing (CRT) adds an LV lateral lead to resynchronise.",
  source: "simulated",
  fidelity: "full",
  controls: {
    mode: choice("Mode", [{ value: "paced-rv", label: "RV apical pacing" }, { value: "crt", label: "Biventricular (CRT)" }], "paced-rv"),
    timing: choice("Timing", [{ value: "tracking", label: "Tracks the sinus rate (DDD)" }, { value: "fixed", label: "Fixed rate (VVI)" }], "tracking"),
    rate: num("Rate (fixed)", 40, 130, 1, "bpm", 70),
    avDelay: num("AV delay", 60, 300, 10, "ms", 150),
    vvDelay: num("VV delay (+ LV first)", -60, 60, 5, "ms", 0),
  },
  effects: (s) => [
    fx(R("ventricular"), "set", s.mode as string),
    fx(R("pacingTracking"), "set", s.timing === "tracking"),
    fx(R("pacingRate"), "set", s.rate as number),
    fx(R("avDelay"), "set", (s.avDelay as number) / 1000),
    fx(R("vvDelay"), "set", (s.vvDelay as number) / 1000),
  ],
  status: (s) => `${s.mode === "crt" ? "CRT" : "RV"} · ${s.timing === "tracking" ? `DDD, AV ${s.avDelay} ms` : `VVI ${s.rate} bpm`}`,
  hallmarks: [
    { name: "RV pacing", settings: { mode: "paced-rv" }, spec: { qrsDuration: [150, 200], lvEf: [0.38, 0.55] } },
    { name: "CRT", settings: { mode: "crt" }, spec: { qrsDuration: [110, 160] } },
  ],
};

export const longQt: Variability = {
  id: "long-qt",
  group: GROUP,
  label: "Long QT",
  summary: "Prolonged ventricular repolarisation: the contraction lasts longer and relaxation is delayed, eating into diastole.",
  source: "simulated",
  fidelity: "approximate",
  controls: { qtc: num("QTc", 440, 650, 10, "ms", 540) },
  effects: (s) => [fx(R("qtc"), "set", (s.qtc as number) / 1000)],
  status: (s) => `QTc ${s.qtc} ms`,
  hallmarks: [{ name: "QTc 540 ms", settings: {}, spec: { ejectionTime: [0.305, 0.4] } }],
};

export const conductionSlowing: Variability = {
  id: "conduction-slowing",
  group: GROUP,
  label: "Conduction slowing",
  summary: "Slower myocardial conduction (fibrosis, drugs, hyperkalaemia): every activation wave takes longer to cross the ventricles, widening the QRS.",
  source: "simulated",
  fidelity: "approximate",
  controls: { velocity: num("Conduction velocity", 30, 100, 5, "% of normal", 60) },
  effects: (s) => [fx(R("cvScale"), "set", (s.velocity as number) / 100)],
  status: (s) => `${s.velocity} % velocity`,
  hallmarks: [{ name: "60 %", settings: {}, spec: { qrsDuration: [120, 160] } }],
};

export const electromechanicalDelay: Variability = {
  id: "electromechanical-delay",
  group: GROUP,
  label: "Electromechanical delay",
  summary: "A longer lag between ventricular activation and contraction (impaired excitation–contraction coupling): contraction starts later after the QRS, and later relative to the atrial kick.",
  source: "simulated",
  fidelity: "approximate",
  controls: { delay: num("Ventricular delay", 20, 160, 5, "ms", 100) },
  effects: (s) => [fx(R("emd"), "set", (s.delay as number) / 1000)],
  status: (s) => `${s.delay} ms`,
  // Normal delay is 40 ms (PEP ≈ 105 ms); the pre-ejection period grows by the difference.
  hallmarks: [{ name: "100 ms", settings: {}, spec: { preEjectionPeriod: [145, 190] } }],
};

export const RHYTHM_VARIABILITIES: Variability[] = [
  heartRateVariability,
  sinusNodeDysfunction,
  prematureAtrial,
  prematureVentricular,
  atrialFibrillation,
  atrialFlutter,
  svt,
  junctionalRhythm,
  ventricularTachycardia,
  ventricularFibrillation,
  avBlock,
  bundleBranchBlock,
  preExcitation,
  pacing,
  longQt,
  conductionSlowing,
  electromechanicalDelay,
];

