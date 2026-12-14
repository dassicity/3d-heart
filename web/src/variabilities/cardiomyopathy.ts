/**
 * Ventricular structure and the cardiomyopathies.
 *
 * Structure comes from two places: the UK Biobank shape modes (real healthy
 * variation — size, sphericity, wall thickness — with the physiology sized to
 * the drawn heart), and explicit remodelling (wall thickness by segment,
 * sphericity, dilation). Each cardiomyopathy combines its structural picture
 * with the function that goes with it, so its textbook haemodynamics emerge.
 */
import { shapeModeScales } from "../sim/shapeModes";
import { SEPTAL_SEGMENTS } from "../sim/segments";
import { bulge, reduce, thicken } from "./myocardium";
import type { Effect, Variability } from "./types";

const fx = (path: string, op: Effect["op"], value: number | boolean | string): Effect => ({ path, op, value });
const choice = (label: string, options: readonly { value: string; label: string }[], def: string) => ({ kind: "choice", label, options, default: def }) as const;
const num = (label: string, min: number, max: number, step: number, unit: string, def: number) =>
  ({ kind: "number", label, min, max, step, unit, default: def }) as const;
const opts = (pairs: Record<string, string>) => Object.entries(pairs).map(([value, label]) => ({ value, label }));
const SEVERITY = opts({ mild: "Mild", moderate: "Moderate", severe: "Severe" });
type Sev = "mild" | "moderate" | "severe";
const bySev = <T>(s: string | number, t: Record<Sev, T>): T => t[s as Sev];

const GROUP = "Structure & cardiomyopathy";
const C = (path: string) => `circulation.${path}`;
const LV = (key: string) => C(`chambers.lv.${key}`);
const RV = (key: string) => C(`chambers.rv.${key}`);

/** LV free wall (everything but the septum). */
const FREE_WALL = [1, 4, 5, 6, 7, 10, 11, 12, 13, 15, 16, 17];
const SEPTUM = [...SEPTAL_SEGMENTS];

// ---------------------------------------------------------------- population shape

/** What each mode does at +2 SD, from the sweep in shapeModes.generated.ts (see FINDINGS.md). */
export const SHAPE_MODE_LABELS: readonly string[] = [
  "size (+: smaller heart)",
  "rounder, shorter LV",
  "rounder, shorter LV, wider mitral annulus",
  "longer LV, thinner septum",
  "smaller RV, longer LV",
  "larger RV",
  "thicker septum and posterior wall",
  "smaller LV and RV",
  "larger RV, smaller LV",
  "rounder, shorter LV, thinner septum",
];

/**
 * Size the circulation to the drawn heart. A bigger heart is read as a
 * proportionally bigger person: chamber sizes, vessel volumes and blood
 * volume scale up, resistances down, so pressures stay normal while volumes
 * and flows follow the drawn size. Valve orifice areas are left alone (a
 * lesion's area is a measured value), so flow velocities rise slightly in
 * large hearts.
 */
export function bodyScaleEffects(k: number, kRv: number): Effect[] {
  const e: Effect[] = [fx(C("bloodVolume"), "scale", k)];
  for (const ch of ["la", "lv", "ra", "rv"]) {
    const kc = ch === "rv" ? k * kRv : k;
    e.push(fx(C(`chambers.${ch}.v0`), "scale", kc), fx(C(`chambers.${ch}.edB`), "scale", 1 / kc), fx(C(`chambers.${ch}.ees`), "scale", 1 / kc));
  }
  for (const v of ["aorta", "sysArt", "sysVen", "pulArt", "pulVen"]) {
    e.push(fx(C(`vessels.${v}.compliance`), "scale", k), fx(C(`vessels.${v}.vUnstressed`), "scale", k));
  }
  for (const r of ["aortaChar", "systemic", "venousReturn", "pulmonary", "pulVenous"]) e.push(fx(C(`resistances.${r}`), "scale", 1 / k));
  return e;
}

