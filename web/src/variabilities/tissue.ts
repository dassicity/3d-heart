/**
 * Tissue- and cell-level knobs. In a lumped model most of these act through
 * the same few chamber properties — contractility, contraction duration,
 * relaxation, stiffness — so they show their effect but the model cannot tell
 * two mechanisms apart if they share a knob (PLAN.md §12). Each says which
 * knob it turns.
 */
import type { Effect, Variability } from "./types";

const fx = (path: string, op: Effect["op"], value: number | boolean | string): Effect => ({ path, op, value });
const num = (label: string, min: number, max: number, step: number, unit: string, def: number) =>
  ({ kind: "number", label, min, max, step, unit, default: def }) as const;
const C = (path: string) => `circulation.${path}`;
const VALVES = ["mitral", "aortic", "tricuspid", "pulmonary"];

const GROUP = "Tissue level";

export const calciumHandling: Variability = {
  id: "calcium-handling",
  group: GROUP,
  label: "Calcium transient",
  summary: "The myocyte calcium transient: its amplitude sets contractile force (→ ventricular contractility), its duration how long contraction lasts (→ contraction time).",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    amplitude: num("Amplitude", 30, 180, 5, "% of normal", 70),
    duration: num("Duration", 70, 150, 5, "% of normal", 100),
  },
  effects: (s) => {
    const a = (s.amplitude as number) / 100, d = (s.duration as number) / 100;
    return [fx(C("chambers.lv.ees"), "scale", a), fx(C("chambers.rv.ees"), "scale", a), fx(C("activation.ventricular.fall"), "scale", d)];
  },
  status: (s) => `amplitude ${s.amplitude} % · duration ${s.duration} %`,
  hallmarks: [
    { name: "amplitude 70 %", settings: {}, spec: { lvEf: [0.44, 0.54] } },
    { name: "duration 130 %", settings: { amplitude: 100, duration: 130 }, spec: { ejectionTime: [0.32, 0.42] } },
  ],
};

export const lengthTension: Variability = {
  id: "length-tension",
  group: GROUP,
  label: "Sarcomere length–tension",
  summary: "How steeply force rises with sarcomere stretch (myofilament length-dependent activation) → the Frank–Starling gain.",
  source: "simulated",
  fidelity: "approximate",
  controls: { gain: num("Length dependence", -0.5, 2, 0.1, "", 1) },
  effects: (s) => [fx(C("mechanics.frankStarling"), "set", s.gain as number)],
  status: (s) => `gain ${s.gain}`,
  hallmarks: [{ name: "gain 1 at rest", settings: {}, spec: { lvEf: [0.52, 0.64] } }],
};

export const passiveStiffness: Variability = {
  id: "titin-collagen-stiffness",
  group: GROUP,
  label: "Titin / collagen stiffness",
  summary: "Passive stiffness of the myocardium (titin isoform and phosphorylation, collagen content) → the ventricles' filling curves.",
  source: "simulated",
  fidelity: "approximate",
  controls: { stiffness: num("Stiffness", 0.6, 3, 0.1, "×", 1.6) },
  effects: (s) => [fx(C("chambers.lv.edB"), "scale", s.stiffness as number), fx(C("chambers.rv.edB"), "scale", s.stiffness as number)],
  status: (s) => `×${s.stiffness}`,
  hallmarks: [{ name: "×1.6", settings: {}, spec: { lvedp: [10, 22], lvEdv: [100, 135] } }],
};

export const actionPotential: Variability = {
  id: "action-potential-duration",
  group: GROUP,
  label: "Action potential duration",
  summary: "The ventricular action potential's length (repolarisation reserve) → the QT interval, which also sets how long contraction lasts.",
  source: "simulated",
  fidelity: "approximate",
  controls: { duration: num("Duration", 70, 160, 5, "% of normal", 125) },
  effects: (s) => [fx(C("rhythm.qtc"), "scale", (s.duration as number) / 100)],
  status: (s) => `${s.duration} %`,
  hallmarks: [{ name: "125 %", settings: {}, spec: { ejectionTime: [0.3, 0.4] } }],
};

export const fibreArchitecture: Variability = {
  id: "fibre-architecture",
  group: GROUP,
  label: "Fibre helix angle",
  summary: "The transmural span of myofibre angles (normally ~120°, from +60° at the endocardium to −60° at the epicardium) → how much the LV twists and shortens along its axis. Drawn only.",
  source: "simulated",
  fidelity: "visual",
  controls: { span: num("Helix angle span", 60, 160, 5, "°", 90) },
  effects: (s) => {
    const d = (s.span as number) - 120;
    return [fx("wallMotion.twist", "add", 0.3 * d), fx("wallMotion.longitudinal", "add", 0.006 * d)];
  },
  status: (s) => `${s.span}°`,
  hallmarks: [{ name: "90°", settings: {}, spec: { lvEf: [0.52, 0.63] } }],
};

