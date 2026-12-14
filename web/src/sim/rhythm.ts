/**
 * The rhythm engine: when the atria and the ventricles are activated, and how.
 *
 * Two event streams, generated a chunk ahead of simulated time from a seeded
 * random source (so a rhythm is reproducible):
 *
 *   atrial       sinus beats (rate, variability, breathing, pauses), premature
 *                atrial beats, flutter waves — or none at all in AF
 *   ventricular  beats conducted from atrial events through the AV node (with
 *                its block rules), or an independent ventricular rhythm (the
 *                AF response, SVT, junctional, VT, escape, fixed-rate pacing);
 *                premature ventricular beats are overlaid and block the next
 *                conduction, which produces the compensatory pause
 *
 * Every ventricular event carries its conduction pattern (conduction.ts), so
 * a bundle branch block, a paced beat or an ectopic beat changes both the ECG
 * and the mechanics of that beat.
 */
import type { CirculationParams, ActivationShape } from "./params";
import { ContractionCurve, segmentSum } from "./activation";
import { LV_WEIGHTS, RV_WEIGHTS, conductedPattern, focalPattern, qrsDuration, segmentActivation, type BundleConduction, type ConductionPattern } from "./conduction";
import type { SourceSite } from "./segments";

export type AtrialMechanism = "sinus" | "af" | "flutter";
export type VentricularMechanism = "conducted" | "svt" | "junctional" | "vt" | "vf" | "paced-rv" | "crt";
export type AvConduction = "normal" | "first-degree" | "mobitz-1" | "mobitz-2" | "complete";
export type PvcPattern = "random" | "bigeminy" | "trigeminy" | "couplets";

export interface RhythmParams {
  atrial: AtrialMechanism;
  /** Sinus variability: SD of beat-to-beat RR noise (s), breathing modulation (fraction of RR), breaths/min. */
  hrvSd: number;
  rsa: number;
  breathRate: number;
  /** Sinus node dysfunction: probability per beat of a pause, its length (s), tachy-brady cycling. */
  sinusPauses: number;
  pauseLength: number;
  tachyBrady: boolean;
  /** Premature atrial beats: probability per sinus beat, coupling (fraction of RR). */
  pacRate: number;
  pacCoupling: number;
  /** AF: mean ventricular rate (bpm) and RR coefficient of variation. */
  afRate: number;
  afIrregularity: number;
  /** Flutter: atrial rate (bpm) and AV conduction ratio (0 = variable 2–4). */
  flutterRate: number;
  flutterRatio: number;
  ventricular: VentricularMechanism;
  svtRate: number;
  junctionalRate: number;
  vtRate: number;
  vtOrigin: SourceSite;
  /** Pacing: rate (bpm) when not tracking; tracking = DDD (follows sinus with avDelay); VV delay (s, + = LV first). */
  pacingRate: number;
  pacingTracking: boolean;
  avDelay: number;
  vvDelay: number;
  av: AvConduction;
  /** First-degree block PR (s); Mobitz ratio N (N:N−1 conduction); escape rhythm (bpm) and whether it is ventricular (wide). */
  prFirstDegree: number;
  mobitzRatio: number;
  escapeRate: number;
  escapeVentricular: boolean;
  /** Premature ventricular beats: probability per beat (random / couplets), pattern, origin, coupling (fraction of RR). */
  pvcRate: number;
  pvcPattern: PvcPattern;
  pvcOrigin: SourceSite;
  pvcCoupling: number;
  conduction: BundleConduction;
  wpw: boolean;
  wpwSite: SourceSite;
  /** Global conduction-velocity scale (1 = normal). */
  cvScale: number;
  /** Corrected QT (s): longer QT prolongs contraction and delays relaxation. */
  qtc: number;
  /** Ventricular electromechanical delay (s): electrical activation → contraction. (Atrial delay is fixed.) */
  emd: number;
  /** ECG only: QRS voltage scale (low with effusion, amyloid, fat) and beat-to-beat alternans (swinging heart), 0–0.5. */
  qrsVoltage: number;
  qrsAlternans: number;
  seed: number;
}

