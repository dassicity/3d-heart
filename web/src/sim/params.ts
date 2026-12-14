import { defaultRhythm, type RhythmParams } from "./rhythm";

/**
 * Parameters of the 0-D (lumped) circulation. Every number that shapes the
 * simulated physiology lives here, named and in physical units, so the
 * variabilities (M2 onward) act by changing parameters — never by editing
 * the model.
 *
 * Units throughout: pressure mmHg, volume mL, flow mL/s, time s, area cm².
 * Resistance mmHg·s/mL (1 mmHg·s/mL = 16.7 Wood units). Compliance mL/mmHg.
 */

/** A cardiac chamber as a time-varying elastance. */
export interface ChamberParams {
  /** End-systolic elastance (contractility), mmHg/mL. */
  ees: number;
  /** Unstressed volume: the volume at zero pressure, mL. */
  v0: number;
  /** Passive filling curve (EDPVR): P = edA · (exp(edB · (V − v0)) − 1). */
  edA: number; // mmHg
  edB: number; // 1/mL
  /**
   * Elastic recoil (diastolic suction), mmHg: a small chamber springs back
   * open, pulling pressure below zero near v0. 0 = none (the calibration).
   */
  recoil: number;
}

/**
 * A heart valve. Effective area moves between `areaClosed` and `areaOpen` as
 * the valve opens and shuts, driven by the pressure across it (Mynard et al.,
 * 2012). Stenosis lowers `areaOpen`; regurgitation raises `areaClosed` above 0.
 */
export interface ValveParams {
  /** Effective orifice area when fully open, cm². */
  areaOpen: number;
  /** Effective orifice area when shut, cm². 0 = competent; > 0 = regurgitant orifice. */
  areaClosed: number;
  /** Effective length of the blood column for inertance, cm. */
  length: number;
  /** Opening and closing rate constants, 1/(mmHg·s). */
  kOpen: number;
  kClose: number;
}

/** A compliant vascular compartment. */
export interface VesselParams {
  /** mL/mmHg. */
  compliance: number;
  /** Volume at zero transmural pressure, mL. */
  vUnstressed: number;
}

/**
 * Chamber activation shape: a double-Hill function (Stergiopulos et al., 1996).
 * `rise` and `fall` are the half-activation and half-relaxation times as
 * fractions of the beat timescale T; `mRise`/`mFall` set how steep they are.
 */
export interface ActivationShape {
  rise: number;
  fall: number;
  mRise: number;
  mFall: number;
}

