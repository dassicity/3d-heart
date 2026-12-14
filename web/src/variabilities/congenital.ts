/**
 * Congenital lesions and shunts.
 *
 * Every shunt is an orifice whose flow follows the pressure difference across
 * it each millisecond, so its size and direction are emergent: left to right
 * while left-sided pressures are higher, reversing (Eisenmenger) once the
 * pulmonary resistance exceeds the systemic. Oxygen is carried with the blood,
 * so a right-to-left shunt desaturates the arterial blood and a left-to-right
 * one raises the saturation in the pulmonary artery (the oximetry step-up).
 * Chronic courses add the chamber enlargement each shunt's volume load causes.
 */
import { volume } from "./wholeBody";
import type { Effect, Variability } from "./types";

const fx = (path: string, op: Effect["op"], value: number | boolean | string): Effect => ({ path, op, value });
const choice = (label: string, options: readonly { value: string; label: string }[], def: string) => ({ kind: "choice", label, options, default: def }) as const;
const opts = (pairs: Record<string, string>) => Object.entries(pairs).map(([value, label]) => ({ value, label }));
const C = (path: string) => `circulation.${path}`;
const SIZE = opts({ small: "Small (restrictive)", moderate: "Moderate", large: "Large (non-restrictive)" });
type Size = "small" | "moderate" | "large";
/** Area of a round defect of diameter `mm`, cm². */
const areaOf = (mm: number) => Math.PI * (mm / 20) ** 2;
const diameter = (label: string, values: Record<Size, number>, max: number) =>
  ({ kind: "number", label, min: 2, max, step: 1, unit: "mm", default: values.moderate, follows: { control: "size", values } }) as const;

const GROUP = "Congenital & shunts";

export const atrialSeptalDefect: Variability = {
  id: "asd",
  group: GROUP,
  label: "Atrial septal defect",
  summary:
    "A hole between the atria. Blood crosses left to right in diastole into the more compliant right ventricle, which dilates with the extra volume (diastolic septal flattening); a primum defect comes with a cleft mitral valve.",
  source: "simulated",
  fidelity: "full",
  controls: {
    type: choice("Type", opts({ secundum: "Secundum", primum: "Primum (with cleft mitral)", "sinus-venosus": "Sinus venosus" }), "secundum"),
    size: choice("Size", SIZE, "moderate"),
    diameter: diameter("Diameter", { small: 6, moderate: 14, large: 26 }, 40),
  },
  effects: (s) => {
    const a = areaOf(s.diameter as number);
    const load = Math.min(1, a / 5); // how far the RV has remodelled to the shunt
    const e: Effect[] = [
      fx(C("shunts.asd"), "set", a),
      fx("structures.asdSite", "set", s.type as string),
      // The volume-loaded RV dilates and becomes more compliant, which is what draws the shunt across.
      fx(C("chambers.rv.v0"), "add", 110 * load),
      fx(C("chambers.rv.edB"), "scale", 1 - 0.35 * load),
      fx(C("chambers.ra.v0"), "add", 30 * load),
      ...volume(500 * load),
      fx("remodel.rvResize", "set", true),
    ];
    if (s.type === "primum") e.push(fx(C("valves.mitral.areaClosed"), "max", 0.15));
    return e;
  },
  status: (s) => `${s.type} · ${s.diameter} mm`,
  hallmarks: [
    { name: "small", settings: { size: "small" }, spec: { qpQs: [1.1, 1.6] } },
    { name: "moderate", settings: {}, spec: { qpQs: [1.5, 2.5], rvEdv: [170, 260], paSat: [80, 92] } },
    { name: "large", settings: { size: "large" }, spec: { qpQs: [1.9, 3.6], septalShiftDia: [-15, -0.5] } },
  ],
};