export const populationShape: Variability = {
  id: "population-shape",
  group: GROUP,
  label: "Population shape",
  summary:
    "Real variation of healthy hearts: the first ten UK Biobank atlas shape modes (size, sphericity, wall thickness, RV size…), in SD from the population mean. The physiology is sized to the drawn ventricles.",
  source: "simulated",
  fidelity: "full",
  controls: Object.fromEntries(
    SHAPE_MODE_LABELS.map((label, i) => [`pc${i + 1}`, num(`PC${i + 1} · ${label}`, -3, 3, 0.1, "SD", 0)]),
  ),
  effects: (s) => {
    const w = SHAPE_MODE_LABELS.map((_, i) => s[`pc${i + 1}`] as number);
    const e = w.map((x, i) => fx(`anatomy.shape.${i}`, "set", x));
    if (w.some((x) => x !== 0)) {
      const k = shapeModeScales(w);
      e.push(...bodyScaleEffects(k.body, k.rv));
    }
    return e;
  },
  status: (s) => {
    const set = SHAPE_MODE_LABELS.map((_, i) => [i + 1, s[`pc${i + 1}`] as number] as const).filter(([, x]) => x !== 0);
    return set.length ? set.map(([i, x]) => `PC${i} ${x > 0 ? "+" : ""}${x}`).join(" · ") : "population mean";
  },
  hallmarks: [
    {
      name: "PC1 −2 SD (large heart)",
      settings: { pc1: -2 },
      // RV volumes are the simulated ones (the healthy simulated RV is smaller than the atlas RV cavity; FINDINGS.md).
      spec: { lvEdv: [190, 225], rvEdv: [195, 240], lvEf: [0.5, 0.64], aoMean: [85, 102], laMean: [5, 12] },
    },
    { name: "PC1 +2 SD (small heart)", settings: { pc1: 2 }, spec: { lvEdv: [82, 100], lvEf: [0.52, 0.64], aoMean: [85, 102] } },
    { name: "PC5 −2 SD (large RV)", settings: { pc5: -2 }, spec: { lvEdv: [134, 150], rvEdv: [142, 165] } },
  ],
};

export const lvGeometry: Variability = {
  id: "lv-geometry",
  group: GROUP,
  label: "LV geometry",
  summary:
    "LV wall thickness (septum and free wall separately), cavity size and sphericity, set directly. Thicker walls are stiffer; the pattern (concentric vs eccentric, relative wall thickness) follows from the numbers.",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    septum: num("Septal thickness", -3, 25, 0.5, "mm extra", 3),
    freeWall: num("Free-wall thickness", -3, 20, 0.5, "mm extra", 3),
    size: num("Cavity size", -40, 120, 5, "% of normal", 0),
    sphericity: num("Sphericity", -20, 50, 5, "%", 0),
  },
  effects: (s) => {
    const ivs = s.septum as number, fw = s.freeWall as number, size = (s.size as number) / 100;
    const mean = (ivs * SEPTUM.length + fw * FREE_WALL.length) / (SEPTUM.length + FREE_WALL.length);
    const e = [...thicken(SEPTUM, ivs), ...thicken(FREE_WALL, fw), fx("remodel.lvSphericity", "add", (s.sphericity as number) / 100)];
    if (mean > 0) e.push(fx(LV("edA"), "scale", 1 + 0.08 * mean), fx(LV("ees"), "scale", 1 + 0.02 * mean));
    if (size !== 0) {
      e.push(fx(LV("v0"), "add", 130 * size), fx(C("bloodVolume"), "add", Math.max(0, 250 * size)), fx("remodel.lvResize", "set", true));
    }
    return e;
  },
  status: (s) => `IVS +${s.septum} · wall +${s.freeWall} mm · size ${Number(s.size) > 0 ? "+" : ""}${s.size} %`,
  hallmarks: [
    { name: "concentric remodelling (defaults)", settings: {}, spec: { lvEf: [0.52, 0.66], lvedp: [7, 14] } },
    // A larger cavity ejecting the same output: EF falls as EDV rises.
    { name: "eccentric (+60 % size)", settings: { septum: 0, freeWall: 0, size: 60 }, spec: { lvEdv: [190, 250], lvEf: [0.32, 0.46], co: [5, 6.5], lvedp: [6, 14] } },
  ],
};

