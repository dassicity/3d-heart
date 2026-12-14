/**
 * Per-beat measurements: the numbers a clinician reads off a catheter study or
 * an echo report, computed from the recorded samples of one beat.
 *
 * A beat runs from one ventricular activation onset to the next, so it starts
 * at end-diastole: EDV is the first sample, ESV the minimum.
 */
import type { BeatInfo, ValveId } from "./circulation";
import type { Recorder } from "./recorder";

export interface ValveMetrics {
  /** Peak forward jet velocity, m/s. */
  peakVelocity: number;
  /** Mean transvalvular gradient while flow is forward, mmHg. */
  meanGradient: number;
  /** Forward volume per beat, mL. */
  forwardVolume: number;
  /** Backward (regurgitant) volume per beat, mL — includes the small closing volume. */
  regurgitantVolume: number;
  /** Regurgitant volume ÷ forward volume. */
  regurgitantFraction: number;
}

/** Inflow trough (fraction of the smaller peak) above which E and A count as fused. */
const FUSION_TROUGH = 0.6;

export interface BeatMetrics {
  start: number;
  duration: number;
  /** What kind of beat began this window (conducted, pvc, af, paced, … or none). */
  kind: string;
  /** QRS duration and PR interval, ms (NaN when not applicable). */
  qrsDuration: number;
  prInterval: number;
  /** Instantaneous rate for this beat, bpm. */
  heartRate: number;

  lvEdv: number;
  lvEsv: number;
  lvSv: number;
  /** Fraction, 0–1. */
  lvEf: number;
  rvEdv: number;
  rvEsv: number;
  rvSv: number;
  rvEf: number;
  laMax: number;
  laMin: number;
  raMax: number;
  raMin: number;

  aoSys: number;
  aoDia: number;
  aoMean: number;
  lvsp: number;
  lvedp: number;
  rvsp: number;
  paSys: number;
  paDia: number;
  paMean: number;
  laMean: number;
  raMean: number;
  /** Peak atrial pressures, mmHg: the v-wave that regurgitation inflates. */
  laPeak: number;
  raPeak: number;

  /** Aortic systolic − diastolic, mmHg. */
  pulsePressure: number;
  /** Cardiac output from LV stroke volume, L/min (includes any regurgitant volume). */
  co: number;
  /** Net forward output reaching the body (aortic forward − aortic regurgitant), L/min. */
  effectiveCo: number;
  /** Aortic forward-flow duration (LV ejection time), s. */
  ejectionTime: number;
  /** Pre-ejection period: QRS onset → aortic valve opening, ms. Lengthens with dyssynchrony. */
  preEjectionPeriod: number;
  /** Mitral inflow peak velocities (E: early filling, A: atrial kick), m/s. */
  mitralE: number;
  mitralA: number;
  /** NaN when not measurable: E–A fusion (no diastasis between the waves), or no atrial kick. */
  eOverA: number;
  /** Isovolumic relaxation time: aortic closure → mitral opening, ms. */
  ivrt: number;
  /** E-wave deceleration time (linear extrapolation of the decline to zero), ms. */
  decelerationTime: number;
  /** Time constant of isovolumic LV pressure fall (Weiss: ln P linear in t), ms. */
  tau: number;
  /**
   * Early-diastolic mitral annular velocity, cm/s — an ESTIMATE from relaxation
   * speed (e′ ≈ 400 / τ), not a tissue-Doppler measurement: the lumped model has
   * no annulus to track. E/e′ uses it.
   */
  ePrime: number;
  eOverEPrime: number;
  /** Peak instantaneous LV − aortic pressure difference during ejection, mmHg (LVOT or valve obstruction). */
  aorticPeakGradient: number;
  /** Pulmonary : systemic flow ratio: lung capillary flow over systemic flow (shunts). */
  qpQs: number;
  /**
   * Mitral pressure half-time, ms: from the E peak until the transmitral
   * gradient halves (velocity falls to peak/√2). Echo's route to the mitral
   * valve area (Hatle: 220 / PHT).
   */
  mitralPressureHalfTime: number;
  /**
   * Tricuspid regurgitant jet velocity, m/s: √(peak RV − RA gradient / 4), as
   * a CW Doppler of even trace TR reads it. Echo's route to RVSP (4V² + RA).
   */
  trVelocity: number;
  /** Vascular resistances, Wood units: (mean PA − LA) / Qp and (mean aortic − RA) / Qs. */
  pvr: number;
  svr: number;
  /** RV end-diastolic pressure, mmHg. */
  rvedp: number;
  /** Spread of the diastolic pressures (RA, LA mean; LV, RV end-diastolic), mmHg: < 5 = equalised (tamponade, constriction). */
  diastolicPressureSpread: number;
  /** Mean pericardial pressure, mmHg. */
  pericardialPressure: number;
  /** Mean intrathoracic pressure over the beat (deviation from rest), mmHg: splits inspiratory from expiratory beats. */
  intrathoracicPressure: number;
  /**
   * Septal position, mL: mean through ejection and at end-diastole. Negative =
   * flattened toward the LV (D-shape: systolic with RV pressure overload,
   * diastolic with RV volume overload).
   */
  septalShiftSys: number;
  septalShiftDia: number;
  /** Systemic arterial ("leg") systolic pressure and the arm (aortic) − leg systolic gradient, mmHg (coarctation). */
  legSys: number;
  armLegGradient: number;
  /**
   * Oxygen saturation, %: systemic arterial, systemic venous (caval: what the
   * body returns) and pulmonary arterial (a step-up above caval blood
   * reveals a left-to-right shunt).
   */
  saO2: number;
  svO2: number;
  paSat: number;
  /** Heart rate × LV systolic pressure: myocardial oxygen demand, bpm·mmHg. */
  ratePressureProduct: number;
  /** Share of LV contraction lost to ischaemia (coronary supply below demand), 0–1. */
  ischaemia: number;

