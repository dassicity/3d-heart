/**
 * The aorta and vessels, and coronary perfusion.
 *
 * Arterial load is resistance (mean pressure), compliance (pulse pressure) and
 * wave reflection (a late systolic boost). Venous capacity sets how much blood
 * is stressed. Coronary disease acts through supply and demand: a stenosis
 * limits a territory's maximal flow, and that territory stops contracting only
 * when demand (rate × pressure, wall stress) outruns it — at rest for a
 * critical lesion, on exertion for a significant one.
 */
import type { Effect, Variability } from "./types";

const fx = (path: string, op: Effect["op"], value: number | boolean | string): Effect => ({ path, op, value });
const choice = (label: string, options: readonly { value: string; label: string }[], def: string) => ({ kind: "choice", label, options, default: def }) as const;
const num = (label: string, min: number, max: number, step: number, unit: string, def: number) =>
  ({ kind: "number", label, min, max, step, unit, default: def }) as const;
const opts = (pairs: Record<string, string>) => Object.entries(pairs).map(([value, label]) => ({ value, label }));
const C = (path: string) => `circulation.${path}`;

const VESSELS = "Aorta & vessels";
const CORONARY = "Coronary perfusion";

export const systemicResistance: Variability = {
  id: "systemic-vascular-resistance",
  group: VESSELS,
  label: "Systemic vascular resistance",
  summary: "Arteriolar tone: high resistance raises mean pressure and LV afterload (hypertension); low resistance lowers it (vasodilation).",
  source: "simulated",
  fidelity: "full",
  controls: { resistance: num("Resistance", 40, 250, 5, "% of normal", 150) },
  effects: (s) => [fx(C("resistances.systemic"), "scale", (s.resistance as number) / 100)],
  status: (s) => `${s.resistance} %`,
  hallmarks: [
    { name: "150 %", settings: {}, spec: { aoMean: [115, 140], svr: [22, 30] } },
    { name: "60 %", settings: { resistance: 60 }, spec: { aoMean: [60, 80] } },
  ],
};

export const aorticStiffness: Variability = {
  id: "aortic-stiffness",
  group: VESSELS,
  label: "Aortic stiffness",
  summary: "Stiff large arteries (age, hypertension, diabetes) store less of each stroke: systolic pressure rises, diastolic falls — a wide pulse pressure.",
  source: "simulated",
  fidelity: "full",
  controls: { compliance: num("Compliance", 20, 150, 5, "% of normal", 45) },
  effects: (s) => [fx(C("vessels.aorta.compliance"), "scale", (s.compliance as number) / 100), fx(C("vessels.sysArt.compliance"), "scale", 0.5 + (s.compliance as number) / 200)],
  status: (s) => `${s.compliance} %`,
  hallmarks: [{ name: "45 %", settings: {}, spec: { pulsePressure: [52, 85], aoSys: [122, 150] } }],
};

export const waveReflection: Variability = {
  id: "wave-reflection",
  group: VESSELS,
  label: "Wave reflection",
  summary: "The pressure wave reflects back from the periphery; in stiff arteries it returns early, in late systole, boosting systolic pressure and LV load.",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    reflection: num("Reflection coefficient", 0.1, 0.8, 0.05, "", 0.5),
    timing: num("Return time", 60, 220, 5, "ms", 110),
  },
  effects: (s) => [fx(C("aorta.reflection"), "set", s.reflection as number), fx(C("aorta.reflectionDelay"), "set", (s.timing as number) / 1000)],
  status: (s) => `Γ ${s.reflection} · ${s.timing} ms`,
  hallmarks: [{ name: "early, strong", settings: {}, spec: { aoSys: [119, 140], lvsp: [115, 145] } }],
};

