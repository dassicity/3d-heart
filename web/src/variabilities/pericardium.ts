/**
 * Pericardial disease. The pericardium is modelled as a sac with a steep
 * pressure–volume curve around the heart; its pressure adds to every chamber.
 * Normally it is slack; these conditions make it tight (fluid in it, or a
 * stiff, shrunken sac), and the classic signs follow from the pressures —
 * equalised diastolic pressures, pulsus paradoxus, Kussmaul's sign, a
 * restrictive filling pattern — once the patient breathes. So each condition
 * switches on (laboured) breathing and the baroreflex it would come with.
 */
import { volume } from "./wholeBody";
import { reduce } from "./myocardium";
import type { Effect, Variability } from "./types";

const fx = (path: string, op: Effect["op"], value: number | boolean | string): Effect => ({ path, op, value });
const choice = (label: string, options: readonly { value: string; label: string }[], def: string) => ({ kind: "choice", label, options, default: def }) as const;
const num = (label: string, min: number, max: number, step: number, unit: string, def: number) =>
  ({ kind: "number", label, min, max, step, unit, default: def }) as const;
const opts = (pairs: Record<string, string>) => Object.entries(pairs).map(([value, label]) => ({ value, label }));
const C = (path: string) => `circulation.${path}`;
const P = (key: string) => C(`pericardium.${key}`);

const GROUP = "Pericardium";
/** The heart's own volume fills this much of a normal (unstretched) sac, mL. */
const SAC = 420;
const breathe = (swing: number): Effect[] => [fx(C("thorax.breathing"), "set", "spontaneous"), fx(C("thorax.swing"), "max", swing)];
const reflexOn = fx(C("autonomic.baroreflex"), "max", 1);

export const pericardialEffusion: Variability = {
  id: "pericardial-effusion",
  group: GROUP,
  label: "Pericardial effusion / tamponade",
  summary:
    "Fluid in the pericardial sac. Accumulated slowly, the sac stretches and a litre is tolerated; accumulated fast, 200–300 mL fills it and its pressure rises to meet the atrial pressures — tamponade: equalised diastolic pressures, small underfilled ventricles, pulsus paradoxus, a swinging heart and low-voltage, alternating QRS complexes.",
  source: "simulated",
  fidelity: "full",
  controls: {
    kind: choice("Presentation", opts({ tamponade: "Tamponade (acute)", large: "Large, chronic (tolerated)", small: "Small" }), "tamponade"),
    volume: {
      kind: "number",
      label: "Volume",
      min: 20,
      max: 1500,
      step: 10,
      unit: "mL",
      default: 260,
      follows: { control: "kind", values: { tamponade: 260, large: 900, small: 100 } },
    },
    fluid: choice("Fluid", opts({ serous: "Serous", blood: "Blood (haemopericardium)" }), "serous"),
  },
  effects: (s) => {
    const v = s.volume as number;
    const acute = s.kind === "tamponade";
    const e: Effect[] = [
      fx(P("effusion"), "set", v),
      // A slowly filling sac stretches to hold most of the fluid.
      fx(P("volume"), "set", acute ? SAC : SAC + 0.85 * v),
      fx(P("stiffness"), "set", acute ? 40 : 70),
      fx("structures.haemopericardium", "set", s.fluid === "blood"),
      fx(C("rhythm.qrsVoltage"), "min", 1 - 0.45 * Math.min(1, v / 800)),
      ...breathe(acute ? 6 : 4),
      reflexOn,
    ];
    if (v > 400) e.push(fx(C("rhythm.qrsAlternans"), "max", 0.25));
    // Tamponade develops over hours: salt and water are held, raising the venous pressure it must overcome.
    if (acute && v > 150) e.push(...volume(700));
    return e;
  },
  status: (s) => `${s.volume} mL · ${s.kind === "tamponade" ? "tamponade" : s.kind}${s.fluid === "blood" ? " · blood" : ""}`,
  hallmarks: [
    {
      name: "tamponade",
      settings: {},
      spec: {
        pericardialPressure: [4, 20],
        raMean: [6, 20],
        diastolicPressureSpread: [0, 9],
        pulsusParadoxus: [12, 60],
        mitralEVariation: [0.2, 0.8],
        raInspiratoryChange: [-3, 0.3],
        heartRate: [74, 130],
        lvEdv: [80, 130],
      },
    },
    { name: "large, chronic", settings: { kind: "large" }, spec: { pericardialPressure: [0, 4], co: [4.4, 6.5], pulsusParadoxus: [0, 12] } },
    { name: "small", settings: { kind: "small" }, spec: { pericardialPressure: [0, 1], lvEdv: [130, 150] } },
  ],
};