  valves: Record<ValveId, ValveMetrics>;
}

/** End-diastole is read within this span after a beat's first activation, s. */
const END_DIASTOLE_SPAN = 0.08;

/** A valve counts as open for velocity readings above this fraction of its peak area in the beat. */
const OPEN_FRACTION = 0.5;

const ALL = [
  "pLA", "pLV", "pAo", "pRA", "pRV", "pPA", "vLA", "vLV", "vRA", "vRV",
  "qMV", "qAV", "qTV", "qPV", "aMV", "aAV", "aTV", "aPV",
  "pSA", "pPeri", "pTh", "xSpt", "sSA", "sSV", "sPA", "qPul", "qSys",
] as const;
type Measured = (typeof ALL)[number];

const VALVE_CHANNELS: Record<ValveId, { q: Measured; a: Measured; up: Measured; down: Measured }> = {
  mitral: { q: "qMV", a: "aMV", up: "pLA", down: "pLV" },
  aortic: { q: "qAV", a: "aAV", up: "pLV", down: "pAo" },
  tricuspid: { q: "qTV", a: "aTV", up: "pRA", down: "pRV" },
  pulmonary: { q: "qPV", a: "aPV", up: "pRV", down: "pPA" },
};


/**
 * Measure one beat.
 * @param start,end ventricular onsets bounding the beat
 * @param info      the beat's electrical facts; its atrial onset splits mitral inflow into E and A
 */