export const aorticRoot: Variability = {
  id: "aortic-root-dilation",
  group: VESSELS,
  label: "Aortic root size",
  summary: "A larger or smaller aortic root than the template's. An enlarged root (Marfan syndrome, bicuspid aortopathy, hypertension) pulls the cusps apart: central aortic regurgitation grows with the diameter.",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    extra: num("Root diameter change", -10, 35, 1, "mm", 18),
    cause: choice("Cause", opts({ marfan: "Marfan syndrome", other: "Other" }), "marfan"),
  },
  effects: (s) => {
    const d = s.extra as number;
    const leak = d < 8 ? 0 : 0.012 * (d - 8);
    const e = [fx("structures.aorticRoot", "set", d)];
    if (leak > 0) e.push(fx(C("valves.aortic.areaClosed"), "max", leak));
    // Marfan: myxomatous mitral prolapse as well.
    if (s.cause === "marfan") e.push(fx("looks.mitral.prolapseLeaflet", "set", 1), fx("looks.mitral.prolapseDepth", "max", 0.35), fx(C("valves.mitral.areaClosed"), "max", 0.06));
    return e;
  },
  status: (s) => `${Number(s.extra) > 0 ? "+" : ""}${s.extra} mm · ${s.cause}`,
  hallmarks: [{ name: "+18 mm, Marfan", settings: {}, spec: { "aortic.regurgitantFraction": [0.08, 0.35] } }],
};

export const coarctation: Variability = {
  id: "coarctation",
  group: VESSELS,
  label: "Coarctation of the aorta",
  summary: "A narrowing just beyond the left subclavian artery: high pressure in the arms and head, low delayed pressure in the legs, and a hypertrophied LV.",
  source: "simulated",
  fidelity: "approximate",
  controls: { severity: choice("Severity", opts({ mild: "Mild", moderate: "Moderate", severe: "Severe" }), "moderate") },
  effects: (s) => {
    const k = { mild: 0, moderate: 1, severe: 2 }[s.severity as "mild"]!;
    return [fx(C("aorta.coarctation"), "set", [1.2, 0.65, 0.35][k]), fx("remodel.lvWall", "add", [1, 2, 3][k]), fx(C("chambers.lv.ees"), "scale", [1.05, 1.12, 1.2][k])];
  },
  status: (s) => String(s.severity),
  hallmarks: [
    { name: "mild", settings: { severity: "mild" }, spec: { armLegGradient: [6, 25] } },
    { name: "moderate", settings: {}, spec: { armLegGradient: [20, 55], aoSys: [130, 180] } },
    { name: "severe", settings: { severity: "severe" }, spec: { armLegGradient: [45, 110], legSys: [60, 105] } },
  ],
};

export const aorticDissection: Variability = {
  id: "aortic-dissection",
  group: VESSELS,
  label: "Aortic dissection",
  summary:
    "A tear in the aortic intima lets blood split the wall into true and false lumens. Type A (from the root) can distort the valve (acute aortic regurgitation) and bleed into the pericardium; type B starts beyond the arch.",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    type: choice("Type", opts({ a: "Type A (ascending)", b: "Type B (descending)" }), "a"),
    tamponade: choice("Haemopericardium", opts({ no: "No", yes: "Yes" }), "no"),
  },
  effects: (s) => {
    const a = s.type === "a";
    const e: Effect[] = [fx("structures.dissection", "set", a ? 1 : 2), fx(C("vessels.aorta.compliance"), "scale", 0.8)];
    if (a) e.push(fx(C("valves.aortic.areaClosed"), "max", 0.25));
    else e.push(fx(C("resistances.systemic"), "scale", 1.2));
    if (a && s.tamponade === "yes") {
      e.push(
        fx(C("pericardium.effusion"), "max", 200),
        fx(C("pericardium.volume"), "set", 420),
        fx(C("pericardium.stiffness"), "set", 40),
        fx("structures.haemopericardium", "set", true),
        fx(C("autonomic.baroreflex"), "max", 1),
      );
    }
    return e;
  },
  status: (s) => `type ${String(s.type).toUpperCase()}${s.tamponade === "yes" ? " · haemopericardium" : ""}`,
  hallmarks: [
    { name: "type A", settings: {}, spec: { "aortic.regurgitantFraction": [0.2, 0.6], aoDia: [35, 65] } },
    { name: "type B", settings: { type: "b" }, spec: { aoSys: [120, 150] } },
  ],
};

