/**
 * Right ventricle, pulmonary circulation and the atria.
 *
 * The RV is a thin-walled volume pump: it tolerates volume and fails under
 * pressure. Chronic pressure load (pulmonary hypertension) hypertrophies it,
 * acute load (pulmonary embolism) dilates it within the pericardium. Either
 * way the septum is pushed toward the LV (D-shape) and LV filling suffers —
 * interdependence from the septal coupling and the pericardium, not scripted.
 */
import { reduce, boost } from "./myocardium";
import { volume } from "./wholeBody";
import type { Effect, Settings, Variability } from "./types";

const fx = (path: string, op: Effect["op"], value: number | boolean | string): Effect => ({ path, op, value });
const choice = (label: string, options: readonly { value: string; label: string }[], def: string) => ({ kind: "choice", label, options, default: def }) as const;
const num = (label: string, min: number, max: number, step: number, unit: string, def: number) =>
  ({ kind: "number", label, min, max, step, unit, default: def }) as const;
const opts = (pairs: Record<string, string>) => Object.entries(pairs).map(([value, label]) => ({ value, label }));
const SEVERITY = opts({ mild: "Mild", moderate: "Moderate", severe: "Severe" });
type Sev = "mild" | "moderate" | "severe";
const bySev = <T>(s: string | number, t: Record<Sev, T>): T => t[s as Sev];

const C = (path: string) => `circulation.${path}`;
const RV = (key: string) => C(`chambers.rv.${key}`);
/** mmHg·s/mL per Wood unit. */
const WOOD = 0.06;
/** The healthy pulmonary venous resistance, mmHg·s/mL: part of the measured PVR. */
const PULMONARY_VENOUS = 0.01;
/** A snug pericardium: the healthy heart fills it, so acute dilation of one ventricle squeezes the other. */
const SNUG_PERICARDIUM = [fx(C("pericardium.volume"), "min", 480), fx(C("pericardium.stiffness"), "min", 45)];

const RIGHT = "Right heart & pulmonary";
const ATRIA = "Atria";

// ---------------------------------------------------------------- right ventricle

export const rvFunction: Variability = {
  id: "rv-function",
  group: RIGHT,
  label: "RV systolic function",
  summary: "RV contractility, from hyperdynamic to severely reduced; the chronic course dilates the RV and opens a functional tricuspid leak.",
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
      follows: { control: "severity", values: { hyperdynamic: 140, mild: 70, moderate: 50, severe: 30 } },
    },
    course: choice("Course", opts({ chronic: "Chronic (remodelled)", acute: "Acute" }), "chronic"),
  },
  effects: (s) => {
    const c = (s.contractility as number) / 100;
    const e = [fx(RV("ees"), "scale", c)];
    if (s.course === "chronic" && c < 1) {
      const d = 1 - c;
      e.push(fx(RV("v0"), "add", 90 * d), fx(C("valves.tricuspid.areaClosed"), "max", 0.25 * d), ...volume(500 * d), fx("remodel.rvResize", "set", true));
    }
    return e;
  },
  status: (s) => `${s.contractility} % · ${s.course}`,
  hallmarks: [
    { name: "mildly reduced · chronic", settings: { severity: "mild" }, spec: { rvEf: [0.36, 0.5] } },
    { name: "moderately reduced · chronic", settings: {}, spec: { rvEf: [0.26, 0.4], rvEdv: [170, 240] } },
    { name: "severely reduced · chronic", settings: { severity: "severe" }, spec: { rvEf: [0.14, 0.32], raMean: [4, 14] } },
  ],
};

export const rvGeometry: Variability = {
  id: "rv-geometry",
  group: RIGHT,
  label: "RV size & wall",
  summary: "RV free-wall thickness and cavity size, set directly (hypertrophy thickens and stiffens it; dilation enlarges it).",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    wall: num("Wall thickness", -1, 10, 0.5, "mm extra", 3),
    size: num("Cavity size", -30, 120, 5, "% of normal", 0),
  },
  effects: (s) => {
    const w = s.wall as number, k = (s.size as number) / 100;
    const e = [fx("remodel.rvWall", "add", w)];
    if (w > 0) e.push(fx(RV("edA"), "scale", 1 + 0.12 * w), fx(RV("ees"), "scale", 1 + 0.06 * w));
    if (k !== 0) e.push(fx(RV("v0"), "add", 140 * k), fx("remodel.rvResize", "set", true));
    return e;
  },
  status: (s) => `wall +${s.wall} mm · size ${Number(s.size) > 0 ? "+" : ""}${s.size} %`,
  hallmarks: [{ name: "hypertrophied (defaults)", settings: {}, spec: { rvEf: [0.48, 0.66], raMean: [1.5, 6] } }],
};

