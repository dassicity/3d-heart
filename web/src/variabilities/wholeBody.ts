/**
 * Whole-body state and drugs: breathing and ventilation, autonomic tone and
 * the baroreflex, exercise, posture, blood volume, high-output states, age,
 * body size, and the common cardiovascular drugs.
 *
 * These act on the circulation around the heart: intrathoracic pressure,
 * vascular tone, venous capacity, heart rate, AV conduction and contractility.
 * Their cardiac consequences (pulsus, preload dependence, tachycardia,
 * high-output states) come out of the loop.
 *
 * Venous capacity: the model's systemic veins hold most of the blood as
 * unstressed volume, and its stressed volume (~0.8 L) is about half a real
 * adult's. A real volume change is therefore given with the venous reservoir
 * absorbing half of it (splanchnic and cutaneous veins give up volume when
 * blood is lost and take it up when it is added), so a litre lost moves the
 * model as a litre lost moves a person.
 */
import { bodyScaleEffects } from "./cardiomyopathy";
import type { Effect, Settings, Variability } from "./types";

const fx = (path: string, op: Effect["op"], value: number | boolean | string): Effect => ({ path, op, value });
const choice = (label: string, options: readonly { value: string; label: string }[], def: string) => ({ kind: "choice", label, options, default: def }) as const;
const num = (label: string, min: number, max: number, step: number, unit: string, def: number) =>
  ({ kind: "number", label, min, max, step, unit, default: def }) as const;
const opts = (pairs: Record<string, string>) => Object.entries(pairs).map(([value, label]) => ({ value, label }));
const C = (path: string) => `circulation.${path}`;
const A = (key: string) => C(`autonomic.${key}`);

const GROUP = "Whole body";
const DRUGS = "Drugs";
const DOSE = {
  kind: "choice",
  label: "Dose",
  options: opts({ low: "Low", standard: "Standard", high: "High" }),
  default: "standard",
} as const;
const dose = (s: Settings) => ({ low: 0.35, standard: 0.65, high: 1 })[s.dose as "low"]!;

/** Share of a real volume change the venous reservoir absorbs (see the module note). */
const RESERVOIR_SHARE = 0.5;
/** A real blood-volume change (mL), with the venous reservoir's share. */
export const volume = (ml: number): Effect[] => [fx(C("bloodVolume"), "add", ml), fx(C("vessels.sysVen.vUnstressed"), "add", RESERVOIR_SHARE * ml)];
/** Blood pooled in (or moved out of) dependent veins, mL: the same stressed-volume scaling. */
const pool = (ml: number): Effect => fx(C("vessels.sysVen.vUnstressed"), "add", RESERVOIR_SHARE * ml);
const reflexOn = fx(A("baroreflex"), "max", 1);

// ---------------------------------------------------------------- breathing & ventilation

export const breathing: Variability = {
  id: "breathing",
  group: GROUP,
  label: "Breathing",
  summary:
    "Spontaneous breathing: pleural pressure falls on inspiration, drawing blood into the right heart and holding it in the lungs, so RV output rises and LV output dips a little (normal systolic pressure swing < 10 mmHg); heavy breathing exaggerates it.",
  source: "simulated",
  fidelity: "full",
  controls: {
    rate: num("Rate", 6, 40, 1, "/min", 12),
    effort: num("Pleural pressure swing", 2, 25, 1, "mmHg", 4),
  },
  effects: (s) => [fx(C("thorax.breathing"), "set", "spontaneous"), fx(C("thorax.swing"), "set", s.effort as number), fx(C("rhythm.breathRate"), "set", s.rate as number)],
  status: (s) => `${s.rate}/min · swing ${s.effort} mmHg`,
  hallmarks: [
    { name: "quiet breathing", settings: {}, spec: { pulsusParadoxus: [2, 10], raInspiratoryChange: [-3, -0.05], lvEf: [0.52, 0.63] } },
    { name: "laboured breathing (asthma)", settings: { effort: 16, rate: 24 }, spec: { pulsusParadoxus: [10, 45] } },
  ],
};

