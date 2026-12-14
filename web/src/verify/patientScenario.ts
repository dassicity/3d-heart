/**
 * A patient's simulated conditions, built from their record by stated rules.
 *
 * Every setting carries its basis:
 *   data     read from a named field by a stated rule
 *   assumed  not in the record; the rule's default (e.g. a drug's dose)
 *   tuned    set so that one named measurement matches; that measurement is
 *            then a calibration target, not a check
 *
 * Nothing here looks at the measurements the simulation is checked against,
 * except through a setting marked `tuned`.
 *
 * Verification only: nothing in the app imports this.
 */
import { autonomicEffect } from "../sim/circulation";
import { compose } from "../variabilities/compose";
import { byId } from "../variabilities/registry";
import { resolveSettings, type Settings } from "../variabilities/types";
import { list, num, text, type PatientRecord } from "./record";

export type Basis = "data" | "assumed" | "tuned";

export interface SettingNote {
  /** Variability id, or "—" for a choice not to add one. */
  condition: string;
  setting: string;
  basis: Basis;
  why: string;
  /** Record fields the setting was read from (data) or tuned to (tuned). */
  fields: string[];
}

/** The healthy template's own readings, taken the same way (the rules set the patient's differences from them). */
export interface TemplateReadings {
  ivsd: number;
  pwtd: number;
  aorticRoot: number;
}

export interface PatientScenario {
  conditions: Record<string, Settings>;
  notes: SettingNote[];
  /** The sinus rate setting, when it is set from the record (sinus rhythm with a measured pulse). */
  heartRate?: number;
}

/** Valve grade fields and the variability each sets. */
const LESIONS = [
  { field: "msGrade", id: "mitral-stenosis", area: "mva" },
  { field: "mrGrade", id: "mitral-regurgitation" },
  { field: "asGrade", id: "aortic-stenosis", area: "ava" },
  { field: "arGrade", id: "aortic-regurgitation" },
  { field: "tsGrade", id: "tricuspid-stenosis" },
  { field: "trGrade", id: "tricuspid-regurgitation" },
  { field: "psGrade", id: "pulmonary-stenosis" },
  { field: "prGrade", id: "pulmonary-regurgitation" },
] as const;

/**
 * Medications (as written in the workbook, in many spellings) and what each maps to:
 * a drug variability, the arterial-vasodilator rule (`ARTERIAL`), or nothing (null).
 * Order matters: "non-DHP CCB" is checked before "DHP CCB".
 */
const ARTERIAL = "arterial-vasodilator";
const DRUGS: { match: RegExp; id: string | null; why: string }[] = [
  { match: /non-?dhp ccb|verapamil|diltiazem/i, id: "calcium-channel-blocker", why: "rate-controlling calcium-channel blocker" },
  { match: /diuretic|furosemide|frusemide|torsemide|spironolactone|lasix/i, id: "diuretic", why: "diuretic" },
  { match: /beta|bisoprolol|metoprolol|carvedilol|atenolol|propranolol/i, id: "beta-blocker", why: "β-blocker" },
  { match: /digoxin|glycoside/i, id: "digoxin", why: "digoxin (cardiac glycoside)" },
  { match: /nitrate|isosorbide|nitroglycerin/i, id: "vasodilator", why: "nitrate" },
  { match: /\bacei\b|ace inhibitor|\barbs?\b|\barnis?\b|angiotensin|neprily|sacubitril|sacutan|vymada|\bdhp ccb\b|amlodipine|nifedipine/i, id: ARTERIAL, why: "arterial vasodilator (ACE inhibitor, ARB, ARNI or dihydropyridine CCB)" },
  { match: /doac|apixaban|rivaroxaban|dabigatran|warfarin|acenocoumarol|ant[io]coag/i, id: null, why: "anticoagulant: no haemodynamic effect" },
  { match: /antiplatelet|platelet|aspirin|ecosprin|clopidogrel|antifibrinolytic/i, id: null, why: "clotting-related medicine: no haemodynamic effect" },
  { match: /antibiotic|penic+i?l+in|penidure|benzathine/i, id: null, why: "antibiotic (rheumatic fever prophylaxis): no haemodynamic effect" },
  { match: /\bppi|proton|proto pump|omeprazole|esomeprazole|pantoprazole|pantocid|pantop|nexpro|antacid/i, id: null, why: "stomach-acid medicine: no haemodynamic effect" },
  { match: /statin|atorva|hmg-coa/i, id: null, why: "statin: no haemodynamic effect" },
  { match: /sglt-?2|sgl2|dapa|biguanide|metformin|gl[yi]comet|gylcomet|anti ?diabetic|insulin|glim[ei]p[ei]ride|voglibose|dpp-?4/i, id: null, why: "diabetes medicine: not modelled (an SGLT2 inhibitor's mild diuretic effect included)" },
  { match: /thyro|throid|levothyroxine|eltroxin/i, id: null, why: "thyroid hormone replacement: no haemodynamic effect at a corrected dose" },
  { match: /haematinic|hematinic|antiamenic|anaemic|iron|folic|calcium supplement|analgesic|nsaid/i, id: null, why: "supplement or painkiller: no haemodynamic effect" },
];