export const rvStiffness: Variability = {
  id: "rv-stiffness",
  group: RIGHT,
  label: "RV diastolic stiffness",
  summary: "A stiff RV fills at higher pressure: the RA and venous pressures rise (restrictive RV physiology).",
  source: "simulated",
  fidelity: "full",
  controls: { stiffness: num("Stiffness", 1, 4, 0.1, "×", 2) },
  effects: (s) => [fx(RV("edB"), "scale", s.stiffness as number), ...volume(250 * ((s.stiffness as number) - 1))],
  status: (s) => `×${s.stiffness}`,
  hallmarks: [{ name: "×2", settings: {}, spec: { raMean: [3.5, 12], rvedp: [8, 22] } }],
};

// ---------------------------------------------------------------- pulmonary circulation

export const pulmonaryResistance: Variability = {
  id: "pulmonary-vascular-resistance",
  group: RIGHT,
  label: "Pulmonary vascular resistance",
  summary: "Resistance of the pulmonary vascular bed in Wood units (normal < 2, pulmonary hypertension > 3): RV afterload.",
  source: "simulated",
  fidelity: "full",
  controls: { wood: num("PVR", 0.5, 20, 0.5, "WU", 5) },
  effects: (s) => [fx(C("resistances.pulmonary"), "set", Math.max(0.005, (s.wood as number) * WOOD - PULMONARY_VENOUS))],
  status: (s) => `${s.wood} WU`,
  hallmarks: [{ name: "5 WU", settings: {}, spec: { pvr: [4, 6.2], paMean: [22, 38] } }],
};

export const paCompliance: Variability = {
  id: "pa-compliance",
  group: RIGHT,
  label: "Pulmonary artery stiffness",
  summary: "A stiff pulmonary artery tree (early pulmonary vascular disease, age) widens the PA pulse pressure and adds pulsatile RV load.",
  source: "simulated",
  fidelity: "full",
  controls: { compliance: num("Compliance", 20, 150, 5, "% of normal", 40) },
  effects: (s) => [fx(C("vessels.pulArt.compliance"), "scale", (s.compliance as number) / 100)],
  status: (s) => `${s.compliance} %`,
  hallmarks: [{ name: "40 %", settings: {}, spec: { paSys: [24, 38], paDia: [4, 12] } }],
};

export const pulmonaryArterialHypertension: Variability = {
  id: "pah",
  group: RIGHT,
  label: "Pulmonary arterial hypertension",
  summary:
    "Pre-capillary pulmonary hypertension: a narrowed, stiff pulmonary bed. The RV hypertrophies and then dilates, the septum flattens (D-shape), the tricuspid valve leaks, the RA enlarges, and the underfilled LV ejects less.",
  source: "simulated",
  fidelity: "full",
  controls: { severity: choice("Severity", SEVERITY, "moderate") },
  effects: (s) => [
    fx(C("resistances.pulmonary"), "scale", bySev(s.severity, { mild: 3.5, moderate: 6.5, severe: 11 })),
    fx(C("vessels.pulArt.compliance"), "scale", bySev(s.severity, { mild: 0.6, moderate: 0.45, severe: 0.3 })),
    fx("remodel.rvWall", "add", bySev(s.severity, { mild: 2, moderate: 4, severe: 6 })),
    fx(RV("ees"), "scale", bySev(s.severity, { mild: 1.5, moderate: 2.1, severe: 2.6 })),
    fx(RV("v0"), "add", bySev(s.severity, { mild: 10, moderate: 35, severe: 75 })),
    fx(C("valves.tricuspid.areaClosed"), "max", bySev(s.severity, { mild: 0.08, moderate: 0.2, severe: 0.35 })),
    fx(C("chambers.ra.v0"), "add", bySev(s.severity, { mild: 5, moderate: 15, severe: 30 })),
    ...volume(bySev(s.severity, { mild: 0, moderate: 300, severe: 600 })),
    fx("remodel.rvResize", "set", true),
  ],
  status: (s) => String(s.severity),
  hallmarks: [
    { name: "mild", settings: { severity: "mild" }, spec: { paMean: [22, 35], pvr: [3, 7] } },
    { name: "moderate", settings: {}, spec: { paMean: [34, 52], rvsp: [50, 80], septalShiftSys: [-15, -2] } },
    { name: "severe", settings: { severity: "severe" }, spec: { paMean: [45, 75], septalShiftSys: [-20, -3], raMean: [6, 18], co: [2.8, 5] } },
  ],
};

