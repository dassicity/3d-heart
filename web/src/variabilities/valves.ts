/**
 * Valve lesions: stenosis and regurgitation of all four valves.
 *
 * Severity presets follow ASE/EACVI grading (orifice areas and the velocity,
 * gradient and regurgitant-fraction bands they must produce). The orifice area
 * follows severity but stays editable, so a measured value (e.g. a mitral
 * valve area from an echo report) can be entered directly.
 *
 * Course: "acute" changes only the valve; "chronic" adds the remodelling a heart
 * builds over years — concentric hypertrophy against pressure load (AS, PS),
 * dilation under volume load (AR, MR, TR, PR), atrial enlargement behind an
 * obstructed or leaking AV valve, and reactive pulmonary hypertension in MS.
 */
import type { Effect, Settings, Variability } from "./types";

type Sev = "mild" | "moderate" | "severe";
const SEVERITY = [
  { value: "mild", label: "Mild" },
  { value: "moderate", label: "Moderate" },
  { value: "severe", label: "Severe" },
] as const;
const COURSE = [
  { value: "chronic", label: "Chronic (remodelled)" },
  { value: "acute", label: "Acute" },
] as const;

const sev = (s: Settings) => s.severity as Sev;
const pick = <T>(s: Settings, table: Record<Sev, T>): T => table[sev(s)];
const chronic = (s: Settings) => s.course === "chronic";
const fx = (path: string, op: Effect["op"], value: number | boolean): Effect => ({ path, op, value });

const severity = { kind: "choice", label: "Severity", options: SEVERITY, default: "severe" } as const;
const course = { kind: "choice", label: "Course", options: COURSE, default: "chronic" } as const;
const area = (label: string, values: Record<Sev, number>, max: number) =>
  ({
    kind: "number",
    label,
    min: 0.05,
    max,
    step: 0.05,
    unit: "cm²",
    default: values.severe,
    follows: { control: "severity", values },
  }) as const;

const status = (s: Settings, areaKey: string) => `${s.severity} · ${Number(s[areaKey]).toFixed(2)} cm² · ${s.course}`;

// ---------------------------------------------------------------- aortic

export const aorticStenosis: Variability = {
  id: "aortic-stenosis",
  group: "Valves",
  label: "Aortic stenosis",
  summary: "Narrowed LV outflow: a high-velocity jet and a pressure gradient across the valve; chronic course thickens and stiffens the LV.",
  source: "simulated",
  fidelity: "full",
  controls: {
    severity,
    area: area("Valve area", { mild: 1.7, moderate: 1.2, severe: 0.8 }, 3.8),
    course,
    morphology: {
      kind: "choice",
      label: "Valve",
      options: [
        { value: "tricuspid", label: "Tricuspid, calcific" },
        { value: "bicuspid", label: "Bicuspid" },
      ],
      default: "tricuspid",
    },
    level: {
      kind: "choice",
      label: "Level",
      options: [
        { value: "valvular", label: "At the valve" },
        { value: "subvalvular", label: "Below (membrane)" },
        { value: "supravalvular", label: "Above (aortic narrowing)" },
      ],
      default: "valvular",
    },
  },
  effects: (s) => {
    const e: Effect[] = [fx("circulation.valves.aortic.areaOpen", "min", s.area as number)];
    e.push(fx("looks.aortic.level", "set", { valvular: 0, subvalvular: 1, supravalvular: 2 }[s.level as string]!));
    if (s.level === "valvular") e.push(fx("looks.aortic.thickening", "max", pick(s, { mild: 0.35, moderate: 0.65, severe: 0.9 })));
    if (s.morphology === "bicuspid") e.push(fx("looks.aortic.cusps", "set", 2), fx("looks.aortic.jetTilt", "max", 0.3));
    if (chronic(s)) {
      e.push(
        fx("circulation.chambers.lv.edA", "scale", pick(s, { mild: 1.1, moderate: 1.35, severe: 1.8 })),
        // Compensated hypertrophy: thicker muscle generates more pressure.
        fx("circulation.chambers.lv.ees", "scale", pick(s, { mild: 1.05, moderate: 1.2, severe: 1.45 })),
        fx("remodel.lvWall", "add", pick(s, { mild: 1, moderate: 2.5, severe: 4 })),
        fx("remodel.lvResize", "set", true),
        // Hypertrophy outgrows its microcirculation: coronary flow reserve falls (exertional angina).
        fx("circulation.coronary.flowReserve", "min", pick(s, { mild: 3.5, moderate: 3, severe: 2.5 })),
      );
    }
    return e;
  },
  status: (s) => status(s, "area"),
  hallmarks: [
    { name: "mild · chronic", settings: { severity: "mild" }, spec: { "aortic.peakVelocity": [2.4, 3.0], "aortic.meanGradient": [7, 20] } },
    { name: "moderate · chronic", settings: { severity: "moderate" }, spec: { "aortic.peakVelocity": [3.0, 4.0], "aortic.meanGradient": [20, 40] } },
    {
      name: "severe · chronic",
      settings: { severity: "severe" },
      spec: { "aortic.peakVelocity": [4.0, 5.5], "aortic.meanGradient": [40, 80], lvsp: [150, 230], aoSys: [95, 145] },
    },
  ],
};

