/**
 * Presets: named combinations of variabilities. Selecting one replaces the
 * active set; every value stays editable afterwards.
 */
import type { HallmarkSpec } from "../sim/hallmarks";
import type { Settings } from "./types";

export interface Preset {
  id: string;
  label: string;
  description: string;
  /** Variabilities switched on, with any settings that differ from their defaults. */
  conditions: Record<string, Settings>;
  /** What the combination must reproduce, checked by tests/presets.test.ts. */
  hallmarks: HallmarkSpec;
}

export const PRESETS: readonly Preset[] = [
  {
    id: "healthy",
    label: "Healthy adult",
    description: "No conditions: the calibrated healthy adult at rest.",
    conditions: {},
    hallmarks: { lvEf: [0.52, 0.63], aoSys: [110, 130], laMean: [5, 12] },
  },
  {
    id: "rheumatic",
    label: "Rheumatic heart disease",
    description:
      "Multivalve rheumatic disease in atrial fibrillation: severe mitral stenosis with mild rheumatic MR, moderate aortic and tricuspid regurgitation, all chronic, AF at ~100 bpm: the lesion and rhythm pattern of chronic rheumatic heart disease.",
    conditions: {
      "mitral-stenosis": { severity: "severe" },
      "mitral-regurgitation": { severity: "mild", mechanism: "rheumatic" },
      "aortic-regurgitation": { severity: "moderate" },
      "tricuspid-regurgitation": { severity: "moderate" },
      "atrial-fibrillation": { rate: 100 },
    },
    // The RHD picture: a high-gradient mitral valve, a high-pressure and much enlarged LA,
    // pulmonary hypertension, aortic regurgitation, no atrial kick and an irregular rhythm,
    // with forward output still sustained.
    hallmarks: {
      "mitral.meanGradient": [10, 22],
      laMean: [15, 35],
      laMax: [90, 250],
      paSys: [35, 80],
      "aortic.regurgitantFraction": [0.3, 0.55],
      pulsePressure: [38, 100],
      effectiveCo: [3.2, 6],
      mitralA: [0, 0.01],
      rrCv: [0.12, 0.35],
    },
  },
  {
    id: "hypertensive",
    label: "Hypertensive heart",
    description: "Long-standing hypertension: high, stiff arterial pressure, concentric LV hypertrophy, slow relaxation and an enlarging atrium, with preserved ejection fraction.",
    conditions: { "hypertensive-heart": { severity: "moderate" } },
    hallmarks: { aoSys: [145, 180], lvEf: [0.52, 0.72], tau: [40, 70] },
  },
  {
    id: "severe-as",
    label: "Severe aortic stenosis",
    description: "Calcific tricuspid aortic valve, severe, with compensated concentric hypertrophy.",
    conditions: { "aortic-stenosis": { severity: "severe" } },
    hallmarks: { "aortic.peakVelocity": [4, 5.5], "aortic.meanGradient": [40, 80], lvsp: [150, 230] },
  },
  {
    id: "hfref",
    label: "HFrEF · dilated cardiomyopathy",
    description:
      "Heart failure with reduced ejection fraction: a dilated, spherical, weak LV with functional mitral regurgitation and LBBB — the patient a CRT device is built for (try adding Pacing · CRT).",
    conditions: { dcm: { severity: "moderate", lbbb: "yes" } },
    hallmarks: { lvEf: [0.16, 0.32], lvEdv: [220, 320], qrsDuration: [130, 190], "mitral.regurgitantFraction": [0.15, 0.5], laMean: [14, 30] },
  },
  {
    id: "hfpef",
    label: "HFpEF · hypertensive heart",
    description:
      "Heart failure with preserved ejection fraction: long-standing hypertension, a thick, stiff, slowly relaxing LV and raised filling pressure — normal EF, high E/e′, an enlarging atrium.",
    conditions: { "hypertensive-heart": { severity: "moderate" }, "diastolic-dysfunction": { grade: "ii" } },
    hallmarks: { lvEf: [0.5, 0.72], aoSys: [135, 185], laMean: [14, 28], eOverEPrime: [13, 30], lvedp: [16, 34] },
  },
  {
    id: "acute-anterior-mi",
    label: "Acute anterior MI",
    description: "Acute transmural infarction from a proximal LAD occlusion: the anterior wall, septum and apex stop contracting; EF falls and LV filling pressure rises.",
    conditions: { "myocardial-infarction": {} },
    hallmarks: { lvEf: [0.28, 0.44], lvedp: [12, 28], aoSys: [80, 112] },
  },
  {
    id: "takotsubo",
    label: "Takotsubo syndrome",
    description: "Stress cardiomyopathy with typical apical ballooning and a hypercontractile base.",
    conditions: { takotsubo: {} },
    hallmarks: { lvEf: [0.25, 0.45] },
  },
  {
    id: "obstructive-hcm",
    label: "Obstructive HCM",
    description:
      "Asymmetric septal hypertrophy (22 mm) with systolic anterior motion of the mitral leaflet: a dynamic outflow gradient and posteriorly directed mitral regurgitation in a stiff, hypercontractile LV.",
    conditions: { hcm: {} },
    hallmarks: { aorticPeakGradient: [30, 110], lvEf: [0.62, 0.85], "mitral.regurgitantFraction": [0.05, 0.4] },
  },
  {
    id: "chagas",
    label: "Chagas cardiomyopathy",
    description: "Chronic Chagas heart disease: apical aneurysm, basal inferolateral hypokinesis and RBBB.",
    conditions: { "chagas-cardiomyopathy": {} },
    hallmarks: { lvEf: [0.4, 0.56], qrsDuration: [115, 160] },
  },
  {
    id: "peripartum",
    label: "Peripartum cardiomyopathy",
    description: "LV systolic failure late in pregnancy or after delivery, on an expanded blood volume.",
    conditions: { "peripartum-cardiomyopathy": {} },
    hallmarks: { lvEf: [0.22, 0.4], lvEdv: [180, 270] },
  },
  {
    id: "massive-pe",
    label: "Massive pulmonary embolism",
    description:
      "Clot suddenly blocks most of the pulmonary tree: an acutely dilated, failing RV (McConnell's sign), the septum pushed into an underfilled LV, hypotension with reflex tachycardia, and hypoxaemia.",
    conditions: { "pulmonary-embolism": { burden: "massive" } },
    hallmarks: { aoSys: [55, 100], heartRate: [95, 160], saO2: [82, 94], rvsp: [35, 60], septalShiftSys: [-20, -1] },
  },
  {
    id: "tamponade",
    label: "Cardiac tamponade",
    description: "An acute pericardial effusion under pressure: equalised diastolic pressures, small ventricles, pulsus paradoxus, tachycardia and a swinging heart.",
    conditions: { "pericardial-effusion": { kind: "tamponade" } },
    hallmarks: { pericardialPressure: [4, 20], pulsusParadoxus: [12, 60], diastolicPressureSpread: [0, 9], heartRate: [74, 130] },
  },
  {
    id: "constriction",
    label: "Constrictive pericarditis",
    description: "A thick, stiff pericardium: raised and equalised filling pressures, abrupt early filling, Kussmaul's sign and respiratory variation in mitral inflow.",
    conditions: { "constrictive-pericarditis": {} },
    hallmarks: { raMean: [9, 22], raInspiratoryChange: [0.05, 3], decelerationTime: [80, 165] },
  },
  {
    id: "eisenmenger",
    label: "Eisenmenger VSD",
    description:
      "A large VSD left unrepaired: years of pulmonary overcirculation have driven the pulmonary resistance above the systemic, so the shunt has reversed — RV pressure equals LV pressure and deoxygenated blood crosses into the aorta (cyanosis).",
    conditions: { vsd: { size: "large" }, pah: { severity: "severe" } },
    hallmarks: { saO2: [65, 90], qpQs: [0.3, 0.95], rvsp: [85, 150], paMean: [60, 130] },
  },
  {
    id: "large-asd",
    label: "Large secundum ASD",
    description: "A large atrial septal defect in an adult: a big left-to-right shunt, a dilated volume-loaded RV and diastolic septal flattening.",
    conditions: { asd: { size: "large" } },
    hallmarks: { qpQs: [1.9, 3.6], rvEdv: [200, 380], septalShiftDia: [-15, -0.5] },
  },
  {
    id: "tetralogy",
    label: "Tetralogy of Fallot (unrepaired)",
    description: "VSD, RV outflow obstruction, overriding aorta and RVH: systemic RV pressure and right-to-left shunting — cyanosis.",
    conditions: { "tetralogy-of-fallot": {} },
    hallmarks: { saO2: [55, 85], rvsp: [85, 150] },
  },
  {
    id: "septic-shock",
    label: "Septic shock",
    description: "Vasodilatory shock: collapsed vascular resistance and venous tone, capillary leak and septic cardiomyopathy — hypotension despite a maximal reflex response.",
    conditions: { sepsis: { severity: "shock" } },
    hallmarks: { aoMean: [40, 66], heartRate: [110, 170], svr: [3, 11] },
  },
  {
    id: "athlete",
    label: "Endurance athlete",
    description: "Balanced enlargement of all four chambers, mild wall thickening, resting bradycardia and a large stroke volume with normal function.",
    conditions: { athlete: { level: "elite" } },
    hallmarks: { heartRate: [40, 56], lvSv: [95, 150], lvEf: [0.5, 0.65] },
  },
  {
    id: "elderly",
    label: "Healthy older adult",
    description: "A healthy 78-year-old: stiff arteries (isolated systolic hypertension, wide pulse pressure), slower relaxation with E/A below 1, and a thicker septum.",
    conditions: { age: { years: 78 } },
    hallmarks: { pulsePressure: [55, 95], eOverA: [0.55, 1.2], aoSys: [128, 170] },
  },
];