export const hypertensiveHeart: Variability = {
  id: "hypertensive-heart",
  group: GROUP,
  label: "Hypertensive heart disease",
  summary:
    "Long-standing high blood pressure (high, stiff arterial tree) and the heart it builds: concentric hypertrophy, a stiff, slowly relaxing LV and an enlarging atrium, with systolic function preserved.",
  source: "simulated",
  fidelity: "full",
  controls: { severity: choice("Severity", SEVERITY, "moderate") },
  effects: (s) => [
    fx(C("resistances.systemic"), "scale", bySev(s.severity, { mild: 1.33, moderate: 1.4, severe: 1.5 })),
    fx(C("vessels.aorta.compliance"), "scale", bySev(s.severity, { mild: 0.8, moderate: 0.65, severe: 0.5 })),
    fx(C("vessels.sysArt.compliance"), "scale", bySev(s.severity, { mild: 0.85, moderate: 0.75, severe: 0.65 })),
    fx("remodel.lvWall", "add", bySev(s.severity, { mild: 2, moderate: 3.5, severe: 5 })),
    fx(LV("edA"), "scale", bySev(s.severity, { mild: 1.2, moderate: 1.45, severe: 1.8 })),
    fx(LV("ees"), "scale", bySev(s.severity, { mild: 1.1, moderate: 1.2, severe: 1.45 })),
    fx(C("activation.lvRelaxation"), "max", bySev(s.severity, { mild: 1.8, moderate: 2.2, severe: 2.5 })),
    fx(C("chambers.la.ees"), "scale", bySev(s.severity, { mild: 1.8, moderate: 2, severe: 1.6 })),
    fx(C("chambers.la.v0"), "add", bySev(s.severity, { mild: 5, moderate: 10, severe: 20 })),
    fx(C("bloodVolume"), "add", bySev(s.severity, { mild: 0, moderate: 100, severe: 200 })),
  ],
  status: (s) => String(s.severity),
  hallmarks: [
    { name: "mild", settings: { severity: "mild" }, spec: { aoSys: [135, 160], lvEf: [0.52, 0.7], tau: [38, 60] } },
    { name: "moderate", settings: {}, spec: { aoSys: [145, 180], aoDia: [80, 105], lvEf: [0.52, 0.72], eOverA: [0.6, 1.3] } },
    { name: "severe", settings: { severity: "severe" }, spec: { aoSys: [160, 210], lvedp: [12, 26], laMean: [9, 20] } },
  ],
};