export const pulmonaryEmbolism: Variability = {
  id: "pulmonary-embolism",
  group: RIGHT,
  label: "Acute pulmonary embolism",
  summary:
    "Clot suddenly blocks the pulmonary arteries: an unprepared RV dilates against the load (it cannot generate more than ~50 mmHg), its free wall stops moving while the apex keeps contracting (McConnell's sign), the septum shifts left, LV filling and output fall, and ventilation–perfusion mismatch lowers oxygen saturation.",
  source: "simulated",
  fidelity: "full",
  controls: { burden: choice("Clot burden", opts({ submassive: "Submassive", massive: "Massive" }), "submassive") },
  effects: (s) => {
    const massive = s.burden === "massive";
    return [
      fx(C("resistances.pulmonary"), "scale", massive ? 6 : 3.5),
      fx(C("vessels.pulArt.compliance"), "scale", massive ? 0.4 : 0.6),
      ...reduce([19, 18], massive ? 0.15 : 0.35),
      ...boost([20], 1.1),
      fx(C("oxygen.pulmonaryShunt"), "max", massive ? 0.14 : 0.08),
      ...SNUG_PERICARDIUM,
      fx(C("autonomic.baroreflex"), "max", 1),
      fx("remodel.rvResize", "set", true),
    ];
  },
  status: (s) => String(s.burden),
  hallmarks: [
    { name: "submassive", settings: {}, spec: { rvsp: [32, 55], saO2: [89, 96], septalShiftSys: [-12, -0.5], heartRate: [72, 110] } },
    { name: "massive", settings: { burden: "massive" }, spec: { aoSys: [55, 100], heartRate: [95, 160], saO2: [82, 94], rvEf: [0.15, 0.35] } },
  ],
};

export const corPulmonale: Variability = {
  id: "cor-pulmonale",
  group: RIGHT,
  label: "Cor pulmonale",
  summary:
    "Chronic lung disease: hypoxic pulmonary vasoconstriction and lost lung vasculature raise PVR; the RV hypertrophies and dilates, salt and water are retained, and arterial blood is desaturated (with compensatory polycythaemia).",
  source: "simulated",
  fidelity: "approximate",
  controls: { severity: choice("Severity", opts({ moderate: "Moderate", severe: "Severe" }), "moderate") },
  effects: (s) => {
    const k = s.severity === "severe" ? 1 : 0.6;
    return [
      fx(C("resistances.pulmonary"), "scale", 1 + 3 * k),
      fx(C("oxygen.alveolarSaturation"), "min", 0.94 - 0.08 * k),
      fx(C("oxygen.hb"), "max", 15 + 3 * k),
      fx("remodel.rvWall", "add", 4 * k),
      fx(RV("ees"), "scale", 1 + 0.8 * k),
      fx(RV("v0"), "add", 60 * k),
      fx(C("valves.tricuspid.areaClosed"), "max", 0.2 * k),
      fx(C("chambers.ra.v0"), "add", 20 * k),
      fx(RV("edA"), "scale", 1 + 0.6 * k),
      ...volume(1200 * k),
      fx("remodel.rvResize", "set", true),
    ];
  },
  status: (s) => String(s.severity),
  hallmarks: [{ name: "moderate", settings: {}, spec: { saO2: [86, 93], paMean: [25, 42], raMean: [4, 14] } }],
};