export const mechanicalVentilation: Variability = {
  id: "mechanical-ventilation",
  group: GROUP,
  label: "Mechanical ventilation",
  summary:
    "Positive-pressure ventilation: raised intrathoracic pressure impedes venous return and inflated lungs squeeze the pulmonary vessels, so output falls with PEEP; in an underfilled patient each breath swings pulse pressure (pulse-pressure variation predicts fluid response).",
  source: "simulated",
  fidelity: "full",
  controls: {
    peep: num("PEEP", 0, 20, 1, "cmH₂O", 5),
    driving: num("Driving pressure", 5, 30, 1, "cmH₂O", 15),
    rate: num("Rate", 8, 35, 1, "/min", 14),
  },
  effects: (s) => [
    fx(C("thorax.breathing"), "set", "ventilated"),
    fx(C("thorax.peep"), "set", s.peep as number),
    fx(C("thorax.drivingPressure"), "set", s.driving as number),
    fx(C("rhythm.breathRate"), "set", s.rate as number),
  ],
  status: (s) => `PEEP ${s.peep} · ΔP ${s.driving} cmH₂O · ${s.rate}/min`,
  hallmarks: [
    { name: "PEEP 5", settings: {}, spec: { co: [4.5, 6], pulsePressureVariation: [0.03, 0.15], raMean: [2.5, 7] } },
    { name: "PEEP 15", settings: { peep: 15 }, spec: { co: [3.8, 5.3], raMean: [4, 10] } },
  ],
};

// ---------------------------------------------------------------- autonomic

export const autonomicTone: Variability = {
  id: "autonomic-tone",
  group: GROUP,
  label: "Autonomic tone",
  summary:
    "Resting sympathetic and vagal tone. Sympathetic drive speeds the heart, strengthens and quickens contraction, constricts arteries and veins; vagal tone slows the sinus node and the AV node.",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    sympathetic: num("Sympathetic", 0, 1.5, 0.05, "", 0.5),
    vagal: num("Vagal", 0, 1, 0.05, "", 0),
  },
  effects: (s) => [fx(A("sympathetic"), "add", s.sympathetic as number), fx(A("vagal"), "add", s.vagal as number)],
  status: (s) => `sympathetic ${s.sympathetic} · vagal ${s.vagal}`,
  hallmarks: [
    { name: "sympathetic 0.5", settings: {}, spec: { heartRate: [84, 98], aoSys: [125, 165], co: [6.2, 8.5] } },
    { name: "vagal 0.6", settings: { sympathetic: 0, vagal: 0.6 }, spec: { heartRate: [48, 60], prInterval: [180, 260] } },
  ],
};

export const baroreflex: Variability = {
  id: "baroreflex",
  group: GROUP,
  label: "Baroreflex",
  summary:
    "The arterial baroreflex: a fall in mean pressure raises sympathetic drive (faster, stronger heart, tighter arteries and veins), a rise brings vagal slowing. Off by default so each condition shows its uncompensated haemodynamics.",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    gain: num("Gain", 0.2, 2, 0.1, "", 1),
    setPoint: num("Set point (mean pressure)", 70, 120, 1, "mmHg", 93),
  },
  effects: (s) => [fx(A("baroreflex"), "set", s.gain as number), fx(A("setPoint"), "set", s.setPoint as number)],
  status: (s) => `gain ${s.gain} · ${s.setPoint} mmHg`,
  hallmarks: [
    { name: "healthy at rest", settings: {}, spec: { heartRate: [66, 76], aoMean: [88, 100] } },
    { name: "higher set point (hypertension)", settings: { setPoint: 110 }, spec: { aoMean: [98, 125], heartRate: [72, 110] } },
  ],
};

// ---------------------------------------------------------------- states

export const exercise: Variability = {
  id: "exercise",
  group: GROUP,
  label: "Exercise",
  summary:
    "Dynamic exercise: sympathetic drive and vagal withdrawal raise heart rate and contractility, working muscle dilates its arterioles (resistance falls) and pumps blood back (the muscle pump), and oxygen use rises several-fold.",
  source: "simulated",
  fidelity: "approximate",
  controls: { level: choice("Level", opts({ light: "Light (walking)", moderate: "Moderate (jogging)", heavy: "Heavy (near-maximal)" }), "moderate") },
  effects: (s) => {
    const k = { light: 0.35, moderate: 0.7, heavy: 1 }[s.level as "light"]!;
    return [
      fx(A("sympathetic"), "add", 1.5 * k),
      fx(C("resistances.systemic"), "scale", 1 - 0.75 * k),
      pool(-500 * k),
      fx(C("oxygen.vo2"), "scale", 1 + 5 * k),
      fx(C("activation.ventricular.fall"), "scale", 1 - 0.12 * k),
      fx(C("thorax.breathing"), "set", "spontaneous"),
      fx(C("thorax.swing"), "max", 4 + 4 * k),
      fx(C("rhythm.breathRate"), "max", 12 + 20 * k),
    ];
  },
  status: (s) => String(s.level),
  hallmarks: [
    { name: "light", settings: { level: "light" }, spec: { heartRate: [80, 105], co: [6.5, 10] } },
    { name: "moderate", settings: {}, spec: { heartRate: [105, 145], co: [9, 17], aoSys: [135, 200], aoDia: [55, 95], svO2: [35, 65] } },
  ],
};