export const venousCapacitance: Variability = {
  id: "venous-capacitance",
  group: VESSELS,
  label: "Venous capacitance",
  summary: "How much blood the veins hold at low pressure: more capacity (venodilation) lowers preload; less (venoconstriction) raises it.",
  source: "simulated",
  fidelity: "full",
  controls: { capacity: num("Unstressed volume change", -600, 800, 50, "mL", 400) },
  // Scaled like a volume change (see wholeBody.ts): the model's stressed volume is about half a real adult's.
  effects: (s) => [fx(C("vessels.sysVen.vUnstressed"), "add", 0.5 * (s.capacity as number))],
  status: (s) => `${Number(s.capacity) > 0 ? "+" : ""}${s.capacity} mL`,
  hallmarks: [{ name: "+400 mL (venodilation)", settings: {}, spec: { lvEdv: [100, 132], raMean: [0.5, 2.1] } }],
};

// ---------------------------------------------------------------- coronaries

const pct = (label: string, def: number) => num(label, 0, 99, 1, "% diameter", def);

export const coronaryStenosis: Variability = {
  id: "coronary-stenosis",
  group: CORONARY,
  label: "Coronary artery stenosis",
  summary:
    "Narrowing of the LAD, circumflex or right coronary artery (dominance decides who feeds the inferior wall). A stenosis caps its territory's maximal flow; the territory becomes ischaemic only when demand outruns that cap — at rest for a critical lesion, with exertion or tachycardia for a significant one.",
  source: "simulated",
  fidelity: "approximate",
  controls: {
    lad: pct("LAD", 95),
    lcx: pct("Circumflex", 0),
    rca: pct("Right coronary", 0),
    dominance: choice("Dominance", opts({ right: "Right (85 %)", left: "Left", co: "Co-dominant" }), "right"),
  },
  effects: (s) => [
    fx(C("coronary.lad"), "max", (s.lad as number) / 100),
    fx(C("coronary.lcx"), "max", (s.lcx as number) / 100),
    fx(C("coronary.rca"), "max", (s.rca as number) / 100),
    fx(C("coronary.dominance"), "set", s.dominance as string),
  ],
  status: (s) => `LAD ${s.lad} · LCx ${s.lcx} · RCA ${s.rca} %`,
  hallmarks: [
    { name: "critical LAD (95 %) at rest", settings: {}, spec: { ischaemia: [0.15, 0.5], lvEf: [0.38, 0.54] } },
    { name: "significant LAD (75 %) at rest", settings: { lad: 75 }, spec: { ischaemia: [0, 0.01], lvEf: [0.55, 0.62] } },
  ],
};

export const microvascularDysfunction: Variability = {
  id: "microvascular-dysfunction",
  group: CORONARY,
  label: "Coronary microvascular dysfunction",
  summary: "The small coronary vessels cannot dilate (diabetes, hypertrophy, syndrome X): flow reserve falls everywhere, so demand can outrun supply diffusely even with open arteries.",
  source: "simulated",
  fidelity: "approximate",
  controls: { reserve: num("Flow reserve", 1, 4, 0.1, "×", 1.8) },
  effects: (s) => [fx(C("coronary.flowReserve"), "min", s.reserve as number)],
  status: (s) => `reserve ×${s.reserve}`,
  hallmarks: [{ name: "reserve 1.8 at rest", settings: {}, spec: { ischaemia: [0, 0.01] } }],
};

export const VESSEL_VARIABILITIES: readonly Variability[] = [systemicResistance, aorticStiffness, waveReflection, aorticRoot, coarctation, aorticDissection, venousCapacitance];
export const CORONARY_VARIABILITIES: readonly Variability[] = [coronaryStenosis, microvascularDysfunction];