export interface CirculationParams {
  /** Total blood volume in the loop, mL. Hypo/hypervolaemia act here. */
  bloodVolume: number;
  /** Sinus rate, beats per minute. */
  heartRate: number;
  /** Baseline PR interval at 70 bpm, s (the AV node shortens it at faster rates). */
  prInterval: number;
  /**
   * Beat timescale T = sqrt(RR · referenceRR). Contraction shortens with the
   * square root of the cycle length (Bazett-like), so at higher rates diastole
   * shortens far more than systole, as it does in real hearts.
   */
  referenceRR: number;
  activation: {
    atrial: ActivationShape;
    ventricular: ActivationShape;
    /**
     * LV active relaxation, 1 = normal; > 1 slows it (impaired relaxation:
     * longer τ and IVRT), < 1 speeds it (sympathetic drive, athletes).
     */
    lvRelaxation: number;
  };
  chambers: { la: ChamberParams; lv: ChamberParams; ra: ChamberParams; rv: ChamberParams };
  valves: { mitral: ValveParams; aortic: ValveParams; tricuspid: ValveParams; pulmonary: ValveParams };
  vessels: {
    aorta: VesselParams; // proximal aorta
    sysArt: VesselParams; // systemic arteries
    sysVen: VesselParams; // systemic veins
    pulArt: VesselParams; // pulmonary arteries
    pulVen: VesselParams; // pulmonary veins and capillaries
  };
  resistances: {
    /** Aortic characteristic impedance (proximal aorta → systemic arteries). */
    aortaChar: number;
    /** Systemic vascular resistance (arteries → veins). */
    systemic: number;
    /** Systemic veins → right atrium. */
    venousReturn: number;
    /** Pulmonary vascular resistance (arteries → veins). */
    pulmonary: number;
    /** Pulmonary veins → left atrium. */
    pulVenous: number;
  };
  /** Proximal aortic blood inertance, mmHg·s²/mL. */
  aortaInertance: number;
  /** Rhythm and conduction (rhythm.ts): sinus by default. */
  rhythm: RhythmParams;
  /**
   * Regional contractility of the 21 wall segments (sim/segments.ts): 1 normal,
   * 0.5 hypokinetic, 0 akinetic, < 0 dyskinetic, > 1 hyperkinetic.
   */
  segments: { contractility: number[] };
  /** Beat-to-beat contractility modulators. */
  mechanics: {
    /** Bowditch staircase: fractional contractility change per 70 bpm rise in rate (0 off; negative in failing hearts). */
    forceFrequency: number;
    /** Frank–Starling gain beyond the elastance model's own: contractility ∝ (EDV / 141 mL)^gain. */
    frankStarling: number;
    /** Post-extrasystolic potentiation: extra contractility after a long pause (0.25 = +25 %). */
    potentiation: number;
    /**
     * Anrep effect (slow force response): contractility ∝ (mean aortic pressure /
     * 93 mmHg)^gain, settling over several beats after an afterload change (0 off).
     */
    anrep: number;
  };
  /**
   * Dynamic LV outflow obstruction (obstructive HCM): as the LV empties past
   * `samStartVolume`, systolic anterior motion of the mitral leaflet narrows the
   * outflow tract toward `minArea` (cm²), fully by `samFullVolume` (mL).
   */
  lvot: {
    obstructive: boolean;
    restArea: number;
    minArea: number;
    samStartVolume: number;
    samFullVolume: number;
    /** Mitral leak opened by full SAM (the leaflet pulled off coaptation), cm²: posteriorly directed MR. */
    samLeak: number;
  };
  /**
   * Shunts. Orifices in cm² (0 = none): ventricular septal defect (LV ↔ RV),
   * atrial septal defect (LA ↔ RA), patent foramen ovale (a flap: RA → LA
   * only), patent ductus arteriosus (aorta ↔ pulmonary artery). The AV fistula
   * is given as its flow (L/min) at a 90 mmHg arteriovenous gradient.
   */
  shunts: { vsd: number; asd: number; pfo: number; pda: number; avFistula: number };
  /**
   * Pressure around the heart. Intrathoracic pressure acts on the heart,
   * pulmonary vessels and proximal aorta; abdominal pressure on the systemic
   * veins. Breathing and ventilation move both (the breathing clock is
   * rhythm.breathRate, shared with sinus arrhythmia).
   */
  thorax: {
    breathing: "none" | "spontaneous" | "ventilated";
    /** Spontaneous breathing: inspiratory fall in pleural pressure, mmHg (≈ 5 at rest). */
    swing: number;
    /** Ventilation: PEEP and driving pressure, cmH₂O; share of airway pressure reaching the pleura. */
    peep: number;
    drivingPressure: number;
    transmission: number;
    /** Valsalva manoeuvre: strain (mmHg) held 15 s in every 45 s; 0 = off. */
    valsalva: number;
  };
  /**
   * The pericardium: a sac whose pressure rises steeply once the heart plus any
   * effusion exceeds its capacity. P = exp((V − volume) / stiffness) − 1, ≥ 0.
   */
  pericardium: {
    /** Pericardial fluid, mL. */
    effusion: number;
    /** Heart-plus-fluid volume the sac holds before it tightens, mL (default: slack). */
    volume: number;
    /** Volume constant of the pressure rise, mL (smaller = stiffer). */
    stiffness: number;
    /** 0–1: share of intrathoracic pressure swings kept from the heart (constriction). */
    insulation: number;
  };
  /**
   * The interventricular septum. It bows by the transseptal pressure gradient's
   * departure from normal — flattening toward the LV when RV pressure or volume
   * rises (D-shape) — and so couples the two ventricles' filling and ejection.
   * Stiffness mmHg/mL (systolic, diastolic); maxShift caps the travel, mL.
   */
  septum: { stiffnessSys: number; stiffnessDia: number; maxShift: number };
  /** Oxygen: consumption mL/min, haemoglobin g/dL, intrapulmonary shunt fraction, end-capillary saturation. */
  oxygen: { vo2: number; hb: number; pulmonaryShunt: number; alveolarSaturation: number };
  /**
   * Autonomic state. Static sympathetic and vagal tone (0 = resting balance),
   * drug-like scales on rate, AV conduction and contractility, β-blockade
   * (blunts sympathetic effects on the heart), and a baroreflex (gain 0 = off)
   * that adds sympathetic or vagal drive to hold mean arterial pressure at its
   * set point.
   */
  autonomic: {
    sympathetic: number;
    vagal: number;
    hrScale: number;
    avScale: number;
    inotropy: number;
    betaBlock: number;
    baroreflex: number;
    setPoint: number;
  };
  /**
   * Coronary supply against demand, per territory. Stenosis 0–1 (diameter) per
   * artery, dominance, and coronary flow reserve (4 normal). A territory whose
   * demand exceeds its maximal supply loses contractility beat by beat.
   */
  coronary: { lad: number; lcx: number; rca: number; dominance: "right" | "left" | "co"; flowReserve: number };
  /**
   * Aorta: coarctation (isthmus area, cm²; 0 = none) and wave reflection
   * (reflection coefficient 0–1 and return time, s).
   */
  aorta: { coarctation: number; reflection: number; reflectionDelay: number };
}