export const posture: Variability = {
  id: "posture",
  group: GROUP,
  label: "Posture",
  summary:
    "Gravity moves blood into (or out of) the legs and abdomen: standing pools ~500 mL, lowering preload and output until the baroreflex speeds the heart and tightens the vessels; lying head-down or raising the legs does the reverse.",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    position: choice(
      "Position",
      opts({ standing: "Standing", sitting: "Sitting", supine: "Lying flat", legs: "Passive leg raise", headDown: "Head-down tilt" }),
      "standing",
    ),
  },
  effects: (s) => {
    const pooled = { standing: 500, sitting: 250, supine: 0, legs: -300, headDown: -200 }[s.position as "standing"]!;
    return [pool(pooled), reflexOn];
  },
  status: (s) => String(s.position),
  hallmarks: [
    { name: "standing", settings: {}, spec: { heartRate: [76, 100], aoSys: [95, 125], lvEdv: [95, 135] } },
    { name: "passive leg raise", settings: { position: "legs" }, spec: { lvEdv: [145, 175], co: [5.6, 7.5] } },
  ],
};

export const bloodVolume: Variability = {
  id: "blood-volume",
  group: GROUP,
  label: "Blood volume",
  summary:
    "Blood lost or gained. Losses follow the classic haemorrhage classes: to ~15 % little changes but the pulse, by 30 % the pressure falls, beyond 40 % shock — with the baroreflex and venous reservoir compensating as they can. Overload raises filling pressures.",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    state: choice("State", opts({ haemorrhage: "Haemorrhage", overload: "Fluid overload" }), "haemorrhage"),
    change: {
      kind: "number",
      label: "Volume",
      min: 100,
      max: 2500,
      step: 50,
      unit: "mL",
      default: 1500,
      follows: { control: "state", values: { haemorrhage: 1500, overload: 1000 } },
    },
  },
  effects: (s) => [...volume((s.state === "haemorrhage" ? -1 : 1) * (s.change as number)), reflexOn],
  status: (s) => `${s.state === "haemorrhage" ? "−" : "+"}${s.change} mL`,
  hallmarks: [
    { name: "haemorrhage 750 mL", settings: { change: 750 }, spec: { heartRate: [82, 110], aoSys: [95, 125] } },
    { name: "haemorrhage 1500 mL", settings: {}, spec: { heartRate: [115, 155], aoSys: [70, 100], co: [3, 5] } },
    { name: "overload 1000 mL", settings: { state: "overload" }, spec: { lvedp: [11, 25], raMean: [4, 12] } },
  ],
};

export const anaemia: Variability = {
  id: "anaemia",
  group: GROUP,
  label: "Anaemia",
  summary:
    "Less haemoglobin carries less oxygen: thinner blood and hypoxic vasodilation lower resistance, and a faster, harder-working heart raises output — a high-output state; venous blood returns less saturated.",
  source: "simulated",
  fidelity: "approximate",
  controls: { hb: num("Haemoglobin", 4, 13, 0.5, "g/dL", 7) },
  effects: (s) => {
    const hb = s.hb as number;
    const deficit = Math.max(0, (14 - hb) / 14);
    return [
      fx(C("oxygen.hb"), "set", hb),
      fx(C("resistances.systemic"), "scale", 1 - 0.7 * deficit),
      fx(A("sympathetic"), "add", 0.6 * deficit),
      fx(C("bloodVolume"), "add", 300 * deficit),
    ];
  },
  status: (s) => `Hb ${s.hb} g/dL`,
  hallmarks: [{ name: "Hb 7", settings: {}, spec: { co: [7, 10.5], heartRate: [75, 95], svO2: [52, 72] } }],
};