export const hypertrophicCardiomyopathy: Variability = {
  id: "hcm",
  group: GROUP,
  label: "Hypertrophic cardiomyopathy",
  summary:
    "Inherited hypertrophy of a stiff, hypercontractile LV. Septal HCM may obstruct the outflow: the emptying LV draws the mitral leaflet into the septum (SAM), a gradient that rises when the LV is smaller — on inotropes, low preload or standing.",
  source: "simulated",
  fidelity: "full",
  controls: {
    type: choice("Pattern", opts({ septal: "Asymmetric septal", apical: "Apical", midventricular: "Mid-ventricular" }), "septal"),
    thickness: num("Maximal wall thickness", 13, 35, 1, "mm", 22),
    obstruction: choice("Outflow obstruction", opts({ yes: "Obstructive", no: "Non-obstructive" }), "yes"),
  },
  effects: (s) => {
    const extra = (s.thickness as number) - 9.2;
    const e: Effect[] = [
      fx(LV("edA"), "scale", 1 + 0.05 * extra),
      fx(LV("ees"), "scale", 1.35),
      fx(C("activation.lvRelaxation"), "max", 2.2),
      fx(C("chambers.la.ees"), "scale", 1.6),
      fx(C("chambers.la.v0"), "add", 20),
      fx(LV("v0"), "add", -3),
      // Small-vessel disease of the hypertrophied wall.
      fx(C("coronary.flowReserve"), "min", 2.5),
    ];
    if (s.type === "septal") e.push(...thicken([2, 3, 8, 9], extra), ...thicken([1, 7, 14], 0.5 * extra), ...thicken([4, 5, 6, 10, 11, 12], 0.12 * extra));
    else if (s.type === "apical") e.push(...thicken([13, 14, 15, 16, 17], extra), ...thicken([7, 8, 9, 10, 11, 12], 0.3 * extra));
    else e.push(...thicken([7, 8, 9, 10, 11, 12], extra), ...thicken([2, 3], 0.4 * extra));
    if (s.obstruction === "yes" && s.type !== "apical") {
      // A small hypercontractile cavity: SAM begins early in ejection.
      e.push(fx(C("lvot.obstructive"), "set", true), fx(C("lvot.samStartVolume"), "set", 120), fx(C("lvot.samFullVolume"), "set", 70));
      // Mid-cavity obstruction: modelled as the same dynamic outflow narrowing, engaging later in systole.
      if (s.type === "midventricular") e.push(fx(C("lvot.samLeak"), "set", 0));
    }
    return e;
  },
  status: (s) => `${s.type} · ${s.thickness} mm · ${s.obstruction === "yes" && s.type !== "apical" ? "obstructive" : "non-obstructive"}`,
  hallmarks: [
    {
      name: "septal, obstructive",
      settings: {},
      spec: { aorticPeakGradient: [30, 110], lvEf: [0.62, 0.85], "mitral.regurgitantFraction": [0.05, 0.4], laMean: [7, 22] },
    },
    // Non-obstructive: below the 30 mmHg threshold (a hypercontractile LV ejects fast, so not zero).
    { name: "septal, non-obstructive", settings: { obstruction: "no" }, spec: { aorticPeakGradient: [0, 25], lvEf: [0.62, 0.82] } },
    { name: "apical", settings: { type: "apical" }, spec: { aorticPeakGradient: [0, 25], lvEf: [0.62, 0.82] } },
  ],
};

export const dilatedCardiomyopathy: Variability = {
  id: "dcm",
  group: GROUP,
  label: "Dilated cardiomyopathy",
  summary:
    "A large, spherical, thin-walled and weak LV (often the RV too), with functional mitral regurgitation from the stretched annulus and tethered leaflets; LBBB is common and worsens it.",
  source: "simulated",
  fidelity: "full",
  controls: {
    severity: choice("Severity", SEVERITY, "moderate"),
    lbbb: choice("Conduction", opts({ no: "Narrow QRS", yes: "LBBB" }), "no"),
  },
  effects: (s) => {
    const e: Effect[] = [
      fx(LV("ees"), "scale", bySev(s.severity, { mild: 0.65, moderate: 0.45, severe: 0.3 })),
      fx(LV("v0"), "add", bySev(s.severity, { mild: 30, moderate: 60, severe: 110 })),
      fx(C("bloodVolume"), "add", bySev(s.severity, { mild: 150, moderate: 280, severe: 420 })),
      fx(RV("ees"), "scale", bySev(s.severity, { mild: 0.9, moderate: 0.8, severe: 0.65 })),
      // Neurohormonal vasoconstriction holds blood pressure up.
      fx(C("resistances.systemic"), "scale", bySev(s.severity, { mild: 1.1, moderate: 1.2, severe: 1.45 })),
      fx(C("valves.mitral.areaClosed"), "max", bySev(s.severity, { mild: 0.08, moderate: 0.15, severe: 0.25 })),
      fx(C("activation.lvRelaxation"), "max", 1.3),
      fx(C("mechanics.forceFrequency"), "min", -0.3),
      fx("remodel.lvWall", "add", bySev(s.severity, { mild: -0.5, moderate: -1, severe: -1.5 })),
      fx("remodel.lvSphericity", "add", bySev(s.severity, { mild: 0.2, moderate: 0.3, severe: 0.4 })),
      fx("remodel.lvResize", "set", true),
      fx("remodel.rvResize", "set", true),
    ];
    if (s.lbbb === "yes") e.push(fx(C("rhythm.conduction"), "set", "lbbb"));
    return e;
  },
  status: (s) => `${s.severity}${s.lbbb === "yes" ? " · LBBB" : ""}`,
  hallmarks: [
    { name: "mild", settings: { severity: "mild" }, spec: { lvEf: [0.36, 0.48], lvEdv: [170, 240] } },
    { name: "moderate", settings: {}, spec: { lvEf: [0.24, 0.36], lvEdv: [220, 300], "mitral.regurgitantFraction": [0.15, 0.45] } },
    { name: "severe", settings: { severity: "severe" }, spec: { lvEf: [0.1, 0.25], lvEdv: [270, 380], laMean: [18, 35], aoSys: [70, 110] } },
    { name: "moderate with LBBB", settings: { lbbb: "yes" }, spec: { lvEf: [0.16, 0.32], qrsDuration: [130, 190] } },
  ],
};