export function defaultRhythm(): RhythmParams {
  return {
    atrial: "sinus",
    hrvSd: 0,
    rsa: 0,
    breathRate: 12,
    sinusPauses: 0,
    pauseLength: 2.5,
    tachyBrady: false,
    pacRate: 0,
    pacCoupling: 0.7,
    afRate: 100,
    afIrregularity: 0.22,
    flutterRate: 300,
    flutterRatio: 2,
    ventricular: "conducted",
    svtRate: 180,
    junctionalRate: 50,
    vtRate: 170,
    vtOrigin: "lv-lateral",
    pacingRate: 70,
    pacingTracking: true,
    avDelay: 0.15,
    vvDelay: 0,
    av: "normal",
    prFirstDegree: 0.3,
    mobitzRatio: 4,
    escapeRate: 40,
    escapeVentricular: false,
    pvcRate: 0,
    pvcPattern: "random",
    pvcOrigin: "rvot",
    pvcCoupling: 0.6,
    conduction: "normal",
    wpw: false,
    wpwSite: "ap-left-lateral",
    cvScale: 1,
    qtc: 0.4,
    emd: 0.04,
    qrsVoltage: 1,
    qrsAlternans: 0,
    seed: 1,
  };
}

export type AtrialKind = "sinus" | "pac" | "flutter" | "retrograde";
export type VentricularKind = "conducted" | "pac" | "pvc" | "af" | "svt" | "junctional" | "vt" | "escape" | "paced";

export interface ResolvedPattern {
  key: string;
  /**
   * Mechanical efficiency of this activation sequence, ≤ 1 per ventricle.
   * Dyssynchrony wastes work — early segments stretch late ones and vice
   * versa — beyond what the spread-out timing alone costs.
   */
  efficiencyLV: number;
  efficiencyRV: number;
  /** Segment activation times (s), offset so a normal beat's LV / RV mean activation is 0. */
  lv: number[];
  rv: number[];
  /** Raw segment activation times (s after first activation) — for the activation map and ECG. */
  raw: number[];
  /** The conduction pattern itself (sources and velocities), for per-vertex activation maps. */
  conduction: ConductionPattern;
  /** QRS duration, s. */
  qrs: number;
  paced: boolean;
}

export interface AtrialEvent {
  /** Electrical activation, s. */
  t: number;
  kind: AtrialKind;
  strength: number;
  /** Time since the previous atrial event, s. */
  interval: number;
}

export interface VentricularEvent {
  t: number;
  kind: VentricularKind;
  pattern: ResolvedPattern;
  /** Contraction strength (post-extrasystolic potentiation > 1). */
  strength: number;
  /** Time since the previous ventricular event, s: sets this beat's contraction timescale. */
  rr: number;
  /** PR interval for a conducted beat, s (NaN otherwise). */
  pr: number;
  /** Running count of ventricular beats (alternans alternates on it). */
  n: number;
}

export interface Activations {
  eA: number;
  eLV: number;
  eRV: number;
  strengthLV: number;
  strengthRV: number;
}

type AddBeat = (ev: Omit<VentricularEvent, "rr" | "strength" | "n">) => boolean;

const CHUNK = 0.5;
const LOOKAHEAD = 0.6;
const KEEP = 3;
/** Ventricular refractory period after any ventricular beat, s. */
const REFRACTORY = 0.28;
/**
 * After a PVC, the next sinus impulse finds the AV node and ventricles refractory
 * for this long (concealed retrograde conduction), s — the compensatory pause.
 */
const PVC_REFRACTORY = 0.45;
const FLUTTER_STRENGTH = 0.35;
/** Atrial electromechanical delay, s. */
export const ATRIAL_EMD = 0.04;