export function analyzeBeat(rec: Recorder, start: number, end: number, info: BeatInfo): BeatMetrics {
  const s = rec.window(start, end, ALL);
  const n = s.t.length;
  if (n < 10) throw new Error(`beat [${start}, ${end}) has only ${n} samples`);
  const dtS = (s.t[n - 1] - s.t[0]) / (n - 1);

  const max = (a: Float64Array) => a.reduce((m, x) => Math.max(m, x), -Infinity);
  const min = (a: Float64Array) => a.reduce((m, x) => Math.min(m, x), Infinity);
  const mean = (a: Float64Array) => a.reduce((m, x) => m + x, 0) / a.length;

  // End-diastolic volume = the largest volume at the very start of the beat (the RV
  // activates ~20 ms after the LV, so its end-diastole comes a little later).
  // Not the beat's overall maximum: after a PVC's compensatory pause the
  // ventricle refills far beyond the PVC's own end-diastolic volume.
  let edEnd = 0;
  while (edEnd < n - 1 && s.t[edEnd] < start + END_DIASTOLE_SPAN) edEnd++;
  const lvEdv = max(s.vLV.subarray(0, edEnd + 1));
  const lvEsv = min(s.vLV);
  const rvEdv = max(s.vRV.subarray(0, edEnd + 1));
  const rvEsv = min(s.vRV);
  const duration = end - start;

  const valves = {} as Record<ValveId, ValveMetrics>;
  for (const [id, ch] of Object.entries(VALVE_CHANNELS) as [ValveId, (typeof VALVE_CHANNELS)[ValveId]][]) {
    // Doppler reads jet velocity while the valve is open; during the few ms of
    // opening and closing, flow ÷ a near-zero area is not a jet velocity.
    const open = OPEN_FRACTION * max(s[ch.a]);
    let peak = 0, fwd = 0, back = 0, gradSum = 0, gradN = 0;
    for (let i = 0; i < n; i++) {
      const q = s[ch.q][i];
      if (q > 0) {
        fwd += q * dtS;
        if (s[ch.a][i] >= open) peak = Math.max(peak, q / s[ch.a][i] / 100);
        gradSum += s[ch.up][i] - s[ch.down][i];
        gradN++;
      } else back -= q * dtS;
    }
    valves[id] = {
      peakVelocity: peak,
      meanGradient: gradN ? gradSum / gradN : 0,
      forwardVolume: fwd,
      regurgitantVolume: back,
      regurgitantFraction: fwd > 0 ? back / fwd : 0,
    };
  }

  // Ejection time: span of forward aortic flow above 1 % of its peak.
  const qAVpeak = max(s.qAV);
  let first = -1, last = -1;
  for (let i = 0; i < n; i++) {
    if (s.qAV[i] > 0.01 * qAVpeak) {
      if (first < 0) first = i;
      last = i;
    }
  }

  // Mitral E and A: peak inflow velocity before and after the next atrial onset.
  let mitralE = 0, mitralA = 0, iE = -1, iA = -1;
  const mitralOpen = OPEN_FRACTION * max(s.aMV);
  const velocity = (i: number) => (s.qMV[i] > 0 && s.aMV[i] >= mitralOpen ? s.qMV[i] / s.aMV[i] / 100 : 0);
  // An atrial contraction during systole (junctional, SVT, AV dissociation)
  // makes no A wave: only one that falls in diastole splits E from A.
  const nextAtrialOnset = last >= 0 && info.nextAtrialOnset > s.t[last] ? info.nextAtrialOnset : NaN;
  // Early filling can only begin once ejection has ended.
  for (let i = Math.max(0, last); i < n; i++) {
    const v = velocity(i);
    if (v <= 0) continue;
    // Without an atrial contraction (NaN onset: AF, VF) all inflow is early filling.
    if (!(s.t[i] >= nextAtrialOnset)) {
      if (v > mitralE) { mitralE = v; iE = i; }
    } else if (v > mitralA) { mitralA = v; iA = i; }
  }
  // E and A are separate waves only if inflow falls back between them; if the
  // atrium contracts while E is still high, they have fused into one wave.
  // Judged against the smaller peak, so a tall A after a small E still reads
  // as two waves (impaired relaxation).
  let fused = false;
  if (iE >= 0 && iA > iE) {
    let trough = Infinity;
    for (let i = iE; i <= iA; i++) trough = Math.min(trough, velocity(i));
    fused = trough > FUSION_TROUGH * Math.min(mitralE, mitralA);
  }

  // IVRT: from aortic closure (end of forward flow) to mitral opening.
  const mvPeak = max(s.qMV);
  let mvOpen = -1;
  for (let i = Math.max(0, last); i < n; i++) {
    if (s.qMV[i] > 0.01 * mvPeak) { mvOpen = i; break; }
  }
  const ivrt = last >= 0 && mvOpen > last ? (s.t[mvOpen] - s.t[last]) * 1000 : NaN;

  // τ: slope of ln(P_LV) over isovolumic relaxation (Weiss).
  let tau = NaN;
  if (last >= 0 && mvOpen > last + 3) {
    let sx = 0, sy = 0, sxx = 0, sxy = 0, k = 0;
    for (let i = last; i <= mvOpen; i++) {
      if (s.pLV[i] <= 1) continue;
      const x = s.t[i], y = Math.log(s.pLV[i]);
      sx += x; sy += y; sxx += x * x; sxy += x * y; k++;
    }
    const slope = (k * sxy - sx * sy) / (k * sxx - sx * sx);
    if (k >= 3 && slope < 0) tau = -1000 / slope;
  }

  // Deceleration time and pressure half-time, read on the E wave's descending limb before any atrial
  // kick. On flow rather than velocity (velocity ∝ flow through the open orifice), so a valve that starts
  // to close as the wave slows does not cut them short; from the E *flow* peak, since the velocity peak
  // can sit later, where a closing valve narrows the orifice.
  let decelerationTime = NaN;
  let mitralPressureHalfTime = NaN;
  const ePrime = Number.isFinite(tau) ? 400 / tau : NaN;
  if (iE >= 0) {
    let iq = iE;
    for (let i = Math.max(0, last); i <= iE; i++) if (s.qMV[i] > s.qMV[iq]) iq = i;
    let end = n;
    if (Number.isFinite(nextAtrialOnset)) while (end > iq && s.t[end - 1] >= nextAtrialOnset) end--;
    const reach = (fraction: number) => {
      for (let i = iq; i < end; i++) if (s.qMV[i] <= fraction * s.qMV[iq]) return (s.t[i] - s.t[iq]) * 1000;
      return NaN;
    };
    // DT: the decline extrapolated linearly to zero — from its half-way point, or (when the next beat or
    // the atrial kick cuts a slow wave short, as in mitral stenosis) from its first quarter, as echo does.
    const half = reach(0.5), quarter = reach(0.75);
    decelerationTime = Number.isFinite(half) ? 2 * half : 4 * quarter;
    // Barely declining before the next wave: extrapolate the least-squares slope of the whole limb.
    if (!Number.isFinite(decelerationTime) && end - iq >= 20) {
      let sx = 0, sy = 0, sxx = 0, sxy = 0;
      const k = end - iq;
      for (let i = iq; i < end; i++) {
        const x = s.t[i] - s.t[iq], y = s.qMV[i];
        sx += x; sy += y; sxx += x * x; sxy += x * y;
      }
      const slope = (k * sxy - sx * sy) / (k * sxx - sx * sx);
      if (slope < 0) decelerationTime = (s.qMV[iq] / -slope) * 1000;
    }
    // PHT: until the gradient halves (flow falls to 1/√2); if cut short, a linear decline gets there at 0.29 DT.
    const pht = reach(Math.SQRT1_2);
    mitralPressureHalfTime = Number.isFinite(pht) ? pht : (1 - Math.SQRT1_2) * decelerationTime;
  }
  let trGradient = 0;
  for (let i = 0; i < n; i++) trGradient = Math.max(trGradient, s.pRV[i] - s.pRA[i]);

  let aorticPeakGradient = 0;
  for (let i = 0; i < n; i++) if (s.qAV[i] > 0) aorticPeakGradient = Math.max(aorticPeakGradient, s.pLV[i] - s.pAo[i]);

  // RV end-diastolic pressure: at the RV's largest volume at the start of the beat.
  let iRved = 0;
  for (let i = 0; i <= edEnd; i++) if (s.vRV[i] > s.vRV[iRved]) iRved = i;
  const rvedp = s.pRV[iRved];
  const lvedp = s.pLV[0];
  const diastolic = [mean(s.pRA), mean(s.pLA), lvedp, rvedp];
  let septalSys = 0;
  if (first >= 0) {
    for (let i = first; i <= last; i++) septalSys += s.xSpt[i];
    septalSys /= last - first + 1;
  }
  const qp = mean(s.qPul), qs = mean(s.qSys);
  const litres = (q: number) => (q * 60) / 1000;

  return {
    start,
    duration,
    kind: info.kind,
    qrsDuration: info.qrs * 1000,
    prInterval: info.pr * 1000,
    heartRate: 60 / duration,
    lvEdv,
    lvEsv,
    lvSv: lvEdv - lvEsv,
    lvEf: (lvEdv - lvEsv) / lvEdv,
    rvEdv,
    rvEsv,
    rvSv: rvEdv - rvEsv,
    rvEf: (rvEdv - rvEsv) / rvEdv,
    laMax: max(s.vLA),
    laMin: min(s.vLA),
    raMax: max(s.vRA),
    raMin: min(s.vRA),
    aoSys: max(s.pAo),
    aoDia: min(s.pAo),
    aoMean: mean(s.pAo),
    lvsp: max(s.pLV),
    lvedp,
    rvsp: max(s.pRV),
    paSys: max(s.pPA),
    paDia: min(s.pPA),
    paMean: mean(s.pPA),
    laMean: mean(s.pLA),
    raMean: mean(s.pRA),
    laPeak: max(s.pLA),
    raPeak: max(s.pRA),
    pulsePressure: max(s.pAo) - min(s.pAo),
    co: ((lvEdv - lvEsv) * (60 / duration)) / 1000,
    effectiveCo: ((valves.aortic.forwardVolume - valves.aortic.regurgitantVolume) * (60 / duration)) / 1000,
    ejectionTime: first >= 0 ? (last - first) * dtS : 0,
    preEjectionPeriod: first >= 0 ? (s.t[first] - info.qrsOnset) * 1000 : NaN,
    mitralE,
    mitralA,
    // Not measurable when either wave is absent: E–A fusion at fast rates, no A in AF.
    eOverA: mitralE > 0 && mitralA > 0 && !fused ? mitralE / mitralA : NaN,
    ivrt,
    decelerationTime,
    tau,
    ePrime,
    eOverEPrime: mitralE > 0 && Number.isFinite(ePrime) ? (mitralE * 100) / ePrime : NaN,
    aorticPeakGradient,
    qpQs: qs > 0 ? qp / qs : NaN,
    mitralPressureHalfTime,
    trVelocity: Math.sqrt(trGradient / 4),
    pvr: qp > 0 ? (mean(s.pPA) - mean(s.pLA)) / litres(qp) : NaN,
    svr: qs > 0 ? (mean(s.pAo) - mean(s.pRA)) / litres(qs) : NaN,
    rvedp,
    diastolicPressureSpread: Math.max(...diastolic) - Math.min(...diastolic),
    pericardialPressure: mean(s.pPeri),
    intrathoracicPressure: mean(s.pTh),
    septalShiftSys: septalSys,
    septalShiftDia: mean(s.xSpt.subarray(0, edEnd + 1)),
    legSys: max(s.pSA),
    armLegGradient: max(s.pAo) - max(s.pSA),
    saO2: mean(s.sSA) * 100,
    svO2: mean(s.sSV) * 100,
    paSat: mean(s.sPA) * 100,
    ratePressureProduct: (60 / duration) * max(s.pLV),
    ischaemia: info.ischaemia,
    valves,
  };
}