export const elasticRecoil: Variability = {
  id: "elastic-recoil",
  group: GROUP,
  label: "Elastic recoil (diastolic suction)",
  summary: "Energy stored in compressed titin and the untwisting LV springs it open in early diastole, pulling pressure below the atrium's: a stronger early filling wave.",
  source: "simulated",
  fidelity: "approximate",
  controls: { recoil: num("Recoil", 0, 12, 0.5, "mmHg", 6) },
  effects: (s) => [fx(C("chambers.lv.recoil"), "set", s.recoil as number)],
  status: (s) => `${s.recoil} mmHg`,
  hallmarks: [{ name: "6 mmHg", settings: {}, spec: { mitralE: [1.05, 1.5], lvEf: [0.52, 0.66] } }],
};

export const bloodInertance: Variability = {
  id: "blood-inertance",
  group: GROUP,
  label: "Blood inertance",
  summary: "The inertia of the blood columns through the valves and proximal aorta: more inertia slows flow acceleration and prolongs the filling waves.",
  source: "simulated",
  fidelity: "approximate",
  controls: { inertance: num("Inertance", 50, 300, 10, "% of normal", 200) },
  effects: (s) => {
    const k = (s.inertance as number) / 100;
    return [...VALVES.map((v) => fx(C(`valves.${v}.length`), "scale", k)), fx(C("aortaInertance"), "scale", k)];
  },
  status: (s) => `${s.inertance} %`,
  hallmarks: [{ name: "200 %", settings: {}, spec: { lvEf: [0.5, 0.63], decelerationTime: [150, 280] } }],
};

export const leafletDynamics: Variability = {
  id: "leaflet-dynamics",
  group: GROUP,
  label: "Leaflet stiffness & inertia",
  summary: "How quickly the leaflets open and close under pressure: stiff, heavy leaflets lag, so flow starts later and a little leaks back before closure.",
  source: "simulated",
  fidelity: "approximate",
  controls: { speed: num("Opening / closing speed", 20, 200, 5, "% of normal", 40) },
  effects: (s) => {
    const k = (s.speed as number) / 100;
    return VALVES.flatMap((v) => [fx(C(`valves.${v}.kOpen`), "scale", k), fx(C(`valves.${v}.kClose`), "scale", k)]);
  },
  status: (s) => `${s.speed} %`,
  hallmarks: [{ name: "40 %", settings: {}, spec: { lvEf: [0.48, 0.64], "aortic.regurgitantFraction": [0, 0.1] } }],
};

export const epicardialFat: Variability = {
  id: "epicardial-fat",
  group: GROUP,
  label: "Epicardial fat",
  summary: "A fat layer over the ventricles (obesity, metabolic disease); it also damps the ECG voltage a little. Drawn only.",
  source: "simulated",
  fidelity: "visual",
  controls: { thickness: num("Thickness", 1, 15, 0.5, "mm", 6) },
  effects: (s) => [fx("structures.epicardialFat", "max", s.thickness as number), fx(C("rhythm.qrsVoltage"), "min", 1 - 0.02 * (s.thickness as number))],
  status: (s) => `${s.thickness} mm`,
  hallmarks: [{ name: "drawn only", settings: {}, spec: { lvEf: [0.52, 0.63] } }],
};

export const heartAxis: Variability = {
  id: "heart-axis",
  group: GROUP,
  label: "Heart position in the chest",
  summary: "Rotation of the heart's long axis in the frontal plane (a vertical heart in tall, thin people; horizontal in the obese or pregnant). Drawn only.",
  source: "simulated",
  fidelity: "visual",
  controls: { rotation: num("Axis rotation", -45, 45, 1, "°", 20) },
  effects: (s) => [fx("display.axis", "add", s.rotation as number)],
  status: (s) => `${s.rotation}°`,
  hallmarks: [{ name: "drawn only", settings: {}, spec: { lvEf: [0.52, 0.63] } }],
};

export const TISSUE_VARIABILITIES: readonly Variability[] = [
  calciumHandling,
  lengthTension,
  passiveStiffness,
  actionPotential,
  fibreArchitecture,
  elasticRecoil,
  bloodInertance,
  leafletDynamics,
  epicardialFat,
  heartAxis,
];