export const rvInfarction: Variability = {
  id: "rv-infarction",
  group: RIGHT,
  label: "RV infarction",
  summary:
    "Proximal right coronary occlusion kills RV free wall: the RV cannot push blood through the lungs, the LV is underfilled, and pressure falls while the RA pressure rises — often with the inferior LV infarct that shares the artery.",
  source: "simulated",
  fidelity: "full",
  controls: { extent: choice("Extent", opts({ rv: "RV free wall", inferior: "With inferior LV infarction" }), "inferior") },
  effects: (s) => {
    // The ischaemic RV is stiff as well as weak.
    const e = [...reduce([18, 19, 20], 0.05), fx(RV("ees"), "scale", 0.75), fx(RV("edB"), "scale", 1.8), ...SNUG_PERICARDIUM, fx(C("autonomic.baroreflex"), "max", 1)];
    if (s.extent === "inferior") e.push(...reduce([3, 4, 9, 10, 15], 0.05), ...reduce([5, 11], 0.5));
    return e;
  },
  status: (s) => (s.extent === "inferior" ? "RV + inferior LV" : "RV free wall"),
  hallmarks: [
    { name: "with inferior LV infarction", settings: {}, spec: { raMean: [4, 14], aoSys: [70, 108], rvEf: [0.15, 0.38], co: [2.8, 4.8] } },
  ],
};

// ---------------------------------------------------------------- atria

const LA = (key: string) => C(`chambers.la.${key}`);
const RA = (key: string) => C(`chambers.ra.${key}`);
const which = (s: Settings) => (s.atrium === "both" ? ["la", "ra"] : [s.atrium as string]);
const atrium = choice("Atrium", opts({ la: "Left", ra: "Right", both: "Both" }), "la");

export const atrialSize: Variability = {
  id: "atrial-size",
  group: ATRIA,
  label: "Atrial size",
  summary: "Enlarged (or small) atria, set directly: a larger unstressed volume, drawn at its simulated size. A chronically enlarged atrium comes with the retained fluid that fills it, so the rest of the circulation keeps its volume.",
  source: "simulated",
  fidelity: "full",
  controls: { atrium, change: num("Size change", -15, 120, 5, "mL", 40) },
  effects: (s) => [
    ...which(s).map((a) => fx(C(`chambers.${a}.v0`), "add", s.change as number)),
    fx(C("bloodVolume"), "add", (s.change as number) * which(s).length),
  ],
  status: (s) => `${s.atrium === "both" ? "both" : s.atrium.toString().toUpperCase()} ${Number(s.change) > 0 ? "+" : ""}${s.change} mL`,
  hallmarks: [{ name: "LA +40 mL", settings: {}, spec: { laMax: [75, 115], laMean: [4, 10] } }],
};

export const atrialContractility: Variability = {
  id: "atrial-contractility",
  group: ATRIA,
  label: "Atrial booster function",
  summary: "How hard the atria contract at end-diastole (the atrial kick, the A wave).",
  source: "simulated",
  fidelity: "full",
  controls: { atrium: { ...atrium, default: "both" }, contractility: num("Contractility", 0, 250, 5, "% of normal", 40) },
  effects: (s) => which(s).map((a) => fx(C(`chambers.${a}.ees`), "scale", (s.contractility as number) / 100)),
  status: (s) => `${s.contractility} %`,
  hallmarks: [{ name: "40 %", settings: {}, spec: { mitralA: [0.2, 0.45], eOverA: [2.2, 5] } }],
};

export const atrialCompliance: Variability = {
  id: "atrial-compliance",
  group: ATRIA,
  label: "Atrial compliance",
  summary: "A stiff (non-compliant) atrium: normal volumes at higher pressure, and a tall v-wave as it fills in systole.",
  source: "simulated",
  fidelity: "full",
  controls: { atrium, stiffness: num("Stiffness", 0.5, 3, 0.1, "×", 1.8) },
  effects: (s) => which(s).flatMap((a) => [fx(C(`chambers.${a}.edB`), "scale", s.stiffness as number), fx(C(`chambers.${a}.edA`), "scale", s.stiffness as number)]),
  status: (s) => `×${s.stiffness}`,
  hallmarks: [{ name: "stiff LA ×1.8", settings: {}, spec: { laPeak: [10, 30], laMean: [7, 14] } }],
};