export const patentForamenOvale: Variability = {
  id: "pfo",
  group: GROUP,
  label: "Patent foramen ovale",
  summary:
    "A flap between the atria that stays shut while LA pressure exceeds RA — and opens right to left when RA pressure rises (strain, cough, pulmonary embolism, RV failure): the route of paradoxical embolism.",
  source: "simulated",
  fidelity: "full",
  controls: { diameter: { kind: "number", label: "Opening", min: 2, max: 15, step: 1, unit: "mm", default: 6 } },
  effects: (s) => [fx(C("shunts.pfo"), "set", areaOf(s.diameter as number))],
  status: (s) => `${s.diameter} mm`,
  hallmarks: [{ name: "at rest", settings: {}, spec: { qpQs: [0.98, 1.02], saO2: [96, 99] } }],
};

export const ventricularSeptalDefect: Variability = {
  id: "vsd",
  group: GROUP,
  label: "Ventricular septal defect",
  summary:
    "A hole in the ventricular septum. Small ones are loud and harmless; large ones shunt so much that the lungs are flooded, the LA and LV dilate, and pulmonary pressure approaches systemic.",
  source: "simulated",
  fidelity: "full",
  controls: {
    site: choice("Site", opts({ perimembranous: "Perimembranous", muscular: "Muscular", inferoseptal: "Inlet", apical: "Apical muscular" }), "perimembranous"),
    size: choice("Size", SIZE, "moderate"),
    diameter: diameter("Diameter", { small: 4, moderate: 8, large: 15 }, 25),
  },
  effects: (s) => {
    const a = areaOf(s.diameter as number);
    const load = Math.min(1, a / 1.5);
    return [
      fx(C("shunts.vsd"), "max", a),
      fx("structures.vsdSite", "set", s.site as string),
      fx(C("chambers.lv.v0"), "add", 50 * load),
      fx(C("chambers.la.v0"), "add", 25 * load),
      ...volume(900 * load),
      fx(C("resistances.pulmonary"), "scale", 1 + 1.2 * load * load),
      fx("remodel.lvResize", "set", true),
    ];
  },
  status: (s) => `${s.site} · ${s.diameter} mm`,
  hallmarks: [
    // Oximetry step-up: PA saturation above the caval (~75 %).
    { name: "small", settings: { size: "small" }, spec: { qpQs: [1.2, 1.9], paSat: [77, 96] } },
    { name: "moderate", settings: {}, spec: { qpQs: [1.7, 3.2], lvEdv: [150, 230] } },
    { name: "large", settings: { size: "large" }, spec: { qpQs: [2, 4.5], paSys: [35, 90] } },
  ],
};

export const patentDuctus: Variability = {
  id: "pda",
  group: GROUP,
  label: "Patent ductus arteriosus",
  summary:
    "The fetal channel from aorta to pulmonary artery stays open: blood runs from aorta to lungs throughout the cycle, so diastolic pressure falls (a wide pulse pressure) and the LA and LV carry the extra return.",
  source: "simulated",
  fidelity: "full",
  controls: {
    size: choice("Size", SIZE, "moderate"),
    diameter: diameter("Diameter", { small: 2.5, moderate: 5, large: 8 }, 12),
  },
  effects: (s) => {
    const a = areaOf(s.diameter as number);
    const load = Math.min(1, a / 0.5);
    return [fx(C("shunts.pda"), "set", a), fx(C("chambers.lv.v0"), "add", 40 * load), fx(C("chambers.la.v0"), "add", 20 * load), ...volume(700 * load), fx("remodel.lvResize", "set", true)];
  },
  status: (s) => `${s.diameter} mm`,
  hallmarks: [
    { name: "small", settings: { size: "small" }, spec: { qpQs: [1.1, 1.6] } },
    { name: "moderate", settings: {}, spec: { qpQs: [1.5, 2.8], pulsePressure: [45, 90], aoDia: [35, 65] } },
  ],
};