export const constrictivePericarditis: Variability = {
  id: "constrictive-pericarditis",
  group: GROUP,
  label: "Constrictive pericarditis",
  summary:
    "A thick, stiff, often calcified pericardium encases the heart: the ventricles fill abruptly in early diastole and then stop (dip-and-plateau), diastolic pressures rise and equalise, the sac keeps breathing's pressure swings from the heart so inspiration raises venous pressure (Kussmaul's sign), and fluid is retained.",
  source: "simulated",
  fidelity: "full",
  controls: { severity: choice("Severity", opts({ moderate: "Moderate", severe: "Severe" }), "moderate") },
  effects: (s) => {
    const severe = s.severity === "severe";
    return [
      fx(P("volume"), "set", severe ? 300 : 330),
      fx(P("stiffness"), "set", severe ? 8 : 10),
      fx(P("insulation"), "set", 0.9),
      fx("structures.pericardialThickness", "max", severe ? 7 : 4),
      ...volume(severe ? 2000 : 1600),
      ...breathe(8),
      reflexOn,
    ];
  },
  status: (s) => String(s.severity),
  hallmarks: [
    {
      name: "moderate",
      settings: {},
      spec: {
        raMean: [9, 22],
        lvedp: [15, 32],
        raInspiratoryChange: [0.05, 3],
        decelerationTime: [80, 165],
        mitralEVariation: [0.15, 0.6],
        diastolicPressureSpread: [0, 12],
      },
    },
  ],
};

export const pericardialThickening: Variability = {
  id: "pericardial-thickening",
  group: GROUP,
  label: "Pericardial thickening",
  summary: "A thickened pericardium without constriction (after pericarditis, surgery or radiotherapy). Drawn only.",
  source: "simulated",
  fidelity: "visual",
  controls: { thickness: num("Thickness", 2, 12, 0.5, "mm", 5) },
  effects: (s) => [fx("structures.pericardialThickness", "max", s.thickness as number)],
  status: (s) => `${s.thickness} mm`,
  hallmarks: [{ name: "drawn only", settings: {}, spec: { lvEf: [0.52, 0.63] } }],
};

export const freeWallRupture: Variability = {
  id: "free-wall-rupture",
  group: GROUP,
  label: "LV free-wall rupture",
  summary:
    "A tear through infarcted LV free wall (days after a lateral infarct) bleeds into the pericardium: sudden tamponade with blood. Modelled as the haemopericardium it leaves (a sealed or slowly oozing rupture).",
  source: "simulated",
  fidelity: "approximate",
  controls: { bleed: num("Blood in pericardium", 100, 400, 10, "mL", 240) },
  effects: (s) => [
    fx(P("effusion"), "set", s.bleed as number),
    fx(P("volume"), "set", SAC),
    fx(P("stiffness"), "set", 40),
    fx("structures.haemopericardium", "set", true),
    ...reduce([5, 6, 11, 12, 16], 0),
    ...breathe(6),
    reflexOn,
  ],
  status: (s) => `${s.bleed} mL blood`,
  hallmarks: [{ name: "240 mL", settings: {}, spec: { aoSys: [55, 105], pericardialPressure: [2, 20], heartRate: [80, 160], pulsusParadoxus: [10, 70] } }],
};

export const PERICARDIAL_VARIABILITIES: readonly Variability[] = [pericardialEffusion, constrictivePericarditis, pericardialThickening, freeWallRupture];