export const atrialFibrosis: Variability = {
  id: "atrial-fibrosis",
  group: ATRIA,
  label: "Atrial fibrosis",
  summary: "Atrial myopathy: fibrosed atria are stiffer and contract weakly — the substrate for atrial fibrillation.",
  source: "simulated",
  fidelity: "approximate",
  controls: { extent: num("Extent", 0.1, 1, 0.05, "", 0.6) },
  effects: (s) => {
    const x = s.extent as number;
    return [LA, RA].flatMap((c) => [fx(c("edB"), "scale", 1 + 0.8 * x), fx(c("ees"), "scale", 1 - 0.6 * x)]);
  },
  status: (s) => `extent ${s.extent}`,
  hallmarks: [{ name: "0.6", settings: {}, spec: { mitralA: [0.2, 0.45], laPeak: [8, 20] } }],
};

export const cardioversionStunning: Variability = {
  id: "cardioversion-stunning",
  group: ATRIA,
  label: "Post-cardioversion atrial stunning",
  summary: "After cardioversion from AF the atria are back in sinus rhythm electrically but barely contract for days to weeks: no useful atrial kick.",
  source: "simulated",
  fidelity: "full",
  controls: {},
  effects: () => [fx(LA("ees"), "scale", 0.1), fx(RA("ees"), "scale", 0.1)],
  status: () => "stunned",
  hallmarks: [{ name: "stunned", settings: {}, spec: { mitralA: [0, 0.25], heartRate: [69, 71] } }],
};

export const appendageThrombus: Variability = {
  id: "la-appendage-thrombus",
  group: ATRIA,
  label: "LA appendage thrombus",
  summary: "Clot in the left atrial appendage, where stasis is worst (AF, mitral stenosis). Drawn only.",
  source: "simulated",
  fidelity: "visual",
  controls: { size: num("Size", 5, 30, 1, "mm", 14) },
  effects: (s) => [fx("structures.appendageThrombus", "max", s.size as number)],
  status: (s) => `${s.size} mm`,
  hallmarks: [{ name: "drawn only", settings: {}, spec: { lvEf: [0.52, 0.63] } }],
};

export const myxoma: Variability = {
  id: "la-myxoma",
  group: ATRIA,
  label: "LA myxoma",
  summary:
    "A gelatinous tumour on a stalk from the interatrial septum: in diastole it prolapses into the mitral orifice and obstructs filling like mitral stenosis; it swings back into the LA in systole.",
  source: "simulated",
  fidelity: "approximate",
  controls: { size: num("Size", 15, 70, 1, "mm", 45) },
  effects: (s) => {
    const d = s.size as number;
    // The orifice left around a mass wedged in a ~3 cm mitral annulus.
    const area = Math.max(0.8, 5 * (1 - 0.95 * (d / 50) ** 2));
    return [fx(C("valves.mitral.areaOpen"), "min", area), fx("structures.myxoma", "max", d)];
  },
  status: (s) => `${s.size} mm`,
  hallmarks: [{ name: "45 mm", settings: {}, spec: { "mitral.meanGradient": [4, 15], laMean: [9, 22] } }],
};

export const septalAneurysm: Variability = {
  id: "interatrial-septal-aneurysm",
  group: ATRIA,
  label: "Interatrial septal aneurysm",
  summary: "A redundant, floppy interatrial septum that billows between the atria with each shift in their pressure difference; often with a PFO. Drawn only.",
  source: "simulated",
  fidelity: "visual",
  controls: { excursion: num("Excursion", 5, 20, 1, "mm", 12) },
  effects: (s) => [fx("structures.septalAneurysm", "max", s.excursion as number)],
  status: (s) => `${s.excursion} mm`,
  hallmarks: [{ name: "drawn only", settings: {}, spec: { lvEf: [0.52, 0.63] } }],
};


export const RIGHT_HEART_VARIABILITIES: readonly Variability[] = [
  rvFunction,
  rvGeometry,
  rvStiffness,
  pulmonaryResistance,
  paCompliance,
  pulmonaryArterialHypertension,
  pulmonaryEmbolism,
  corPulmonale,
  rvInfarction,
];

export const ATRIAL_VARIABILITIES: readonly Variability[] = [
  atrialSize,
  atrialContractility,
  atrialCompliance,
  atrialFibrosis,
  cardioversionStunning,
  appendageThrombus,
  myxoma,
  septalAneurysm,
];