const valve = (areaOpen: number, length: number): ValveParams => ({
  areaOpen,
  areaClosed: 0,
  length,
  kOpen: 25,
  kClose: 40,
});

/**
 * A healthy adult at rest, calibrated so the left ventricle matches the UK
 * Biobank atlas mean it is drawn on (EDV 141 mL, ESV 62 mL) with textbook
 * pressures: BP ~120/80, RVSP ~25, LA ~8, RA ~4 mmHg; CO ~5.5 L/min at 70 bpm.
 * tests/circulation.test.ts holds the model to these values.
 */
export function healthyAdult(): CirculationParams {
  return {
    bloodVolume: 4796,
    heartRate: 70,
    prInterval: 0.16,
    referenceRR: 60 / 70,
    activation: {
      // Stergiopulos et al. 1996 / Mynard et al. 2012 shapes.
      ventricular: { rise: 0.269, fall: 0.452, mRise: 1.32, mFall: 27.4 },
      atrial: { rise: 0.11, fall: 0.18, mRise: 1.32, mFall: 13.1 },
      lvRelaxation: 1,
    },
    chambers: {
      lv: { ees: 2.0, v0: 5, edA: 0.35, edB: 0.024, recoil: 0 },
      rv: { ees: 0.35, v0: 10, edA: 0.25, edB: 0.018, recoil: 0 },
      // The LA stiffens steeply when overfilled (acute MR): exponential passive curve.
      la: { ees: 0.8, v0: 12, edA: 4.1, edB: 0.03, recoil: 0 },
      ra: { ees: 0.35, v0: 12, edA: 3.0, edB: 0.02, recoil: 0 },
    },
    valves: {
      mitral: valve(5.0, 2.0),
      aortic: valve(3.8, 1.5),
      tricuspid: valve(6.0, 2.0),
      pulmonary: valve(5.5, 1.5),
    },
    vessels: {
      aorta: { compliance: 0.3, vUnstressed: 100 },
      sysArt: { compliance: 1.1, vUnstressed: 600 },
      sysVen: { compliance: 60, vUnstressed: 2800 },
      pulArt: { compliance: 4.5, vUnstressed: 90 },
      pulVen: { compliance: 10, vUnstressed: 400 },
    },
    resistances: {
      aortaChar: 0.04,
      systemic: 0.92,
      venousReturn: 0.022,
      pulmonary: 0.076,
      pulVenous: 0.01,
    },
    aortaInertance: 8e-4,
    rhythm: defaultRhythm(),
    segments: { contractility: new Array(21).fill(1) },
    mechanics: { forceFrequency: 0, frankStarling: 0, potentiation: 0.25, anrep: 0 },
    lvot: { obstructive: false, restArea: 3.0, minArea: 0.35, samStartVolume: 95, samFullVolume: 45, samLeak: 0.12 },
    shunts: { vsd: 0, asd: 0, pfo: 0, pda: 0, avFistula: 0 },
    thorax: { breathing: "none", swing: 4, peep: 5, drivingPressure: 15, transmission: 0.3, valsalva: 0 },
    pericardium: { effusion: 0, volume: 1000, stiffness: 70, insulation: 0 },
    septum: { stiffnessSys: 6, stiffnessDia: 1, maxShift: 25 },
    oxygen: { vo2: 250, hb: 14, pulmonaryShunt: 0, alveolarSaturation: 0.98 },
    autonomic: { sympathetic: 0, vagal: 0, hrScale: 1, avScale: 1, inotropy: 1, betaBlock: 0, baroreflex: 0, setPoint: 93 },
    coronary: { lad: 0, lcx: 0, rca: 0, dominance: "right", flowReserve: 4 },
    aorta: { coarctation: 0, reflection: 0, reflectionDelay: 0.15 },
  };
}