export const pregnancy: Variability = {
  id: "pregnancy",
  group: GROUP,
  label: "Pregnancy",
  summary:
    "Blood volume rises by up to half, heart rate by 10–20 bpm and output by 30–50 %, while resistance falls; late on, the supine uterus compresses the vena cava.",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    trimester: choice("Trimester", opts({ first: "First", second: "Second", third: "Third" }), "third"),
    supine: choice("Position", opts({ lateral: "Left lateral", supine: "Supine (caval compression)" }), "lateral"),
  },
  effects: (s) => {
    const t = { first: 0, second: 1, third: 2 }[s.trimester as "first"]!;
    const e = [
      ...volume([400, 1100, 1500][t]),
      // Hormonal venodilation: the extra blood is held at low pressure.
      fx(C("vessels.sysVen.compliance"), "scale", [1.1, 1.25, 1.3][t]),
      fx(A("hrScale"), "scale", [1.08, 1.14, 1.2][t]),
      fx(C("resistances.systemic"), "scale", [0.85, 0.65, 0.66][t]),
      fx(C("chambers.lv.v0"), "add", [5, 15, 20][t]),
      fx(C("oxygen.vo2"), "scale", [1.1, 1.2, 1.3][t]),
    ];
    if (s.supine === "supine" && t === 2) e.push(fx(C("resistances.venousReturn"), "scale", 4));
    return e;
  },
  status: (s) => `${s.trimester} trimester${s.supine === "supine" ? " · supine" : ""}`,
  hallmarks: [
    { name: "third trimester", settings: {}, spec: { co: [6.5, 9.5], heartRate: [78, 90], aoDia: [55, 80] } },
    { name: "third trimester, supine", settings: { supine: "supine" }, spec: { co: [4.5, 7.2] } },
  ],
};

export const thyrotoxicosis: Variability = {
  id: "thyrotoxicosis",
  group: GROUP,
  label: "Thyrotoxicosis",
  summary: "Excess thyroid hormone: fast, forceful heart, dilated vessels, more blood and higher metabolic rate — a hyperdynamic, high-output circulation with a wide pulse pressure.",
  source: "simulated",
  fidelity: "approximate",
  controls: { severity: choice("Severity", opts({ moderate: "Moderate", severe: "Severe (storm)" }), "moderate") },
  effects: (s) => {
    const k = s.severity === "severe" ? 1 : 0.6;
    return [
      fx(A("hrScale"), "scale", 1 + 0.75 * k),
      fx(A("inotropy"), "scale", 1 + 0.35 * k),
      fx(C("resistances.systemic"), "scale", 1 - 0.45 * k),
      ...volume(500 * k),
      fx(C("oxygen.vo2"), "scale", 1 + 0.8 * k),
    ];
  },
  status: (s) => String(s.severity),
  hallmarks: [{ name: "moderate", settings: {}, spec: { heartRate: [95, 125], co: [7.5, 12], pulsePressure: [38, 85], lvEf: [0.6, 0.78] } }],
};

export const sepsis: Variability = {
  id: "sepsis",
  group: GROUP,
  label: "Sepsis",
  summary:
    "Inflammatory vasodilation of arteries and veins, capillary leak and septic myocardial depression: early, a warm high-output state; in septic shock, mean pressure falls below 65 mmHg despite the reflex.",
  source: "simulated",
  fidelity: "approximate",
  controls: { severity: choice("Severity", opts({ sepsis: "Sepsis", shock: "Septic shock" }), "sepsis") },
  effects: (s) => {
    const shock = s.severity === "shock";
    return [
      fx(C("resistances.systemic"), "scale", shock ? 0.45 : 0.6),
      pool(shock ? 700 : 500),
      ...volume(shock ? -600 : -400),
      fx(A("inotropy"), "scale", shock ? 0.8 : 0.95),
      fx(A("hrScale"), "scale", 1.1),
      fx(C("oxygen.vo2"), "scale", 1.3),
      reflexOn,
    ];
  },
  status: (s) => String(s.severity),
  hallmarks: [
    { name: "sepsis", settings: {}, spec: { co: [5.5, 10], aoMean: [65, 90], heartRate: [95, 140], svr: [5, 13] } },
    { name: "septic shock", settings: { severity: "shock" }, spec: { aoMean: [40, 66], heartRate: [110, 170], svr: [3, 11] } },
  ],
};