export class RhythmEngine {
  private params: CirculationParams;
  private readonly atrialEvents: AtrialEvent[] = [];
  private readonly ventricularEvents: VentricularEvent[] = [];
  private horizon = 0;
  private rng: () => number;
  private nextAtrial = 0;
  private lastAtrial = -Infinity;
  private nextVentricular = 0;
  private lastVentricular = -Infinity;
  private refractoryUntil = -Infinity;
  private rrRef: number;
  private ar1 = 0;
  private mobitzCount = 0;
  private flutterCount = 0;
  private pvcCount = 0;
  private tachyBradyPaused = -1;
  private rrSequence: number[] | null = null;
  private rrIndex = 0;
  private readonly patternCache = new Map<string, ResolvedPattern>();
  private atrialCurve!: ContractionCurve;
  /** RV and LV contraction curves: the LV's relaxes at its own rate. */
  private rvCurve!: ContractionCurve;
  private lvCurve!: ContractionCurve;
  private normal!: { offLV: number; offRV: number; peakLV: number; peakRV: number; sdLV: number; sdRV: number };
  /** Segment weights × regional contractility × coronary perfusion. */
  private lvWeights: number[] = LV_WEIGHTS;
  private rvWeights: number[] = RV_WEIGHTS;
  private perfusion: ArrayLike<number> | null = null;
  /** Autonomic scales (set by the circulation): sinus rate multiplier and AV-node delay multiplier. */
  chronotropy = 1;
  dromotropy = 1;
  private beatCount = 0;

  constructor(params: CirculationParams) {
    this.params = params;
    this.rng = mulberry32(params.rhythm.seed);
    this.rrRef = 60 / params.heartRate;
    this.nextVentricular = params.prInterval;
    this.build();
  }

  /** New parameters from now on. Past events stay; the future is regenerated. */
  setParams(params: CirculationParams, now: number): void {
    const oldSeed = this.params.rhythm.seed;
    this.params = params;
    if (params.rhythm.seed !== oldSeed) this.rng = mulberry32(params.rhythm.seed);
    this.build();
    const cut = (list: { t: number }[]) => {
      while (list.length && list[list.length - 1].t > now) list.pop();
    };
    cut(this.atrialEvents);
    cut(this.ventricularEvents);
    const lastA = this.atrialEvents[this.atrialEvents.length - 1];
    const lastV = this.ventricularEvents[this.ventricularEvents.length - 1];
    this.lastAtrial = lastA?.t ?? -Infinity;
    this.lastVentricular = lastV?.t ?? -Infinity;
    const rr = 60 / params.heartRate;
    this.nextAtrial = Math.max(now, (lastA?.t ?? now) + rr);
    this.nextVentricular = Math.max(now, (lastV?.t ?? now) + rr);
    this.refractoryUntil = Math.min(this.refractoryUntil, now + PVC_REFRACTORY);
    this.horizon = now;
  }

  /** Coronary perfusion per segment (1 = full): ischaemic segments contract less. */
  setPerfusion(perfusion: ArrayLike<number>): void {
    this.perfusion = perfusion;
    this.weighSegments();
  }

  private weighSegments(): void {
    const c = this.params.segments.contractility;
    const f = this.perfusion;
    this.lvWeights = LV_WEIGHTS.map((w, i) => w * c[i] * (f ? f[i] : 1));
    this.rvWeights = RV_WEIGHTS.map((w, i) => w * c[i] * (f ? f[i] : 1));
  }

  /** Feed a measured RR sequence (s) instead of generated sinus intervals; null to stop. */
  setRrSequence(rr: number[] | null): void {
    this.rrSequence = rr && rr.length ? rr : null;
    this.rrIndex = 0;
  }

  get rhythm() {
    return this.params.rhythm;
  }

  /**
   * Whether consecutive beats repeat exactly (so steady state can be detected
   * beat to beat). Irregular rhythms are judged over many beats instead.
   */
  isRegular(): boolean {
    const r = this.params.rhythm;
    const locked =
      (r.atrial === "sinus" && r.ventricular === "conducted" && (r.av === "normal" || r.av === "first-degree")) ||
      (r.atrial === "sinus" && (r.ventricular === "paced-rv" || r.ventricular === "crt") && r.pacingTracking) ||
      (r.atrial === "flutter" && r.ventricular === "conducted" && r.flutterRatio > 0 && (r.av === "normal" || r.av === "first-degree")) ||
      r.ventricular === "svt" ||
      r.ventricular === "junctional";
    return locked && r.hrvSd === 0 && r.rsa === 0 && r.sinusPauses === 0 && !r.tachyBrady && r.pacRate === 0 && r.pvcRate === 0 && !this.rrSequence;
  }