export const restrictiveCardiomyopathy: Variability = {
  id: "restrictive-cardiomyopathy",
  group: GROUP,
  label: "Restrictive cardiomyopathy",
  summary:
    "A small, very stiff ventricle that fills fast and stops short: high filling pressures, a restrictive filling pattern and big atria. Amyloid also thickens every wall and spares the apex while the base stops moving.",
  source: "simulated",
  fidelity: "full",
  controls: {
    type: choice("Type", opts({ amyloid: "Cardiac amyloidosis (infiltrative)", idiopathic: "Idiopathic restrictive" }), "amyloid"),
    severity: choice("Severity", SEVERITY, "moderate"),
  },
  effects: (s) => {
    const k = bySev(s.severity, { mild: 0.5, moderate: 1, severe: 1.4 });
    const e: Effect[] = [
      fx(LV("edB"), "scale", 1 + 0.75 * k),
      fx(RV("edB"), "scale", 1 + 0.8 * k),
      fx(C("activation.lvRelaxation"), "max", 1 + 0.9 * k),
      // Atrial myopathy: the atria enlarge and lose their booster function.
      fx(C("chambers.la.ees"), "scale", 1 - 0.35 * k),
      fx(C("chambers.la.v0"), "add", 30 * k),
      fx(C("chambers.ra.v0"), "add", 25 * k),
      fx(C("bloodVolume"), "add", 420 * k),
    ];
    if (s.type === "idiopathic") e.push(fx(LV("edB"), "scale", 1.25), fx(C("bloodVolume"), "add", 200 * k));
    if (s.type === "amyloid") {
      e.push(
        fx("remodel.lvWall", "add", 4 * k + 2),
        fx("remodel.rvWall", "add", 2 * k + 1),
        fx(LV("v0"), "add", -4),
        // Relative apical sparing: the base fails first.
        ...reduce([1, 2, 3, 4, 5, 6], 1 - 0.45 * k),
        ...reduce([7, 8, 9, 10, 11, 12], 1 - 0.2 * k),
        fx("wallMotion.longitudinal", "min", -0.5),
      );
    }
    return e;
  },
  status: (s) => `${s.type} · ${s.severity}`,
  hallmarks: [
    {
      name: "amyloid · moderate",
      settings: {},
      // Atrial myopathy leaves little or no A wave (so E/A is often unmeasurable): check A itself.
      spec: { mitralA: [0, 0.3], decelerationTime: [60, 165], laMean: [16, 32], lvEdv: [80, 130], lvEf: [0.42, 0.62] },
    },
    { name: "idiopathic · severe", settings: { type: "idiopathic", severity: "severe" }, spec: { lvedp: [22, 45], laMean: [20, 40], raMean: [8, 22] } },
  ],
};