/** Plausible ranges: values outside them are treated as entry errors and not used. */
const PLAUSIBLE = { height: [130, 210], weight: [30, 200], pulse: [35, 180] } as const;
const plausible = (x: number | undefined, [lo, hi]: readonly [number, number]) => x !== undefined && x >= lo && x <= hi;

/** Pulmonary hypertension severity noted in the diagnoses or the echo remarks. */
function pulmonaryHypertension(r: PatientRecord): "mild" | "moderate" | "severe" | undefined {
  const texts = [...list(r, "diagnoses"), text(r, "echoRemarks") ?? ""];
  for (const t of texts) {
    const m = /\b(mild|moderate|severe)\s+(?:PAH|pulmonary (?:arterial )?hypertension)/i.exec(t);
    if (m) return m[1].toLowerCase() as "mild" | "moderate" | "severe";
  }
  return undefined;
}

/** Atrial fibrillation: no P wave, PR interval or P axis on the ECG sheet (blank or recorded as 0), or AF among the recorded conditions. */
function inAtrialFibrillation(r: PatientRecord): boolean {
  const ecg = r.workbook.ECG?.[0];
  const absent = (k: string) => ecg !== undefined && (!(k in ecg) || Number(ecg[k]) === 0);
  const noP = ecg !== undefined && absent("PR Interval (ms)") && absent("P Wave Duration (ms)") && absent("P Wave Axis (°)");
  return noP || list(r, "conditions").some((c) => /atrial fibrillation/i.test(c));
}

const grade = (g: string | undefined): "mild" | "moderate" | "severe" | null => {
  const s = g?.trim().toLowerCase();
  return s === "mild" || s === "moderate" || s === "severe" ? s : null;
};

/** A setting solved so that one measurement matches (see calibrate.ts). */
export interface TunedSetting {
  condition: string;
  settings: Settings;
  setting: string;
  why: string;
  fields: string[];
  /** data: measured anatomy drawn at its size; tuned: physiology set by a measurement. */
  basis: "data" | "tuned";
}