  /** Events near time t (generating ahead as needed). */
  events(t: number): { atrial: readonly AtrialEvent[]; ventricular: readonly VentricularEvent[] } {
    while (this.horizon < t + LOOKAHEAD) this.generateChunk();
    const prune = (list: { t: number }[]) => {
      let k = 0;
      while (k < list.length && list[k].t < t - KEEP) k++;
      if (k) list.splice(0, k);
    };
    prune(this.atrialEvents);
    prune(this.ventricularEvents);
    return { atrial: this.atrialEvents, ventricular: this.ventricularEvents };
  }

  /** Chamber activations at time t. */
  activations(t: number): Activations {
    const r = this.params.rhythm;
    const { atrial, ventricular } = this.events(t);
    const ref = this.params.referenceRR;

    let eA = 0;
    if (r.atrial === "af" && r.ventricular !== "svt" && r.ventricular !== "junctional") {
      // Fibrillating atria: a fast, feeble, disorganised flicker that moves no blood.
      eA = 0.06 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 6.2 * t + 1.3 * Math.sin(2 * Math.PI * 0.83 * t)));
    } else {
      for (const a of atrial) {
        const dt = t - a.t - ATRIAL_EMD;
        if (dt <= 0) continue;
        const T = Math.sqrt(clamp(a.interval, 0.2, 1.6) * ref);
        eA = Math.max(eA, a.strength * this.atrialCurve.at(dt, T));
      }
    }

    let eLV = 0, eRV = 0, sLV = 1, sRV = 1;
    if (r.ventricular === "vf") {
      // Fibrillating ventricles: no organised contraction at all. (Any flicker,
      // with one-way valves, would act as a pump.) The ECG shows the chaos.
      eLV = 0;
      eRV = 0;
    } else {
      for (const v of ventricular) {
        const onset = v.t + r.emd;
        if (t - onset < -0.2 || t - onset > 1.4) continue;
        const T = Math.sqrt(clamp(v.rr, 0.25, 1.6) * ref);
        // Regional contractility weights each segment's contribution; dyskinetic segments subtract.
        const lv = Math.max(0, segmentSum(this.lvCurve, t, onset, T, v.pattern.lv, this.lvWeights) / this.normal.peakLV);
        const rv = Math.max(0, segmentSum(this.rvCurve, t, onset, T, v.pattern.rv, this.rvWeights) / this.normal.peakRV);
        if (lv > eLV) { eLV = lv; sLV = v.strength * v.pattern.efficiencyLV; }
        if (rv > eRV) { eRV = rv; sRV = v.strength * v.pattern.efficiencyRV; }
      }
    }
    return { eA, eLV: Math.min(eLV, 1), eRV: Math.min(eRV, 1), strengthLV: sLV, strengthRV: sRV };
  }

  /** The conduction pattern of a normally conducted beat, for display. */
  conductedPattern(): ResolvedPattern {
    return this.conducted();
  }

  // ---------------------------------------------------------------- generation

  private generateChunk(): void {
    const r = this.params.rhythm;
    const end = this.horizon + CHUNK;
    const A: AtrialEvent[] = [];
    const V: VentricularEvent[] = [];
    const retrograde = r.ventricular === "svt" || r.ventricular === "junctional";
    const paced = r.ventricular === "paced-rv" || r.ventricular === "crt";
    const tracking = paced && r.pacingTracking && r.atrial === "sinus";

    if (!retrograde) {
      if (r.atrial === "sinus") this.sinusEvents(A, end);
      else if (r.atrial === "flutter") {
        while (this.nextAtrial < end) {
          const t = this.nextAtrial;
          A.push({ t, kind: "flutter", strength: FLUTTER_STRENGTH, interval: t - this.lastAtrial });
          this.lastAtrial = t;
          this.nextAtrial += 60 / r.flutterRate;
        }
      }
    }

    /** Append a ventricular beat unless it falls in the refractory period of the last one. */
    const add: AddBeat = (ev) => {
      const rr = ev.t - this.lastVentricular;
      if (rr < REFRACTORY) return false;
      let strength = 1;
      const m = this.params.mechanics;
      if (ev.kind !== "pvc" && Number.isFinite(rr)) {
        // Post-extrasystolic potentiation: a long pause strengthens the next beat.
        strength = 1 + m.potentiation * clamp((rr - 1.2 * this.rrRef) / this.rrRef, 0, 1);
        this.rrRef = clamp(0.8 * this.rrRef + 0.2 * rr, 0.3, 2);
      }
      // Bowditch staircase: contractility rises (or, in failing hearts, falls) with rate.
      if (m.forceFrequency !== 0) strength *= clamp(1 + (m.forceFrequency * (60 / this.rrRef - 70)) / 70, 0.5, 1.6);
      V.push({ ...ev, rr: Number.isFinite(rr) ? rr : this.rrRef, strength, n: this.beatCount++ });
      this.lastVentricular = ev.t;
      return true;
    };
    /** A normal beat, possibly followed by premature ventricular beats. */
    const pushV: AddBeat = (ev) => {
      if (!add(ev)) return false;
      this.maybePvc(add, ev.t);
      return true;
    };

    if (r.ventricular === "conducted" && r.av !== "complete" && r.atrial !== "af") {
      for (const a of A) this.conduct(a, pushV);
    } else if (tracking) {
      for (const a of A) pushV({ t: a.t + r.avDelay, kind: "paced", pattern: this.pacedPattern(), pr: r.avDelay });
    } else {
      // An independent ventricular rhythm.
      const next = (): { rr: number; kind: VentricularKind; pattern: ResolvedPattern } | null => {
        switch (r.ventricular) {
          case "conducted":
            if (r.av === "complete") {
              return { rr: 60 / r.escapeRate, kind: "escape", pattern: r.escapeVentricular ? this.focal([{ site: "lv-apex", delay: 0 }]) : this.conducted() };
            }
            // The AV node sets the ventricular response: vagal tone, β-blockers, digoxin slow it.
            return { rr: Math.max(0.3, gamma(this.rng, (60 / r.afRate) * this.dromotropy, r.afIrregularity)), kind: "af", pattern: this.conducted() };
          case "svt":
            return { rr: 60 / r.svtRate, kind: "svt", pattern: this.conducted() };
          case "junctional":
            return { rr: 60 / r.junctionalRate, kind: "junctional", pattern: this.conducted() };
          case "vt":
            return { rr: 60 / r.vtRate, kind: "vt", pattern: this.focal([{ site: r.vtOrigin, delay: 0 }]) };
          case "paced-rv":
          case "crt":
            return { rr: 60 / r.pacingRate, kind: "paced", pattern: this.pacedPattern() };
          case "vf":
            return null;
        }
      };
      for (;;) {
        // Check the chunk end before drawing, so chunking never changes the random sequence.
        if (this.nextVentricular >= end) break;
        const n = next();
        if (!n) break;
        const t = this.nextVentricular;
        if (t >= this.refractoryUntil) pushV({ t, kind: n.kind, pattern: n.pattern, pr: NaN });
        this.nextVentricular = Math.max(t, this.lastVentricular) + n.rr;
      }
      if (retrograde) {
        const delay = r.ventricular === "svt" ? 0.01 : 0.07;
        for (const v of V) {
          if (v.kind === "pvc") continue;
          A.push({ t: v.t + delay, kind: "retrograde", strength: 1, interval: v.rr });
        }
      }
    }

    A.sort((x, y) => x.t - y.t);
    V.sort((x, y) => x.t - y.t);
    this.atrialEvents.push(...A);
    this.ventricularEvents.push(...V);
    this.horizon = end;
  }

  private sinusEvents(A: AtrialEvent[], end: number): void {
    const r = this.params.rhythm;
    while (this.nextAtrial < end) {
      const t = this.nextAtrial;
      A.push({ t, kind: "sinus", strength: 1, interval: t - this.lastAtrial });
      this.lastAtrial = t;
      let rr = this.baseRr(t);
      if (r.hrvSd > 0) {
        this.ar1 = 0.7 * this.ar1 + Math.sqrt(1 - 0.49) * gauss(this.rng) * r.hrvSd;
        rr += this.ar1;
      }
      if (r.rsa > 0) rr *= 1 + r.rsa * Math.sin((2 * Math.PI * t * r.breathRate) / 60);
      if (r.sinusPauses > 0 && this.rng() < r.sinusPauses) rr = r.pauseLength;
      rr = clamp(rr, 0.25, 5);
      if (r.pacRate > 0 && this.rng() < r.pacRate) {
        const tp = t + r.pacCoupling * rr;
        A.push({ t: tp, kind: "pac", strength: 0.9, interval: tp - t });
        this.lastAtrial = tp;
        this.nextAtrial = tp + rr; // the PAC resets the sinus node: no compensatory pause
      } else {
        this.nextAtrial = t + rr;
      }
    }
  }

  private baseRr(t: number): number {
    const r = this.params.rhythm;
    if (this.rrSequence) return this.rrSequence[this.rrIndex++ % this.rrSequence.length];
    if (r.tachyBrady) {
      // A 20 s cycle: 8 s of atrial tachycardia, a long pause as it stops, then sinus bradycardia.
      const phase = t % 20;
      const cycle = Math.floor(t / 20);
      if (phase < 8) return 60 / 140;
      if (this.tachyBradyPaused !== cycle) {
        this.tachyBradyPaused = cycle;
        return 3.2;
      }
      return 60 / 42;
    }
    return 60 / (this.params.heartRate * this.chronotropy);
  }

  /** AV-node conduction of one atrial event. */
  private conduct(a: AtrialEvent, pushV: AddBeat): void {
    const r = this.params.rhythm;
    if (a.kind === "flutter") {
      this.flutterCount++;
      const ratio = r.flutterRatio > 0 ? r.flutterRatio : 2 + Math.floor(this.rng() * 3);
      if (this.flutterCount < ratio) return;
      this.flutterCount = 0;
    }
    const hr = 60 / clamp(a.interval, 0.3, 2);
    // The AV node conducts faster at higher rates.
    let pr = clamp(this.params.prInterval - 0.0006 * (hr - 70), 0.12, 0.22) * this.dromotropy;
    if (r.wpw) pr = 0.1;
    if (r.av === "first-degree") pr = r.prFirstDegree;
    if (r.av === "mobitz-1" || r.av === "mobitz-2") {
      this.mobitzCount++;
      if (this.mobitzCount >= r.mobitzRatio) {
        this.mobitzCount = 0; // this impulse is dropped
        return;
      }
      // Wenckebach: each conducted PR longer than the last, by shrinking steps.
      if (r.av === "mobitz-1") pr += 0.14 * (1 - Math.pow(0.5, this.mobitzCount - 1));
    }
    const t = a.t + pr;
    if (t < this.refractoryUntil) return; // blocked by a preceding PVC: compensatory pause
    pushV({ t, kind: a.kind === "pac" ? "pac" : "conducted", pattern: this.conducted(), pr });
  }

  private maybePvc(add: AddBeat, after: number): void {
    const r = this.params.rhythm;
    if (r.pvcRate <= 0) return;
    this.pvcCount++;
    let fire = false, count = 1;
    switch (r.pvcPattern) {
      case "random":
        fire = this.rng() < r.pvcRate;
        break;
      case "bigeminy":
        fire = true;
        break;
      case "trigeminy":
        fire = this.pvcCount % 2 === 0;
        break;
      case "couplets":
        fire = this.rng() < r.pvcRate;
        count = 2;
        break;
    }
    if (!fire) return;
    let t = after;
    for (let k = 0; k < count; k++) {
      t += r.pvcCoupling * this.rrRef;
      if (!add({ t, kind: "pvc", pattern: this.focal([{ site: r.pvcOrigin, delay: 0 }]), pr: NaN })) return;
      // The next sinus impulse finds the ventricles refractory: a compensatory pause.
      this.refractoryUntil = t + PVC_REFRACTORY;
    }
    this.nextVentricular = Math.max(this.nextVentricular, t + this.rrRef);
  }

  // ---------------------------------------------------------------- patterns

  private conducted(): ResolvedPattern {
    const r = this.params.rhythm;
    const wpw = r.wpw ? { site: r.wpwSite, preexcitation: 0.04 } : undefined;
    return this.resolve(`c:${r.conduction}:${r.cvScale}:${wpw?.site ?? ""}`, conductedPattern(r.conduction, r.cvScale, wpw));
  }

  private focal(sites: { site: SourceSite; delay: number }[]): ResolvedPattern {
    const r = this.params.rhythm;
    return this.resolve(`f:${sites.map((s) => `${s.site}@${s.delay}`).join("+")}:${r.cvScale}`, focalPattern(sites, r.cvScale));
  }

  private pacedPattern(): ResolvedPattern {
    const r = this.params.rhythm;
    const sites =
      r.ventricular === "crt"
        ? [
            { site: "rv-apex" as SourceSite, delay: Math.max(0, r.vvDelay) },
            { site: "lv-lateral" as SourceSite, delay: Math.max(0, -r.vvDelay) },
          ]
        : [{ site: "rv-apex" as SourceSite, delay: 0 }];
    return { ...this.focal(sites), paced: true };
  }

  private resolve(key: string, pattern: ConductionPattern, paced = false): ResolvedPattern {
    let p = this.patternCache.get(key);
    if (!p) {
      const raw = segmentActivation(pattern);
      const efficiency = (w: number[], normalSd: number) => clamp(1 - DYSSYNCHRONY_COST * Math.max(0, weightedSd(raw, w) - normalSd) * 1000, 0.6, 1);
      p = {
        key,
        efficiencyLV: efficiency(LV_WEIGHTS, this.normal.sdLV),
        efficiencyRV: efficiency(RV_WEIGHTS, this.normal.sdRV),
        raw,
        conduction: pattern,
        lv: raw.map((x) => x - this.normal.offLV),
        rv: raw.map((x) => x - this.normal.offRV),
        qrs: qrsDuration(raw),
        paced,
      };
      this.patternCache.set(key, p);
    }
    return p;
  }

  /**
   * Curves and the normal-conduction reference. A normally conducted beat is
   * scaled to peak at exactly 1 and centred on its mean activation time, so
   * the healthy calibration is unchanged; every other pattern is measured
   * against it.
   */
  private build(): void {
    const a = this.params.activation;
    const r = this.params.rhythm;
    this.atrialCurve = new ContractionCurve(a.atrial);
    const ventricular: ActivationShape = { ...a.ventricular, fall: a.ventricular.fall * (r.qtc / 0.4) };
    this.rvCurve = new ContractionCurve(ventricular);
    this.lvCurve = a.lvRelaxation === 1 ? this.rvCurve : new ContractionCurve(ventricular, RELAXATION_LAG * Math.max(0, a.lvRelaxation - 1));
    this.patternCache.clear();
    const raw = segmentActivation(conductedPattern("normal", 1));
    const mean = (w: number[]) => w.reduce((s, x, i) => s + x * raw[i], 0);
    const offLV = mean(LV_WEIGHTS), offRV = mean(RV_WEIGHTS);
    const T = this.params.referenceRR;
    const peak = (curve: ContractionCurve, w: number[], off: number) => {
      let p = 0;
      for (let t = -0.2; t < 1; t += 0.0005) p = Math.max(p, segmentSum(curve, t, 0, T, raw.map((x) => x - off), w));
      return p;
    };
    this.weighSegments();
    this.normal = {
      offLV,
      offRV,
      peakLV: peak(this.lvCurve, LV_WEIGHTS, offLV),
      peakRV: peak(this.rvCurve, RV_WEIGHTS, offRV),
      sdLV: weightedSd(raw, LV_WEIGHTS),
      sdRV: weightedSd(raw, RV_WEIGHTS),
    };
  }
}

/** Relaxation lag (normalised time) per unit of lvRelaxation above 1. */
const RELAXATION_LAG = 0.03;

/** Contractility lost per ms of activation-time spread (weighted SD) beyond normal conduction. */
const DYSSYNCHRONY_COST = 0.004;

function weightedSd(x: number[], w: number[]): number {
  const total = w.reduce((a, b) => a + b, 0);
  const mean = w.reduce((a, wi, i) => a + wi * x[i], 0) / total;
  return Math.sqrt(w.reduce((a, wi, i) => a + wi * (x[i] - mean) ** 2, 0) / total);
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

/** Seeded PRNG (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(rng: () => number): number {
  const u = Math.max(1e-12, rng()), v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Gamma-distributed sample with the given mean and coefficient of variation (Marsaglia–Tsang). */
function gamma(rng: () => number, mean: number, cv: number): number {
  const k = 1 / (cv * cv);
  const theta = mean / k;
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x: number, v: number;
    do {
      x = gauss(rng);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = rng();
    if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v * theta;
  }
}