export const aorticRegurgitation: Variability = {
  id: "aortic-regurgitation",
  group: "Valves",
  label: "Aortic regurgitation",
  summary: "Blood leaks back into the LV in diastole: wide pulse pressure; chronic course dilates the LV to keep forward output up.",
  source: "simulated",
  fidelity: "full",
  controls: {
    severity,
    eroa: area("Regurgitant orifice", { mild: 0.07, moderate: 0.2, severe: 0.5 }, 1.0),
    course,
  },
  effects: (s) => {
    const e: Effect[] = [fx("circulation.valves.aortic.areaClosed", "max", s.eroa as number)];
    if (chronic(s)) {
      e.push(
        fx("circulation.chambers.lv.v0", "add", pick(s, { mild: 10, moderate: 35, severe: 70 })),
        fx("circulation.bloodVolume", "add", pick(s, { mild: 0, moderate: 100, severe: 250 })),
        fx("remodel.lvWall", "add", pick(s, { mild: 0, moderate: 0.5, severe: 1 })),
        fx("remodel.lvResize", "set", true),
      );
    }
    return e;
  },
  status: (s) => status(s, "eroa"),
  hallmarks: [
    { name: "mild · chronic", settings: { severity: "mild" }, spec: { "aortic.regurgitantFraction": [0.1, 0.3] } },
    { name: "moderate · chronic", settings: { severity: "moderate" }, spec: { "aortic.regurgitantFraction": [0.3, 0.5] } },
    {
      name: "severe · chronic",
      settings: { severity: "severe" },
      spec: { "aortic.regurgitantFraction": [0.5, 0.75], pulsePressure: [55, 110], aoDia: [35, 62], lvEdv: [180, 320], effectiveCo: [3.8, 7] },
    },
    { name: "severe · acute", settings: { severity: "severe", course: "acute" }, spec: { lvedp: [16, 50], effectiveCo: [2, 4.8] } },
  ],
};

// ---------------------------------------------------------------- mitral