export const arvc: Variability = {
  id: "arvc",
  group: GROUP,
  label: "Arrhythmogenic RV cardiomyopathy",
  summary:
    "Fibro-fatty replacement of RV muscle: a dilated, weak RV with thin, bulging, dyskinetic regions in the 'triangle of dysplasia' (inflow, apex, outflow), and tricuspid regurgitation.",
  source: "simulated",
  fidelity: "approximate",
  controls: { severity: choice("Severity", SEVERITY, "moderate") },
  effects: (s) => {
    const k = bySev(s.severity, { mild: 0.5, moderate: 1, severe: 1.5 });
    return [
      fx(RV("ees"), "scale", 1 - 0.35 * k),
      fx(RV("v0"), "add", 50 * k),
      fx(C("bloodVolume"), "add", 250 * k),
      fx(C("valves.tricuspid.areaClosed"), "max", 0.15 * k),
      ...reduce([18, 20, 21], 0.6 - 0.5 * k),
      ...bulge([18, 20, 21], 4 * k),
      ...thicken([18, 19, 20, 21], -0.8),
      fx("remodel.rvResize", "set", true),
    ];
  },
  status: (s) => String(s.severity),
  hallmarks: [
    { name: "moderate", settings: {}, spec: { rvEf: [0.25, 0.42], rvEdv: [210, 300], lvEf: [0.48, 0.63] } },
    { name: "severe", settings: { severity: "severe" }, spec: { rvEf: [0.12, 0.33], raMean: [7, 18] } },
  ],
};

export const myocarditis: Variability = {
  id: "myocarditis",
  group: GROUP,
  label: "Myocarditis",
  summary:
    "Inflamed, oedematous myocardium: thicker, stiffer walls that contract poorly — globally, or in patches (typically the inferolateral wall, from the outside in).",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    extent: choice("Extent", opts({ global: "Global", regional: "Regional (inferolateral)" }), "global"),
    severity: choice("Severity", SEVERITY, "moderate"),
  },
  effects: (s) => {
    const k = bySev(s.severity, { mild: 0.5, moderate: 1, severe: 1.5 });
    const e: Effect[] = [fx(LV("edA"), "scale", 1 + 0.3 * k), fx(C("activation.lvRelaxation"), "max", 1 + 0.4 * k)];
    if (s.extent === "global") {
      e.push(fx(LV("ees"), "scale", 1 - 0.35 * k), fx("remodel.lvWall", "add", 1.5 * k), fx(RV("ees"), "scale", 1 - 0.15 * k));
    } else {
      e.push(...reduce([4, 5, 10, 11], 0.8 - 0.4 * k), ...reduce([6, 12, 15, 16], 0.9 - 0.2 * k), ...thicken([4, 5, 10, 11], 2 * k));
    }
    return e;
  },
  status: (s) => `${s.extent} · ${s.severity}`,
  hallmarks: [
    { name: "global · moderate", settings: {}, spec: { lvEf: [0.35, 0.5], lvedp: [10, 22] } },
    { name: "regional · moderate", settings: { extent: "regional" }, spec: { lvEf: [0.48, 0.6] } },
  ],
};

export const nonCompaction: Variability = {
  id: "lv-non-compaction",
  group: GROUP,
  label: "LV non-compaction",
  summary: "A deep, spongy, trabeculated inner layer over a thin compact wall, mostly apical and lateral; function may be normal or reduced.",
  source: "simulated",
  fidelity: "visual",
  controls: {
    extent: num("Trabeculation", 0.2, 1, 0.05, "", 0.8),
    function: num("Contractility", 30, 100, 5, "% of normal", 100),
  },
  effects: (s) => {
    const e = [fx("remodel.trabeculation", "max", s.extent as number), ...thicken([13, 14, 15, 16, 17, 11, 12], -1.5)];
    if ((s.function as number) < 100) e.push(fx(LV("ees"), "scale", (s.function as number) / 100));
    return e;
  },
  status: (s) => `trabeculation ${s.extent} · ${s.function} %`,
  hallmarks: [{ name: "normal function", settings: {}, spec: { lvEf: [0.52, 0.63] } }],
};