export const avFistula: Variability = {
  id: "av-fistula",
  group: GROUP,
  label: "Arteriovenous fistula",
  summary: "A direct artery-to-vein connection (dialysis access, trauma): blood bypasses the tissues, so the heart must pump the fistula flow on top of normal output — a high-output load that dilates the heart over time.",
  source: "simulated",
  fidelity: "full",
  controls: { flow: num("Fistula flow", 0.3, 3, 0.1, "L/min", 1.5) },
  effects: (s) => {
    const f = s.flow as number;
    return [fx(C("shunts.avFistula"), "set", f), ...volume(500 * f), fx(C("chambers.lv.v0"), "add", 10 * f), fx("remodel.lvResize", "set", true), reflexOn];
  },
  status: (s) => `${s.flow} L/min`,
  hallmarks: [{ name: "1.5 L/min", settings: {}, spec: { co: [6.3, 8.5], qpQs: [0.97, 1.03] } }],
};

export const fever: Variability = {
  id: "fever",
  group: GROUP,
  label: "Fever",
  summary: "Each degree of fever adds ~10 beats per minute and ~10 % to oxygen use, with warm, dilated skin vessels.",
  source: "simulated",
  fidelity: "approximate",
  controls: { temperature: num("Temperature", 37, 41.5, 0.1, "°C", 39) },
  effects: (s) => {
    const d = Math.max(0, (s.temperature as number) - 37);
    return [fx(A("hrScale"), "scale", 1 + 0.14 * d), fx(C("oxygen.vo2"), "scale", 1 + 0.1 * d), fx(C("resistances.systemic"), "scale", 1 - 0.05 * d)];
  },
  status: (s) => `${s.temperature} °C`,
  hallmarks: [{ name: "39 °C", settings: {}, spec: { heartRate: [84, 98], co: [5.8, 8] } }],
};

export const age: Variability = {
  id: "age",
  group: GROUP,
  label: "Age",
  summary:
    "Ageing from the young-adult baseline: stiffer arteries (wider pulse pressure, earlier wave reflection), slower LV relaxation filled more by the atrium (E/A falls below 1 after ~60), a thicker septum and slightly stiffer ventricle.",
  source: "simulated",
  fidelity: "approximate",
  controls: { years: num("Age", 20, 95, 1, "years", 75) },
  effects: (s) => {
    const y = Math.max(0, (s.years as number) - 30);
    return [
      fx(C("vessels.aorta.compliance"), "scale", Math.max(0.35, 1 - 0.012 * y)),
      fx(C("vessels.sysArt.compliance"), "scale", Math.max(0.45, 1 - 0.009 * y)),
      fx(C("aorta.reflection"), "max", Math.min(0.5, 0.009 * y)),
      fx(C("aorta.reflectionDelay"), "min", 0.15 - 0.0012 * y),
      fx(C("resistances.systemic"), "scale", 1 + 0.004 * y),
      fx(C("activation.lvRelaxation"), "max", 1 + 0.03 * y),
      fx(C("chambers.la.ees"), "scale", 1 + 0.03 * y),
      fx(C("chambers.lv.edB"), "scale", 1 + 0.004 * y),
      ...[2, 3, 8, 9, 14].map((seg) => fx(`remodel.segmentWall.${seg - 1}`, "add", 0.04 * y)),
    ];
  },
  status: (s) => `${s.years} years`,
  hallmarks: [
    { name: "75 years", settings: {}, spec: { aoSys: [125, 165], pulsePressure: [50, 90], eOverA: [0.6, 1.25], tau: [40, 70] } },
    { name: "30 years (baseline)", settings: { years: 30 }, spec: { aoSys: [110, 130], eOverA: [1.5, 2.2] } },
  ],
};

/** Mosteller body-surface area, m². */
export function bodySurfaceArea(heightCm: number, weightKg: number): number {
  return Math.sqrt((heightCm * weightKg) / 3600);
}