/** Flatten to "lvEf", "aortic.peakVelocity", … for hallmark checks and tables. */
export function flattenMetrics(m: BeatMetrics): Record<string, number> {
  const flat: Record<string, number> = {};
  for (const [k, v] of Object.entries(m)) {
    if (typeof v === "number") flat[k] = v;
  }
  for (const [id, vm] of Object.entries(m.valves)) {
    for (const [k, v] of Object.entries(vm)) flat[`${id}.${k}`] = v;
  }
  return flat;
}

export interface RhythmSummary {
  /** Coefficient of variation of the RR interval and of LV stroke volume across the beats. */
  rrCv: number;
  svCv: number;
  /**
   * Respiratory variation, over beats split by intrathoracic pressure into
   * inspiratory (lower half) and expiratory. Pulsus paradoxus: the range of
   * aortic systolic pressure, mmHg (> 10 abnormal). Inspiratory RA change:
   * mean RA pressure on inspiration minus expiration, mmHg (normally < 0; a
   * rise is Kussmaul's sign). Mitral E variation: (largest − smallest E) /
   * largest E across the breaths (> 0.25 in tamponade and constriction).
   * Pulse-pressure variation: range over mean (> 0.13 predicts fluid response).
   */
  pulsusParadoxus: number;
  raInspiratoryChange: number;
  mitralEVariation: number;
  pulsePressureVariation: number;
  /** Number of beats summarised. */
  beats: number;
}