export const peripartumCardiomyopathy: Variability = {
  id: "peripartum-cardiomyopathy",
  group: GROUP,
  label: "Peripartum cardiomyopathy",
  summary: "LV systolic failure around delivery, on top of pregnancy's expanded blood volume and faster heart rate: a dilated, weak LV with high filling pressures.",
  source: "simulated",
  fidelity: "approximate",
  controls: { severity: choice("Severity", SEVERITY, "moderate") },
  effects: (s) => [
    fx(LV("ees"), "scale", bySev(s.severity, { mild: 0.65, moderate: 0.45, severe: 0.3 })),
    fx(LV("v0"), "add", bySev(s.severity, { mild: 20, moderate: 40, severe: 70 })),
    fx(C("bloodVolume"), "add", bySev(s.severity, { mild: 500, moderate: 600, severe: 700 })),
    fx(C("resistances.systemic"), "scale", 0.85),
    fx(C("valves.mitral.areaClosed"), "max", bySev(s.severity, { mild: 0.05, moderate: 0.12, severe: 0.2 })),
    fx("remodel.lvSphericity", "add", 0.15),
    fx("remodel.lvResize", "set", true),
  ],
  status: (s) => String(s.severity),
  hallmarks: [{ name: "moderate", settings: {}, spec: { lvEf: [0.22, 0.4], lvEdv: [180, 270], laMean: [14, 30] } }],
};

export const chagasCardiomyopathy: Variability = {
  id: "chagas-cardiomyopathy",
  group: GROUP,
  label: "Chagas cardiomyopathy",
  summary:
    "Chronic Trypanosoma cruzi myocarditis: a narrow-necked apical aneurysm, basal inferolateral hypokinesis, RBBB with left anterior fascicular block, and progressive global dysfunction.",
  source: "simulated",
  fidelity: "approximate",
  controls: { stage: choice("Stage", opts({ early: "Early (regional)", advanced: "Advanced (dilated)" }), "early") },
  effects: (s) => {
    const adv = s.stage === "advanced";
    const e: Effect[] = [
      ...reduce([17], -0.4),
      ...reduce([13, 14, 15, 16], 0.3),
      ...bulge([17], 9),
      ...bulge([13, 14, 15, 16], 3),
      ...thicken([17], -4),
      ...reduce([4, 5], 0.4),
      fx(C("rhythm.conduction"), "set", "rbbb"),
    ];
    if (adv) e.push(fx(LV("ees"), "scale", 0.55), fx(LV("v0"), "add", 60), fx(C("bloodVolume"), "add", 300), fx(RV("ees"), "scale", 0.75), fx("remodel.lvResize", "set", true));
    return e;
  },
  status: (s) => String(s.stage),
  hallmarks: [
    { name: "early", settings: {}, spec: { lvEf: [0.4, 0.56], qrsDuration: [115, 160] } },
    { name: "advanced", settings: { stage: "advanced" }, spec: { lvEf: [0.15, 0.35], lvEdv: [200, 320] } },
  ],
};

export const diffuseFibrosis: Variability = {
  id: "diffuse-fibrosis",
  group: GROUP,
  label: "Diffuse myocardial fibrosis",
  summary: "Interstitial collagen throughout the wall (ageing, hypertension, diabetes, storage disease): a stiffer, slower-relaxing and somewhat weaker LV.",
  source: "simulated",
  fidelity: "approximate",
  controls: { extent: num("Extent", 0, 1, 0.05, "", 0.5) },
  effects: (s) => {
    const x = s.extent as number;
    return [
      fx(LV("edB"), "scale", 1 + 0.5 * x),
      fx(LV("ees"), "scale", 1 - 0.3 * x),
      fx(C("activation.lvRelaxation"), "max", 1 + 1.2 * x),
      fx(C("bloodVolume"), "add", 300 * x),
    ];
  },
  status: (s) => `extent ${s.extent}`,
  hallmarks: [{ name: "half", settings: {}, spec: { lvEf: [0.45, 0.58], tau: [36, 60], lvedp: [10, 22] } }],
};

export const CARDIOMYOPATHY_VARIABILITIES: readonly Variability[] = [
  populationShape,
  lvGeometry,
  hypertensiveHeart,
  hypertrophicCardiomyopathy,
  dilatedCardiomyopathy,
  restrictiveCardiomyopathy,
  arvc,
  myocarditis,
  nonCompaction,
  peripartumCardiomyopathy,
  chagasCardiomyopathy,
  diffuseFibrosis,
];