export const bodySize: Variability = {
  id: "body-size",
  group: GROUP,
  label: "Body size & sex",
  summary:
    "Height, weight and sex set the body surface area; chambers, vessels and blood volume scale with it (women's hearts are ~10 % smaller for their size, and their haemoglobin lower), so volumes and output follow the body while pressures stay normal.",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    sex: choice("Sex", opts({ male: "Male", female: "Female" }), "male"),
    height: num("Height", 140, 210, 1, "cm", 178),
    weight: num("Weight", 40, 160, 1, "kg", 75),
  },
  effects: (s) => {
    const bsa = bodySurfaceArea(s.height as number, s.weight as number);
    const k = (bsa / 1.93) * (s.sex === "female" ? 0.9 : 1);
    const e = [...bodyScaleEffects(k, 1), fx(C("oxygen.vo2"), "scale", bsa / 1.93)];
    if (s.sex === "female") e.push(fx(C("oxygen.hb"), "min", 13));
    return e;
  },
  status: (s) => `${s.sex} · ${s.height} cm · ${s.weight} kg · BSA ${bodySurfaceArea(s.height as number, s.weight as number).toFixed(2)} m²`,
  hallmarks: [
    { name: "average man", settings: {}, spec: { lvEdv: [134, 150], co: [5.2, 6.2] } },
    { name: "small woman", settings: { sex: "female", height: 158, weight: 52 }, spec: { lvEdv: [95, 118], co: [3.8, 4.8], aoSys: [105, 125] } },
  ],
};

export const athlete: Variability = {
  id: "athlete",
  group: GROUP,
  label: "Athlete's heart",
  summary:
    "Endurance training: all four chambers enlarge in proportion, the walls thicken a little, blood volume rises and vagal tone slows the resting heart — a large stroke volume at a low rate, with normal function.",
  source: "simulated",
  fidelity: "approximate",
  controls: { level: choice("Training", opts({ trained: "Trained", elite: "Elite endurance" }), "elite") },
  effects: (s) => {
    const k = s.level === "elite" ? 1.35 : 1.18;
    const e: Effect[] = [];
    for (const ch of ["la", "lv", "ra", "rv"]) e.push(fx(C(`chambers.${ch}.v0`), "scale", k), fx(C(`chambers.${ch}.edB`), "scale", 1 / k), fx(C(`chambers.${ch}.ees`), "scale", 1 / k));
    // Trained arteries are compliant too: the big stroke volume does not spike the pressure.
    for (const v of ["aorta", "sysArt"]) e.push(fx(C(`vessels.${v}.compliance`), "scale", k));
    e.push(
      fx(A("vagal"), "add", s.level === "elite" ? 0.75 : 0.4),
      ...volume(s.level === "elite" ? 900 : 450),
      fx("remodel.lvWall", "add", s.level === "elite" ? 1.5 : 0.8),
      fx("remodel.lvResize", "set", true),
      fx("remodel.rvResize", "set", true),
    );
    return e;
  },
  status: (s) => String(s.level),
  hallmarks: [{ name: "elite", settings: {}, spec: { heartRate: [40, 56], lvEdv: [170, 260], lvSv: [95, 150], lvEf: [0.5, 0.65], aoSys: [105, 140] } }],
};

export const valsalva: Variability = {
  id: "valsalva",
  group: GROUP,
  label: "Valsalva manoeuvre",
  summary:
    "Forced expiration against a closed airway, 15 s in every 45: pressure first rises (I), falls as venous return is choked off while the pulse quickens (II), dips on release (III), then overshoots with a reflex slowing (IV). Also the provocation that raises a PFO shunt or an HCM gradient.",
  source: "simulated",
  fidelity: "approximate",
  controls: { strain: num("Strain", 20, 50, 1, "mmHg", 40) },
  effects: (s) => [fx(C("thorax.valsalva"), "set", s.strain as number), reflexOn],
  status: (s) => `${s.strain} mmHg`,
  // The four phases are transient: checked over time in tests/wholeBody.test.ts.
  hallmarks: [],
};

// ---------------------------------------------------------------- drugs

const drug = (id: string, label: string, summary: string, effects: (d: number) => Effect[], hallmarks: Variability["hallmarks"]): Variability => ({
  id,
  group: DRUGS,
  label,
  summary,
  source: "simulated",
  fidelity: "approximate",
  controls: { dose: DOSE },
  effects: (s) => effects(dose(s)),
  status: (s) => `${s.dose} dose`,
  hallmarks,
});