export const mitralStenosis: Variability = {
  id: "mitral-stenosis",
  group: "Valves",
  label: "Mitral stenosis",
  summary: "Rheumatic narrowing of LV inflow: domed, thickened leaflets, a diastolic gradient, a high-pressure dilated LA and, in the chronic course, pulmonary hypertension.",
  source: "simulated",
  fidelity: "full",
  controls: {
    severity,
    area: area("Valve area", { mild: 1.8, moderate: 1.3, severe: 0.9 }, 5.0),
    course,
  },
  effects: (s) => {
    const e: Effect[] = [
      fx("circulation.valves.mitral.areaOpen", "min", s.area as number),
      fx("looks.mitral.doming", "max", pick(s, { mild: 0.4, moderate: 0.7, severe: 1 })),
      fx("looks.mitral.thickening", "max", pick(s, { mild: 0.3, moderate: 0.6, severe: 0.9 })),
    ];
    if (chronic(s)) {
      e.push(
        fx("circulation.chambers.la.v0", "add", pick(s, { mild: 15, moderate: 35, severe: 60 })),
        fx("circulation.chambers.la.edA", "scale", pick(s, { mild: 0.9, moderate: 0.75, severe: 0.6 })),
        fx("circulation.resistances.pulmonary", "scale", pick(s, { mild: 1, moderate: 1.4, severe: 2.6 })),
        // Renal salt and water retention: the congestion that sustains flow across the narrow valve.
        fx("circulation.bloodVolume", "add", pick(s, { mild: 50, moderate: 200, severe: 450 })),
        fx("remodel.rvWall", "add", pick(s, { mild: 0, moderate: 1, severe: 2 })),
        fx("remodel.rvResize", "set", true),
      );
    }
    return e;
  },
  status: (s) => status(s, "area"),
  hallmarks: [
    { name: "mild · chronic", settings: { severity: "mild" }, spec: { "mitral.meanGradient": [1.5, 5] } },
    { name: "moderate · chronic", settings: { severity: "moderate" }, spec: { "mitral.meanGradient": [5, 10] } },
    { name: "severe · chronic", settings: { severity: "severe" }, spec: { "mitral.meanGradient": [10, 22], laMean: [15, 35], paSys: [40, 80] } },
  ],
};

const SEGMENTS = ["A1", "A2", "A3", "P1", "P2", "P3"] as const;

export const mitralRegurgitation: Variability = {
  id: "mitral-regurgitation",
  group: "Valves",
  label: "Mitral regurgitation",
  summary: "Blood leaks back into the LA in systole: a large LA pressure wave; chronic course dilates the LA and LV. Primary MR prolapses one segment and aims the jet away from it; rheumatic MR restricts the leaflets and aims it toward the posterior leaflet.",
  source: "simulated",
  fidelity: "full",
  controls: {
    severity,
    eroa: area("Regurgitant orifice", { mild: 0.12, moderate: 0.3, severe: 0.5 }, 1.2),
    course,
    mechanism: {
      kind: "choice",
      label: "Mechanism",
      options: [
        { value: "prolapse", label: "Primary · prolapse" },
        { value: "flail", label: "Primary · flail" },
        { value: "rheumatic", label: "Rheumatic (restricted leaflets)" },
        { value: "secondary", label: "Secondary (functional)" },
      ],
      default: "prolapse",
    },
    segment: {
      kind: "choice",
      label: "Segment",
      options: SEGMENTS.map((v) => ({ value: v, label: v })),
      default: "P2",
    },
  },
  effects: (s) => {
    const e: Effect[] = [fx("circulation.valves.mitral.areaClosed", "max", s.eroa as number)];
    if (s.mechanism === "rheumatic") {
      // Scarred, restricted leaflets (Carpentier IIIa): the jet runs toward the restricted posterior leaflet.
      e.push(fx("looks.mitral.thickening", "max", 0.5), fx("looks.mitral.jetTilt", "max", 0.3), fx("looks.mitral.jetToward", "set", 1));
    } else if (s.mechanism !== "secondary") {
      const seg = s.segment as (typeof SEGMENTS)[number];
      const leaflet = seg.startsWith("A") ? 0 : 1; // 0 anterior, 1 posterior
      e.push(
        fx("looks.mitral.prolapseLeaflet", "set", leaflet),
        fx("looks.mitral.prolapseSegment", "set", Number(seg[1]) - 1),
        fx("looks.mitral.prolapseDepth", "max", s.mechanism === "flail" ? 1 : 0.5),
        // The jet runs away from the diseased leaflet, along the healthy one.
        fx("looks.mitral.jetTilt", "max", 0.55),
        fx("looks.mitral.jetToward", "set", 1 - leaflet),
      );
    }
    if (chronic(s)) {
      e.push(
        fx("circulation.chambers.la.v0", "add", pick(s, { mild: 10, moderate: 30, severe: 55 })),
        fx("circulation.chambers.lv.v0", "add", pick(s, { mild: 5, moderate: 20, severe: 45 })),
        fx("circulation.bloodVolume", "add", pick(s, { mild: 0, moderate: 100, severe: 200 })),
        fx("remodel.lvResize", "set", true),
      );
    }
    return e;
  },
  status: (s) => `${status(s, "eroa")} · ${s.mechanism === "prolapse" || s.mechanism === "flail" ? `${s.mechanism} ${s.segment}` : s.mechanism}`,
  hallmarks: [
    { name: "mild · chronic", settings: { severity: "mild" }, spec: { "mitral.regurgitantFraction": [0.1, 0.3] } },
    { name: "moderate · chronic", settings: { severity: "moderate" }, spec: { "mitral.regurgitantFraction": [0.3, 0.5] } },
    {
      name: "severe · chronic",
      settings: { severity: "severe" },
      spec: { "mitral.regurgitantFraction": [0.5, 0.75], laMean: [10, 28], lvEdv: [170, 300], lvEf: [0.55, 0.8] },
    },
    // Acute MR's signature: the LA v-wave at least doubles (healthy peak ≈ 9.5 mmHg) and
    // forward output falls. The model reproduces the direction but underestimates the
    // absolute LA pressure (no sympathetic reflex; lumped pulmonary veins) — FINDINGS.md.
    { name: "severe · acute", settings: { severity: "severe", course: "acute" }, spec: { laPeak: [18, 80], effectiveCo: [2, 4.8] } },
  ],
};