export function patientScenario(r: PatientRecord, template: TemplateReadings, tuned: readonly TunedSetting[] = []): PatientScenario {
  const conditions: Record<string, Settings> = {};
  const notes: SettingNote[] = [];
  const set = (condition: string, settings: Settings, setting: string, basis: Basis, why: string, fields: string[] = []) => {
    conditions[condition] = { ...conditions[condition], ...settings };
    notes.push({ condition, setting, basis, why, fields });
  };
  const rheumatic = list(r, "diagnoses").some((d) => /\bRHD\b|rheumatic/i.test(d));

  // Body size (entry errors such as a 34 cm height are left out).
  const sex = text(r, "sex"), height = num(r, "height"), weight = num(r, "weight");
  if (sex && plausible(height, PLAUSIBLE.height) && plausible(weight, PLAUSIBLE.weight)) {
    set("body-size", { sex: sex.toLowerCase(), height: height!, weight: weight! }, `${sex.toLowerCase()}, ${height} cm, ${weight} kg`, "data", "sex, height and weight", ["sex", "height", "weight"]);
  } else if (height !== undefined || weight !== undefined) {
    notes.push({ condition: "body-size", setting: "template size", basis: "assumed", why: `height ${height ?? "–"} cm or weight ${weight ?? "–"} kg implausible: treated as an entry error`, fields: ["height", "weight"] });
  }

  // Valves: each graded lesion at its grade; chronic when rheumatic.
  for (const lesion of LESIONS) {
    const raw = text(r, lesion.field);
    const g = grade(raw);
    if (!g) {
      if (raw && !/^none$/i.test(raw.trim())) notes.push({ condition: lesion.id, setting: "absent", basis: "assumed", why: `graded "${raw}", below mild: not added`, fields: [lesion.field] });
      continue;
    }
    const v = byId(lesion.id);
    const s: Settings = { severity: g };
    let setting = g;
    const fields: string[] = [lesion.field];
    if ("area" in lesion) {
      const a = num(r, lesion.area);
      if (a !== undefined) {
        s.area = a;
        setting += `, area ${a} cm²`;
        fields.push(lesion.area);
      }
    }
    if ("course" in v.controls && rheumatic) {
      s.course = "chronic";
      setting += ", chronic";
      fields.push("diagnoses");
    }
    if ("mechanism" in v.controls && rheumatic) {
      s.mechanism = "rheumatic";
      setting += ", rheumatic";
    }
    if (lesion.id === "aortic-stenosis" && list(r, "conditions").some((c) => /bicuspid/i.test(c))) {
      s.morphology = "bicuspid";
      setting += ", bicuspid";
      fields.push("conditions");
    }
    const extra = "area" in s ? "; the measured area replaces the grade's standard area" : "; the grade's standard orifice";
    set(lesion.id, s, setting, "data", `graded ${g}${rheumatic ? " in rheumatic heart disease" : ""}${extra}`, fields);
  }

  // Medications.
  const meds = list(r, "medications");
  for (const med of meds) {
    const d = DRUGS.find((x) => x.match.test(med));
    if (!d) {
      notes.push({ condition: "—", setting: med, basis: "assumed", why: "not recognised: not modelled", fields: ["medications"] });
    } else if (d.id === null) {
      notes.push({ condition: "—", setting: med, basis: "data", why: `${d.why}; not modelled`, fields: ["medications"] });
    } else if (d.id === ARTERIAL) {
      // The model has no ACE inhibitor or ARB: their effect, a modest fall in arterial tone, as a lower SVR.
      set("systemic-vascular-resistance", { resistance: 90 }, `${med}: SVR 90 % of normal`, "assumed", `${d.why}; the model has no such drug, so its arterial relaxation is set as a lower vascular resistance`, ["medications"]);
    } else {
      set(d.id, { dose: "standard" }, `${med}, standard dose`, "assumed", `${d.why} on the record; the dose is not recorded`, ["medications"]);
    }
  }
  if (list(r, "conditions").some((c) => /hypertension/i.test(c))) {
    notes.push({ condition: "—", setting: "no hypertensive heart condition", basis: "assumed", why: "recorded hypertension, presumably treated: its measured blood pressure is a check, not an input", fields: ["conditions"] });
  }

  // LV walls and aortic root: drawn at the measured size (differences from the template's own reading).
  const ivsd = num(r, "ivsd"), pwtd = num(r, "pwtd"), lvWall = num(r, "lvWall");
  if (ivsd === undefined && lvWall !== undefined) {
    // The workbook's single wall value is the posterior wall (Data.md C-5); the septum is not recorded.
    const freeWall = Math.max(-3, round1(lvWall - template.pwtd));
    set(
      "lv-geometry",
      { septum: 0, freeWall, size: 0, sphericity: 0 },
      `free wall ${signed(freeWall)} mm (septum as the template's)`,
      "data",
      `LV wall thickness ${lvWall} mm (the posterior wall) against the template's ${template.pwtd.toFixed(1)} mm; the septum is not recorded; cavity size left to the circulation`,
      ["lvWall"],
    );
  }
  if (ivsd !== undefined && pwtd !== undefined) {
    const septum = Math.max(-3, round1(ivsd - template.ivsd));
    const freeWall = Math.max(-3, round1(pwtd - template.pwtd));
    set(
      "lv-geometry",
      { septum, freeWall, size: 0, sphericity: 0 },
      `septum ${signed(septum)} mm, free wall ${signed(freeWall)} mm`,
      "data",
      `IVSd ${ivsd} and PWTd ${pwtd} mm against the template's ${template.ivsd.toFixed(1)} and ${template.pwtd.toFixed(1)} mm; cavity size left to the circulation`,
      ["ivsd", "pwtd"],
    );
  }
  const root = num(r, "aorticRoot");
  if (root !== undefined) {
    const extra = Math.round(root - template.aorticRoot);
    set("aortic-root-dilation", { extra, cause: "other" }, `${signed(extra)} mm`, "data", `root ${root} mm against the template's ${template.aorticRoot.toFixed(1)} mm`, ["aorticRoot"]);
  }

  // Pulmonary hypertension. In mitral stenosis it is post-capillary (the high LA pressure)
  // plus a reactive rise in PVR, which chronic MS models; the PAH condition (a primary
  // arteriopathy, PVR ×3.5–11) is not added on top. The RV's adaptation to chronic pressure
  // overload is taken from the recorded severity, as the PAH condition sets it.
  const ph = pulmonaryHypertension(r);
  const leftLesion = ["mitral-stenosis", "mitral-regurgitation", "aortic-stenosis", "aortic-regurgitation"].some((id) => conditions[id]);
  if (ph && !leftLesion) {
    // With no left-sided valve disease to explain it, the recorded PAH is taken at its word: a disease of the lung arteries.
    set("pah", { severity: ph }, ph, "data", `${ph} pulmonary hypertension recorded, with no left-sided valve disease to cause it`, ["diagnoses", "echoRemarks"]);
  } else if (ph) {
    const contractility = { mild: 150, moderate: 210, severe: 260 }[ph];
    set(
      "rv-function",
      { severity: "hyperdynamic", contractility, course: "chronic" },
      `contractility ${contractility} %`,
      "data",
      `${ph} pulmonary hypertension recorded: the RV adapted to chronic pressure overload as the PAH condition adapts it (elastance ×${contractility / 100})`,
      ["diagnoses", "echoRemarks"],
    );
    if (conditions["mitral-stenosis"]) {
      notes.push({
        condition: "—",
        setting: "no PAH condition",
        basis: "assumed",
        why: "in mitral stenosis the recorded PAH is taken as the stenosis's own pulmonary hypertension (high LA pressure and reactive PVR), not a primary arteriopathy",
        fields: ["diagnoses"],
      });
    }
  }

  // Solved settings, each named with the measurement it was set by. A solved size replaces
  // the closed-form rule's note for the same measurement.
  for (const t of tuned) {
    for (let i = notes.length - 1; i >= 0; i--) {
      if (notes[i].condition === t.condition && notes[i].fields.some((f) => t.fields.includes(f))) notes.splice(i, 1);
    }
    set(t.condition, t.settings, t.setting, t.basis, t.why, t.fields);
  }

  // Rhythm, last. The model's AF rate is the untreated rate, slowed by AV-nodal drugs and
  // autonomic tone, and its sinus rate is likewise slowed or quickened by drugs and tone: set
  // each so that the treated rate is the measured pulse.
  const hr = num(r, "heartRate");
  const af = inAtrialFibrillation(r);
  let heartRate: number | undefined;
  const effect = () => autonomicEffect(compose(Object.entries(conditions).map(([id, s]) => ({ variability: byId(id), settings: resolveSettings(byId(id), s) }))).scenario.circulation, 0);
  if (!af && plausible(hr, PLAUSIBLE.pulse)) {
    heartRate = Math.round(hr! / effect().chronotropy);
    notes.push({
      condition: "—",
      setting: `sinus rate ${heartRate} bpm → ${hr} bpm with drugs and tone`,
      basis: "data",
      why: "sinus rhythm (P waves on the ECG); the measured pulse",
      fields: ["heartRate"],
    });
  }
  if (af && plausible(hr, PLAUSIBLE.pulse)) {
    const dromotropy = effect().dromotropy;
    const rate = Math.round(hr! * dromotropy);
    const anticoagulated = meds.some((m) => /doac|anticoag|warfarin/i.test(m));
    set(
      "atrial-fibrillation",
      { rate },
      `untreated rate ${rate} bpm → ${hr} bpm with AV-nodal drugs and tone`,
      "data",
      `no P wave, PR interval or P axis on the 12-lead ECG${anticoagulated ? ", anticoagulated" : ""}; ventricular rate = the measured pulse (a palpated pulse under-counts in AF)`,
      ["heartRate", "ecgHeartRate", "medications"],
    );
  }

  return { conditions, notes, heartRate };
}

const round1 = (x: number) => Math.round(x * 10) / 10;
const signed = (x: number) => (x > 0 ? `+${x}` : `${x}`);