export const betaBlocker = drug(
  "beta-blocker",
  "β-blocker",
  "Blocks cardiac β₁-receptors: slower sinus rate and AV conduction, less contractility, and a blunted sympathetic response.",
  (d) => [fx(A("hrScale"), "scale", 1 - 0.25 * d), fx(A("inotropy"), "scale", 1 - 0.12 * d), fx(A("avScale"), "scale", 1 + 0.25 * d), fx(A("betaBlock"), "max", 0.8 * d)],
  [{ name: "standard", settings: {}, spec: { heartRate: [54, 64], prInterval: [170, 230] } }],
);

export const inotrope = drug(
  "inotrope",
  "Inotrope (dobutamine)",
  "β₁-agonist: stronger contraction, somewhat faster rate, mild vasodilation — output and ejection fraction rise.",
  (d) => [fx(A("inotropy"), "scale", 1 + 0.6 * d), fx(A("hrScale"), "scale", 1 + 0.15 * d), fx(C("resistances.systemic"), "scale", 1 - 0.12 * d)],
  [{ name: "standard", settings: {}, spec: { lvEf: [0.62, 0.78], co: [6.3, 9] } }],
);

export const vasodilator = drug(
  "vasodilator",
  "Vasodilator (nitrate)",
  "Dilates veins more than arteries: preload falls (smaller heart, lower filling pressures), with some fall in resistance and pulmonary pressure.",
  (d) => [fx(C("resistances.systemic"), "scale", 1 - 0.25 * d), pool(450 * d), fx(C("resistances.pulmonary"), "scale", 1 - 0.15 * d)],
  [{ name: "standard", settings: {}, spec: { lvEdv: [100, 132], aoSys: [85, 108], lvedp: [2, 7] } }],
);

export const vasopressor = drug(
  "vasopressor",
  "Vasopressor (noradrenaline)",
  "α-agonist with some β₁: constricts arteries and veins, raising pressure and preload, with a little more contractility.",
  (d) => [fx(C("resistances.systemic"), "scale", 1 + 0.5 * d), pool(-300 * d), fx(A("inotropy"), "scale", 1 + 0.2 * d)],
  [{ name: "standard", settings: {}, spec: { aoSys: [130, 175], aoMean: [105, 135] } }],
);

export const diuretic = drug(
  "diuretic",
  "Diuretic",
  "Removes salt and water: blood volume falls, and with it filling pressures and preload.",
  (d) => volume(-500 * d),
  [{ name: "standard", settings: {}, spec: { lvedp: [3, 8], lvEdv: [110, 138] } }],
);

export const calciumChannelBlocker = drug(
  "calcium-channel-blocker",
  "Calcium-channel blocker (verapamil)",
  "Non-dihydropyridine: slows the sinus and AV nodes, weakens contraction, dilates arteries.",
  (d) => [fx(A("hrScale"), "scale", 1 - 0.15 * d), fx(A("avScale"), "scale", 1 + 0.4 * d), fx(A("inotropy"), "scale", 1 - 0.15 * d), fx(C("resistances.systemic"), "scale", 1 - 0.15 * d)],
  [{ name: "standard", settings: {}, spec: { heartRate: [58, 68], prInterval: [180, 260] } }],
);

export const digoxin = drug(
  "digoxin",
  "Digoxin",
  "Mildly positive inotrope and vagotonic: slows AV conduction (rate control in AF) with a small rise in contractility.",
  (d) => [fx(A("inotropy"), "scale", 1 + 0.1 * d), fx(A("avScale"), "scale", 1 + 0.35 * d), fx(A("vagal"), "add", 0.2 * d)],
  [{ name: "standard", settings: {}, spec: { prInterval: [175, 250], lvEf: [0.55, 0.66] } }],
);

export const WHOLE_BODY_VARIABILITIES: readonly Variability[] = [
  breathing,
  mechanicalVentilation,
  autonomicTone,
  baroreflex,
  exercise,
  posture,
  bloodVolume,
  anaemia,
  pregnancy,
  thyrotoxicosis,
  sepsis,
  avFistula,
  fever,
  age,
  bodySize,
  athlete,
  valsalva,
];

export const DRUG_VARIABILITIES: readonly Variability[] = [betaBlocker, inotrope, vasodilator, vasopressor, diuretic, calciumChannelBlocker, digoxin];