// ---------------------------------------------------------------- right-sided

export const tricuspidStenosis: Variability = {
  id: "tricuspid-stenosis",
  group: "Valves",
  label: "Tricuspid stenosis",
  summary: "Rheumatic narrowing of RV inflow: a diastolic gradient and a high-pressure, enlarged RA.",
  source: "simulated",
  fidelity: "full",
  controls: {
    severity,
    area: area("Valve area", { mild: 2.0, moderate: 1.4, severe: 0.9 }, 6.0),
    course,
  },
  effects: (s) => {
    const e: Effect[] = [
      fx("circulation.valves.tricuspid.areaOpen", "min", s.area as number),
      fx("looks.tricuspid.doming", "max", pick(s, { mild: 0.3, moderate: 0.6, severe: 0.9 })),
      fx("looks.tricuspid.thickening", "max", pick(s, { mild: 0.3, moderate: 0.6, severe: 0.9 })),
    ];
    if (chronic(s)) {
      e.push(
        fx("circulation.chambers.ra.v0", "add", pick(s, { mild: 10, moderate: 25, severe: 45 })),
        fx("circulation.chambers.ra.edA", "scale", pick(s, { mild: 0.9, moderate: 0.8, severe: 0.7 })),
        fx("circulation.bloodVolume", "add", pick(s, { mild: 50, moderate: 200, severe: 400 })),
      );
    }
    return e;
  },
  status: (s) => status(s, "area"),
  hallmarks: [{ name: "severe · chronic", settings: { severity: "severe" }, spec: { "tricuspid.meanGradient": [4, 12], raMean: [8, 22] } }],
};

export const tricuspidRegurgitation: Variability = {
  id: "tricuspid-regurgitation",
  group: "Valves",
  label: "Tricuspid regurgitation",
  summary: "Blood leaks back into the RA in systole; chronic course dilates the RA and RV.",
  source: "simulated",
  fidelity: "full",
  controls: {
    severity,
    eroa: area("Regurgitant orifice", { mild: 0.2, moderate: 0.45, severe: 0.8 }, 1.5),
    course,
  },
  effects: (s) => {
    const e: Effect[] = [fx("circulation.valves.tricuspid.areaClosed", "max", s.eroa as number)];
    if (chronic(s)) {
      e.push(
        fx("circulation.chambers.ra.v0", "add", pick(s, { mild: 10, moderate: 30, severe: 60 })),
        fx("circulation.chambers.rv.v0", "add", pick(s, { mild: 5, moderate: 20, severe: 40 })),
        fx("circulation.bloodVolume", "add", pick(s, { mild: 0, moderate: 200, severe: 650 })),
        fx("remodel.rvResize", "set", true),
      );
    }
    return e;
  },
  status: (s) => status(s, "eroa"),
  // ASE grades TR by regurgitant volume: mild < 30, moderate 30–44, severe ≥ 45 mL.
  hallmarks: [
    { name: "mild · chronic", settings: { severity: "mild" }, spec: { "tricuspid.regurgitantVolume": [5, 30] } },
    { name: "moderate · chronic", settings: { severity: "moderate" }, spec: { "tricuspid.regurgitantVolume": [30, 45] } },
    { name: "severe · chronic", settings: { severity: "severe" }, spec: { "tricuspid.regurgitantVolume": [45, 120], raMean: [7, 20] } },
  ],
};