export const tetralogyOfFallot: Variability = {
  id: "tetralogy-of-fallot",
  group: GROUP,
  label: "Tetralogy of Fallot",
  summary:
    "A large VSD under an overriding aorta, with RV outflow obstruction and RV hypertrophy: RV pressure equals LV pressure, and blocked outflow sends RV blood through the VSD into the aorta — cyanosis. (The overriding aorta is not drawn.)",
  source: "simulated",
  fidelity: "approximate",
  controls: { obstruction: choice("Outflow obstruction", opts({ moderate: "Moderate", severe: "Severe" }), "severe") },
  effects: (s) => {
    const severe = s.obstruction === "severe";
    return [
      fx(C("shunts.vsd"), "max", 1.8),
      fx("structures.vsdSite", "set", "perimembranous"),
      fx(C("valves.pulmonary.areaOpen"), "min", severe ? 0.3 : 0.5),
      fx("remodel.rvWall", "add", 5),
      fx(C("chambers.rv.ees"), "scale", severe ? 3.5 : 3),
      fx(C("chambers.rv.edA"), "scale", severe ? 1.7 : 1.5),
      fx(C("oxygen.hb"), "max", 17),
    ];
  },
  status: (s) => `${s.obstruction} obstruction`,
  hallmarks: [
    { name: "severe obstruction", settings: {}, spec: { saO2: [55, 85], qpQs: [0.5, 0.98], rvsp: [85, 150] } },
    { name: "moderate obstruction", settings: { obstruction: "moderate" }, spec: { saO2: [75, 94], rvsp: [80, 140] } },
  ],
};

export const ebstein: Variability = {
  id: "ebstein",
  group: GROUP,
  label: "Ebstein anomaly",
  summary:
    "The tricuspid valve sits low in the RV: part of the RV becomes 'atrialised', the remaining RV is small and weak, the valve leaks badly and the RA becomes huge; an interatrial opening then shunts right to left. (The displaced valve is not drawn.)",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    severity: choice("Severity", opts({ mild: "Mild", moderate: "Moderate", severe: "Severe" }), "severe"),
    shunt: choice("Interatrial opening", opts({ none: "None", pfo: "PFO / ASD" }), "pfo"),
  },
  effects: (s) => {
    const k = { mild: 0.4, moderate: 0.7, severe: 1 }[s.severity as "mild"]!;
    const e: Effect[] = [
      fx(C("valves.tricuspid.areaClosed"), "max", 0.35 + k),
      fx(C("chambers.ra.v0"), "add", 60 * k),
      fx(C("chambers.rv.ees"), "scale", 1 - 0.6 * k),
      ...volume(800 * k),
    ];
    if (s.shunt === "pfo") e.push(fx(C("shunts.pfo"), "max", 0.25));
    return e;
  },
  status: (s) => `${s.severity}${s.shunt === "pfo" ? " · interatrial shunt" : ""}`,
  hallmarks: [
    // RA pressure climbs above LA, and the interatrial opening shunts right to left.
    { name: "severe, with PFO", settings: {}, spec: { "tricuspid.regurgitantFraction": [0.35, 0.85], raMean: [5, 16], saO2: [70, 96] } },
    { name: "moderate, no shunt", settings: { severity: "moderate", shunt: "none" }, spec: { "tricuspid.regurgitantFraction": [0.3, 0.8], saO2: [97, 99] } },
  ],
};

export const dextrocardia: Variability = {
  id: "dextrocardia",
  group: GROUP,
  label: "Dextrocardia",
  summary: "A mirror-image heart in the right chest (with or without situs inversus). The physiology is normal; only the drawing mirrors.",
  source: "simulated",
  fidelity: "visual",
  controls: {},
  effects: () => [fx("display.mirrored", "set", true)],
  status: () => "mirror image",
  hallmarks: [{ name: "normal physiology", settings: {}, spec: { lvEf: [0.52, 0.63] } }],
};

export const CONGENITAL_VARIABILITIES: readonly Variability[] = [
  atrialSeptalDefect,
  patentForamenOvale,
  ventricularSeptalDefect,
  patentDuctus,
  tetralogyOfFallot,
  ebstein,
  dextrocardia,
];