/**
 * Mean of every numeric metric over several beats, plus beat-to-beat
 * variability. Heart rate is 60 / mean RR (not the mean of instantaneous
 * rates, which is biased upward in irregular rhythms). E/A and other ratios
 * that are not measurable on some beats are averaged over the beats where
 * they are.
 */
export function summarizeBeats(beats: readonly BeatMetrics[]): BeatMetrics & RhythmSummary {
  if (beats.length === 0) throw new Error("no beats to summarise");
  const flats = beats.map(flattenMetrics);
  const mean = (k: string) => {
    const xs = flats.map((f) => f[k]).filter((x) => Number.isFinite(x));
    return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN;
  };
  const cv = (xs: number[]) => {
    const m = xs.reduce((a, b) => a + b, 0) / xs.length;
    return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length) / m;
  };
  const base = beats[beats.length - 1];
  const out = { ...base, valves: structuredClone(base.valves) } as BeatMetrics & RhythmSummary;
  for (const key of Object.keys(flats[0])) {
    const v = mean(key);
    if (key.includes(".")) {
      const [valve, m] = key.split(".") as [ValveId, keyof ValveMetrics];
      out.valves[valve][m] = v;
    } else {
      (out as unknown as Record<string, number>)[key] = v;
    }
  }
  out.heartRate = 60 / mean("duration");
  // Beat-by-beat Doppler timings in an irregular rhythm include beats where a short cycle cut the
  // E wave off early and its slope had to be extrapolated: report the median, as a sonographer
  // averaging representative beats would.
  const median = (k: string) => {
    const xs = flats.map((f) => f[k]).filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
    return xs.length ? xs[Math.floor(xs.length / 2)] : NaN;
  };
  out.decelerationTime = median("decelerationTime");
  out.mitralPressureHalfTime = median("mitralPressureHalfTime");
  out.rrCv = cv(beats.map((b) => b.duration));
  out.svCv = cv(beats.map((b) => b.lvSv));
  const sys = beats.map((b) => b.aoSys), pp = beats.map((b) => b.pulsePressure);
  out.pulsusParadoxus = Math.max(...sys) - Math.min(...sys);
  out.pulsePressureVariation = (Math.max(...pp) - Math.min(...pp)) / (pp.reduce((a, b) => a + b, 0) / pp.length);
  const byThorax = [...beats].sort((a, b) => a.intrathoracicPressure - b.intrathoracicPressure);
  const half = Math.floor(byThorax.length / 2);
  const avg = (bs: readonly BeatMetrics[], f: (b: BeatMetrics) => number) => bs.reduce((a, b) => a + f(b), 0) / bs.length;
  const insp = byThorax.slice(0, half), exp = byThorax.slice(byThorax.length - half);
  const spread = byThorax[byThorax.length - 1].intrathoracicPressure - byThorax[0].intrathoracicPressure;
  if (half > 0 && spread > 0.5) {
    out.raInspiratoryChange = avg(insp, (b) => b.raMean) - avg(exp, (b) => b.raMean);
    // As read on echo: the largest and smallest E across the breathing cycle.
    const es = beats.map((b) => b.mitralE).filter((e) => e > 0);
    out.mitralEVariation = es.length ? (Math.max(...es) - Math.min(...es)) / Math.max(...es) : NaN;
  } else {
    out.raInspiratoryChange = 0;
    out.mitralEVariation = 0;
  }
  out.beats = beats.length;
  return out;
}