export const pulmonaryStenosis: Variability = {
  id: "pulmonary-stenosis",
  group: "Valves",
  label: "Pulmonary stenosis",
  summary: "Narrowed RV outflow (usually a congenital domed valve): a high-velocity jet and high RV pressure; chronic course thickens the RV.",
  source: "simulated",
  fidelity: "full",
  controls: {
    severity,
    area: area("Valve area", { mild: 1.1, moderate: 0.75, severe: 0.5 }, 5.5),
    course,
  },
  effects: (s) => {
    const e: Effect[] = [
      fx("circulation.valves.pulmonary.areaOpen", "min", s.area as number),
      fx("looks.pulmonary.doming", "max", 0.8),
      fx("looks.pulmonary.thickening", "max", pick(s, { mild: 0.2, moderate: 0.35, severe: 0.5 })),
    ];
    if (chronic(s)) {
      e.push(
        fx("circulation.chambers.rv.ees", "scale", pick(s, { mild: 1.2, moderate: 1.6, severe: 2.5 })),
        fx("circulation.chambers.rv.edA", "scale", pick(s, { mild: 1.2, moderate: 1.6, severe: 2.2 })),
        fx("remodel.rvWall", "add", pick(s, { mild: 1, moderate: 2.5, severe: 4 })),
        fx("remodel.rvResize", "set", true),
      );
    }
    return e;
  },
  status: (s) => status(s, "area"),
  hallmarks: [
    { name: "mild · chronic", settings: { severity: "mild" }, spec: { "pulmonary.peakVelocity": [2.0, 3.0] } },
    { name: "moderate · chronic", settings: { severity: "moderate" }, spec: { "pulmonary.peakVelocity": [3.0, 4.0] } },
    { name: "severe · chronic", settings: { severity: "severe" }, spec: { "pulmonary.peakVelocity": [4.0, 6.0], rvsp: [60, 130] } },
  ],
};

export const pulmonaryRegurgitation: Variability = {
  id: "pulmonary-regurgitation",
  group: "Valves",
  label: "Pulmonary regurgitation",
  summary: "Blood leaks back into the RV in diastole; chronic course dilates the RV.",
  source: "simulated",
  fidelity: "full",
  controls: {
    severity,
    eroa: area("Regurgitant orifice", { mild: 0.15, moderate: 0.4, severe: 1.0 }, 2.0),
    course,
  },
  effects: (s) => {
    const e: Effect[] = [fx("circulation.valves.pulmonary.areaClosed", "max", s.eroa as number)];
    if (chronic(s)) {
      e.push(
        fx("circulation.chambers.rv.v0", "add", pick(s, { mild: 5, moderate: 25, severe: 50 })),
        fx("remodel.rvResize", "set", true),
      );
    }
    return e;
  },
  status: (s) => status(s, "eroa"),
  hallmarks: [
    { name: "mild · chronic", settings: { severity: "mild" }, spec: { "pulmonary.regurgitantFraction": [0.05, 0.2] } },
    { name: "moderate · chronic", settings: { severity: "moderate" }, spec: { "pulmonary.regurgitantFraction": [0.2, 0.4] } },
    { name: "severe · chronic", settings: { severity: "severe" }, spec: { "pulmonary.regurgitantFraction": [0.4, 0.75] } },
  ],
};

export const VALVE_VARIABILITIES: Variability[] = [
  aorticStenosis,
  aorticRegurgitation,
  mitralStenosis,
  mitralRegurgitation,
  tricuspidStenosis,
  tricuspidRegurgitation,
  pulmonaryStenosis,
  pulmonaryRegurgitation,
];
