/**
 * Closed-loop 0-D circulation.
 *
 *   pulmonary veins → LA ─mitral→ LV ─aortic→ aorta ─(Zc, L)→ systemic arteries
 *        ↑                                                          │ (SVR)
 *   pulmonary arteries ←pulmonary─ RV ←tricuspid─ RA ←──── systemic veins
 *
 * Chambers are time-varying elastances; valves open and close with pressure
 * and carry Bernoulli losses plus blood inertia; vessels are compliances joined
 * by resistances. Around that loop:
 *
 *  - the heart sits in a pericardium, and the heart and lungs in the thorax:
 *    pericardial pressure (from heart volume plus any effusion) and
 *    intrathoracic pressure (breathing, ventilation, strain) add to every
 *    chamber; intrathoracic pressure also to the pulmonary vessels and
 *    proximal aorta, abdominal pressure to the systemic veins;
 *  - the septum couples the ventricles: it bows by how far the transseptal
 *    gradient departs from normal, so one ventricle's pressure or volume load
 *    changes the other's filling (interdependence, the D-shaped septum);
 *  - shunts (VSD, ASD, PFO, PDA, AV fistula) are orifices or conductances
 *    whose flow follows the pressure difference, so direction is emergent;
 *  - oxygen saturation is carried with every flow, loaded in the lungs and
 *    unloaded in the systemic capillaries;
 *  - an autonomic state scales rate, AV conduction, contractility and
 *    vascular tone, with an optional baroreflex holding mean pressure;
 *  - coronary supply and demand are compared beat by beat, per territory.
 *
 * Solver: semi-implicit, fixed step DT. Each valve's flow equation is solved
 * implicitly (a closed-form quadratic), which keeps valve closure stable at any
 * speed; the septal position is solved implicitly each step (Newton); volumes
 * update explicitly from the flows, so blood volume is conserved to rounding
 * error by construction.
 */
import { perfusionTargets, type PerfusionState } from "./coronary";
import { LV_WEIGHTS } from "./conduction";
import { ecgValue } from "./ecg";
import { ATRIAL_EMD, RhythmEngine, type VentricularEvent } from "./rhythm";
import type { ChamberParams, CirculationParams, ValveParams, VesselParams } from "./params";

/** Integration step, s. */
export const DT = 1e-4;

/** ρ/2 for blood (1.06 g/cm³): Bernoulli Δp = BERNOULLI · v², mmHg per (cm/s)². */
const BERNOULLI = 3.975e-4;
/** ρ for blood in mmHg·s²/cm²: valve inertance L = INERTANCE · length / area, mmHg·s²/mL. */
const INERTANCE = 7.95e-4;
/** Below this effective area (cm²) a valve is sealed and passes no flow. */
const AREA_SEALED = 1e-6;

export type ValveId = "mitral" | "aortic" | "tricuspid" | "pulmonary";
export const VALVE_IDS: readonly ValveId[] = ["mitral", "aortic", "tricuspid", "pulmonary"];

/** One valve's opening state, effective area and flow (positive = forward). */
export class Valve {
  /** 0 = shut, 1 = fully open. */
  zeta = 0;
  /** Flow, mL/s; negative is regurgitation. */
  q = 0;
  /** Effective orifice area, cm². */
  area = 0;

  constructor(public params: ValveParams) {
    this.area = params.areaClosed;
  }

  /**
   * Advance by dt under transvalvular pressure dp (upstream − downstream).
   * `openLimit` caps the open area for this step (a dynamic obstruction in series);
   * `leak` adds to the closed area (a leaflet pulled off coaptation).
   */
  step(dp: number, dt: number, openLimit = Infinity, leak = 0): void {
    const p = this.params;
    // Exact exponential update for constant dp over the step: stable for any dp.
    if (dp > 0) this.zeta = 1 - (1 - this.zeta) * Math.exp(-p.kOpen * dp * dt);
    else this.zeta *= Math.exp(p.kClose * dp * dt);

    const closed = p.areaClosed + leak;
    const open = Math.max(closed, Math.min(p.areaOpen, openLimit));
    const area = closed + (open - closed) * this.zeta;
    this.area = area;
    if (area < AREA_SEALED) {
      this.q = 0;
      return;
    }
    // L dq/dt = dp − B·q|q|, implicit in q:  a·q|q| + q − c = 0.
    const L = (INERTANCE * p.length) / area;
    const a = (dt * BERNOULLI) / (area * area * L);
    const c = this.q + (dt * dp) / L;
    // Cancellation-free root of the quadratic.
    this.q = (Math.sign(c) * 2 * Math.abs(c)) / (1 + Math.sqrt(1 + 4 * a * Math.abs(c)));
  }

  /** Mean jet velocity through the orifice, m/s (0 when sealed). */
  get velocity(): number {
    return this.area < AREA_SEALED ? 0 : this.q / this.area / 100;
  }
}

/** Volume over which elastic recoil fades, mL. */
const RECOIL_VOLUME = 40;

/**
 * Transmural chamber pressure: the passive curve, raised toward the active
 * (end-systolic) line as the chamber activates. `strength` scales
 * contractility for one beat (potentiation, Frank–Starling, autonomic
 * inotropy). Activation only ever adds tension: a stiff chamber whose passive
 * pressure exceeds its active line (a stiff atrium) contracts without its
 * pressure falling.
 */
function chamberPressure(c: ChamberParams, v: number, e: number, strength = 1): number {
  let passive = c.edA * (Math.exp(c.edB * (v - c.v0)) - 1);
  if (c.recoil) passive -= c.recoil * Math.exp(-(v - c.v0) / RECOIL_VOLUME);
  const active = c.ees * strength * (v - c.v0);
  return active > passive ? passive + e * (active - passive) : passive;
}

/** dP/dV of chamberPressure. */
function chamberSlope(c: ChamberParams, v: number, e: number, strength = 1): number {
  let passive = c.edA * (Math.exp(c.edB * (v - c.v0)) - 1);
  let slope = c.edA * c.edB * Math.exp(c.edB * (v - c.v0));
  if (c.recoil) {
    passive -= c.recoil * Math.exp(-(v - c.v0) / RECOIL_VOLUME);
    slope += (c.recoil / RECOIL_VOLUME) * Math.exp(-(v - c.v0) / RECOIL_VOLUME);
  }
  const active = c.ees * strength * (v - c.v0);
  return active > passive ? slope + e * (c.ees * strength - slope) : slope;
}

/** What a completed beat was, electrically. */
export interface BeatInfo {
  /** Atrial mechanical onset that ended this beat's diastole (NaN: none — AF, VF). */
  nextAtrialOnset: number;
  /** QRS duration and PR interval of the beat, s (PR NaN when not conducted). */
  qrs: number;
  pr: number;
  kind: VentricularEvent["kind"] | "none";
  /** Electrical onset of this beat's QRS, s (NaN when none). */
  qrsOnset: number;
  /** False for fixed analysis windows when there are no organised beats (VF). */
  organised: boolean;
  /** Share of LV contraction lost to ischaemia (coronary supply < demand) during the beat. */
  ischaemia: number;
}

/** With no organised ventricular beats, analyse fixed windows of this length, s. */
const PSEUDO_WINDOW = 1;
/** Healthy mean aortic pressure, mmHg: the Anrep effect's reference afterload. */
const REFERENCE_AORTIC_MEAN = 93;
/** End-diastolic volume at which the extra Frank–Starling gain is neutral: the healthy calibration, mL. */
const REFERENCE_EDV = 141;
/**
 * The healthy RV/LV pressure ratio, relaxed and contracted (steady through
 * each phase of a normal beat, 0.25 → 0.17): the septum sits in its normal
 * position while RV pressure is this share of LV pressure.
 */
const SEPTAL_RATIO_DIA = 0.25;
const SEPTAL_RATIO_SYS = 0.17;
/** 1 cmH₂O in mmHg. */
const CM_H2O = 0.7355;
/** Inspiration: a sin² bump over this share of the breath, starting half-way through the breathing clock. */
const INSPIRATION = 0.4;
/** Rise in abdominal pressure on inspiration, as a share of the fall in pleural pressure. */
const ABDOMINAL_SHARE = 0.25;
/** Valsalva: strain for this long in every cycle, s. */
const VALSALVA_STRAIN = 15;
const VALSALVA_CYCLE = 45;
/**
 * Oxygen mixing: the heart chambers, aorta and pulmonary artery mix their
 * whole volume (they fill from several sources at different moments — atrium
 * and shunt — so each must hold what it received). The large reservoirs
 * (systemic arteries and veins, pulmonary veins) each fill from one steady
 * source, so their steady saturation does not depend on their volume: they
 * mix a fifth of it, to settle in seconds rather than minutes.
 */
const O2_MIX = [1, 1, 1, 0.2, 0.2, 1, 1, 1, 0.2];
/** mL O₂ carried per g of saturated haemoglobin. */
const HUFNER = 1.34;
/** Baroreflex: MAP sensing and effector time constants (s), sympathetic drive per unit fractional MAP error. */
const BARO_SENSE = 1;
const BARO_EFFECT = 4;
const BARO_SLOPE = 6;
/** Wave reflection: characteristic impedance that turns ejected flow into a forward pressure wave, mmHg·s/mL. */
const WAVE_IMPEDANCE = 0.05;
/** How far a territory's perfusion moves toward its target each beat. */
const PERFUSION_RATE = 0.35;

/** A shunt is an orifice that never closes: open and closed areas are equal. */
function shuntParams(area: number, length = 1): ValveParams {
  const a = Math.max(area, 1e-9);
  return { areaOpen: a, areaClosed: a, length, kOpen: 25, kClose: 40 };
}

/** A patent foramen ovale is a flap: it opens only when RA pressure exceeds LA. */
function flapParams(area: number): ValveParams {
  return { areaOpen: Math.max(area, 1e-9), areaClosed: 0, length: 0.5, kOpen: 25, kClose: 40 };
}

/** Below its unstressed volume a vessel collapses: pressure levels off at −COLLAPSE_FLOOR instead of falling linearly. */
const COLLAPSE_FLOOR = 3;

function vesselPressure(c: VesselParams, v: number, unstressedShift = 0): number {
  const x = v - c.vUnstressed - unstressedShift;
  if (x >= 0) return x / c.compliance;
  // Smooth (same slope at x = 0) and bounded: a collapsed vessel cannot suck.
  return -COLLAPSE_FLOOR * (1 - Math.exp(x / (COLLAPSE_FLOOR * c.compliance)));
}

function vesselVolume(c: VesselParams, p: number): number {
  return c.vUnstressed + c.compliance * p;
}

/** Oxygen compartments. */
const O2 = { la: 0, lv: 1, ao: 2, sa: 3, sv: 4, ra: 5, rv: 6, pa: 7, pv: 8 } as const;

/** Effective autonomic outputs. */
export interface AutonomicEffect {
  /** Sinus-rate multiplier. */
  chronotropy: number;
  /** AV-node delay multiplier (> 1 slower). */
  dromotropy: number;
  /** Contractility multiplier. */
  inotropy: number;
  /** Systemic resistance multiplier. */
  vasomotor: number;
  /** Change in systemic venous unstressed volume, mL (negative: venoconstriction mobilises blood). */
  venous: number;
}

export class Circulation {
  t = 0;

  // Volumes, mL.
  vLA = 50;
  vLV = 130;
  vRA = 50;
  vRV = 140;
  vAo: number;
  vSA: number;
  vSV: number;
  vPA: number;
  vPV: number;

  // Pressures, mmHg (derived from volumes each step).
  pLA = 0;
  pLV = 0;
  pRA = 0;
  pRV = 0;
  pAo = 0;
  pSA = 0;
  pSV = 0;
  pPA = 0;
  pPV = 0;
  /** Intrathoracic and abdominal pressure (deviation from the resting baseline), pericardial pressure, mmHg. */
  pTh = 0;
  pAbd = 0;
  pPeri = 0;
  /** Septal position, mL: > 0 bowed further into the RV than normal, < 0 flattened toward the LV. */
  xSpt = 0;

  // Activations, 0–1, and this beat's contractility scale per ventricle.
  eA = 0;
  eLV = 0;
  eRV = 0;
  strengthLV = 1;
  strengthRV = 1;

  /** Flows, mL/s: proximal aorta → systemic arteries; systemic and pulmonary capillaries; venous return; AV fistula. */
  qAoChar = 0;
  qSys = 0;
  qPul = 0;
  qVen = 0;
  qFistula = 0;
  /** Shunt orifices (positive: LV → RV, LA → RA, RA → LA, aorta → PA). */
  readonly vsd: Valve;
  readonly asd: Valve;
  readonly pfo: Valve;
  readonly pda: Valve;
  /** 0–1: how far systolic anterior motion is currently obstructing the LV outflow. */
  sam = 0;
  /** Oxygen saturation (0–1) by compartment: la, lv, ao, sa, sv, ra, rv, pa, pv. */
  readonly saturation = new Float64Array([0.98, 0.98, 0.98, 0.98, 0.75, 0.75, 0.75, 0.75, 0.98]);
  /** Coronary perfusion multiplier per segment (1 = fully perfused). */
  readonly perfusion = new Float64Array(21).fill(1);
  /** Baroreflex output: > 0 sympathetic, < 0 vagal. */
  reflex = 0;
  /** Current autonomic effect (static tone, drugs and reflex). */
  autonomic: AutonomicEffect = { chronotropy: 1, dromotropy: 1, inotropy: 1, vasomotor: 1, venous: 0 };

  /** Frank–Starling contractility factor for the current beat (set at its onset). */
  private starling = 1;
  /** Anrep (slow force response) LV contractility factor, updated beat by beat. */
  private anrep = 1;
  private aoIntegral = 0;
  private aoTime = 0;
  private mapSensed: number;
  /** Ring buffer of aortic valve flow (1 kHz) for wave reflection. */
  private readonly reflectHistory = new Float64Array(1024);
  private reflectHead = 0;
  private stepCount = 0;
  private readonly o2Delta = new Float64Array(9);
  private readonly o2Volumes = new Float64Array(9);
  /** Per-beat coronary inputs, accumulated through the beat. */
  private beat = { lvsp: 0, rvsp: 0, aoDia: 0, aoDiaTime: 0, ao: 0, rvDia: 0, rvDiaTime: 0, time: 0, lvedp: 0, lvEdv: 0 };

  readonly valves: Record<ValveId, Valve>;
  readonly rhythm: RhythmEngine;

  private lastOnset = -Infinity;
  private openBeat: VentricularEvent | null = null;

  /** Current parameters; replace them with setParams(). */
  params: CirculationParams;

  constructor(params: CirculationParams) {
    this.params = params;
    const v = params.vessels;
    // Start near a plausible resting state; a few beats settle the rest.
    this.vAo = vesselVolume(v.aorta, 90);
    this.vSA = vesselVolume(v.sysArt, 88);
    this.vPA = vesselVolume(v.pulArt, 15);
    this.vPV = vesselVolume(v.pulVen, 8);
    // The systemic veins hold whatever blood the rest does not: this fixes the total.
    this.vSV = 0;
    this.vSV = params.bloodVolume - this.totalVolume;
    if (this.vSV < v.sysVen.vUnstressed * 0.5) throw new Error(`bloodVolume ${params.bloodVolume} mL is too low`);

    this.valves = {
      mitral: new Valve(params.valves.mitral),
      aortic: new Valve(params.valves.aortic),
      tricuspid: new Valve(params.valves.tricuspid),
      pulmonary: new Valve(params.valves.pulmonary),
    };
    this.vsd = new Valve(shuntParams(params.shunts.vsd));
    this.asd = new Valve(shuntParams(params.shunts.asd, 0.5));
    this.pfo = new Valve(flapParams(params.shunts.pfo));
    this.pda = new Valve(shuntParams(params.shunts.pda, 1));
    this.mapSensed = params.autonomic.setPoint;
    this.autonomic = autonomicEffect(params, 0);
    this.rhythm = new RhythmEngine(params);
    this.applyAutonomicToRhythm();
    this.updatePressures();
  }

  /**
   * Swap in new parameters mid-run. Valve states, volumes and flows carry
   * over, so the heart responds from where it is, as it would to a real
   * change. A change in blood volume is added to (or taken from) the veins.
   */
  setParams(params: CirculationParams): void {
    const dv = params.bloodVolume - this.totalVolume;
    this.params = params;
    for (const id of VALVE_IDS) this.valves[id].params = params.valves[id];
    this.vsd.params = shuntParams(params.shunts.vsd);
    this.asd.params = shuntParams(params.shunts.asd, 0.5);
    this.pfo.params = flapParams(params.shunts.pfo);
    this.pda.params = shuntParams(params.shunts.pda, 1);
    if (params.autonomic.baroreflex === 0) this.reflex = 0;
    this.autonomic = autonomicEffect(params, this.reflex);
    this.applyAutonomicToRhythm();
    this.rhythm.setParams(params, this.t);
    this.vSV += dv;
    this.updatePressures();
  }

  /** Total blood volume, mL. Constant for a closed loop. */
  get totalVolume(): number {
    return this.vLA + this.vLV + this.vRA + this.vRV + this.vAo + this.vSA + this.vSV + this.vPA + this.vPV;
  }

  /**
   * Whether consecutive beats repeat exactly: a regular rhythm with no
   * breathing or manoeuvre modulating them.
   */
  isRegular(): boolean {
    return this.rhythm.isRegular() && this.params.thorax.breathing === "none" && this.params.thorax.valsalva === 0;
  }

  /** Slow processes (reflexes, oxygen mixing through shunts, coronary feedback) need longer to settle. */
  get hasSlowDynamics(): boolean {
    const p = this.params;
    const s = p.shunts;
    const c = p.coronary;
    return (
      p.autonomic.baroreflex > 0 ||
      s.vsd > 0 || s.asd > 0 || s.pfo > 0 || s.pda > 0 || s.avFistula > 0 ||
      p.oxygen.pulmonaryShunt > 0 || p.oxygen.alveolarSaturation < 0.98 ||
      c.lad > 0 || c.lcx > 0 || c.rca > 0 || c.flowReserve < 4 || this.perfusion.some((x) => x < 0.999)
    );
  }

  /**
   * Advance by `seconds` of simulated time. `onStep` runs after every step;
   * `onBeat` runs when a ventricular beat completes, with the finished beat's
   * window [start, end) and what it was electrically.
   */
  advance(seconds: number, onStep?: (c: Circulation) => void, onBeat?: (start: number, end: number, info: BeatInfo) => void): void {
    const steps = Math.round(seconds / DT);
    for (let i = 0; i < steps; i++) {
      this.step();
      onStep?.(this);
      if (onBeat) this.detectBeat(onBeat);
    }
  }

  step(): void {
    const dt = DT;
    const p = this.params;
    this.updateExternal();
    this.updateAutonomic(dt);
    this.updateActivation();
    this.updatePressures();

    const { mitral, aortic, tricuspid, pulmonary } = this.valves;
    // SAM pulls the anterior mitral leaflet off coaptation: a mid-late systolic leak.
    mitral.step(this.pLA - this.pLV, dt, Infinity, p.lvot.obstructive ? p.lvot.samLeak * this.sam : 0);
    // Dynamic LVOT obstruction: the emptier the LV, the more the mitral leaflet is drawn into the outflow.
    let lvotLimit = Infinity;
    const o = p.lvot;
    if (o.obstructive) {
      const f = Math.min(1, Math.max(0, (this.vLV - o.samFullVolume) / (o.samStartVolume - o.samFullVolume)));
      this.sam = aortic.q > 0 ? 1 - f : 0;
      lvotLimit = o.minArea + (o.restArea - o.minArea) * f;
    } else this.sam = 0;
    aortic.step(this.pLV - this.pAo, dt, lvotLimit);
    tricuspid.step(this.pRA - this.pRV, dt);
    pulmonary.step(this.pRV - this.pPA, dt);
    const sh = p.shunts;
    if (sh.vsd > 0) this.vsd.step(this.pLV - this.pRV, dt);
    if (sh.asd > 0) this.asd.step(this.pLA - this.pRA, dt);
    if (sh.pfo > 0) this.pfo.step(this.pRA - this.pLA, dt);
    if (sh.pda > 0) this.pda.step(this.pAo - this.pPA, dt);

    // Proximal aorta outflow through characteristic impedance and inertance (linear, implicit);
    // a coarctation adds a Bernoulli loss, taken semi-implicitly from the last step's flow.
    const L = p.aortaInertance;
    let zc = p.resistances.aortaChar;
    if (p.aorta.coarctation > 0) zc += (BERNOULLI / (p.aorta.coarctation * p.aorta.coarctation)) * Math.abs(this.qAoChar);
    this.qAoChar = (this.qAoChar + (dt * (this.pAo - this.pSA)) / L) / (1 + (dt * zc) / L);

    const r = p.resistances;
    this.qSys = (this.pSA - this.pSV) / (r.systemic * this.autonomic.vasomotor);
    this.qVen = (this.pSV - this.pRA) / r.venousReturn;
    this.qPul = (this.pPA - this.pPV) / (r.pulmonary * this.lungResistanceFactor());
    const qPulVen = (this.pPV - this.pLA) / r.pulVenous;
    this.qFistula = sh.avFistula > 0 ? ((sh.avFistula * 1000) / 60 / 90) * (this.pSA - this.pSV) : 0;

    const qVsd = sh.vsd > 0 ? this.vsd.q : 0;
    const qAsd = sh.asd > 0 ? this.asd.q : 0;
    const qPfo = sh.pfo > 0 ? this.pfo.q : 0;
    const qPda = sh.pda > 0 ? this.pda.q : 0;
    this.vLA += dt * (qPulVen - mitral.q - qAsd + qPfo);
    this.vLV += dt * (mitral.q - aortic.q - qVsd);
    this.vAo += dt * (aortic.q - this.qAoChar - qPda);
    this.vSA += dt * (this.qAoChar - this.qSys - this.qFistula);
    this.vSV += dt * (this.qSys + this.qFistula - this.qVen);
    this.vRA += dt * (this.qVen - tricuspid.q + qAsd - qPfo);
    this.vRV += dt * (tricuspid.q - pulmonary.q + qVsd);
    this.vPA += dt * (pulmonary.q - this.qPul + qPda);
    this.vPV += dt * (this.qPul - qPulVen);

    this.updateOxygen(dt, qPulVen, qVsd, qAsd, qPfo, qPda);
    this.accumulateBeat(dt);
    if (++this.stepCount % 10 === 0) {
      this.reflectHistory[this.reflectHead] = aortic.q;
      this.reflectHead = (this.reflectHead + 1) % this.reflectHistory.length;
    }
    this.aoIntegral += this.pAo * dt;
    this.aoTime += dt;
    this.t += dt;
  }

  /** The synthetic ECG at the current time (mV). */
  get ecg(): number {
    const { atrial, ventricular } = this.rhythm.events(this.t);
    return ecgValue(this.t, atrial, ventricular, this.params.rhythm);
  }

  /** Systemic arterial and systemic venous oxygen saturation, 0–1. */
  get saO2(): number {
    return this.saturation[O2.sa];
  }
  get svO2(): number {
    return this.saturation[O2.sv];
  }

  /** Breathing phase 0–1 and inspiratory drive 0–1 (a sin² bump in the second half of each breath). */
  inspiration(): number {
    const period = 60 / this.params.rhythm.breathRate;
    const phase = (this.t % period) / period - 0.5;
    return phase >= 0 && phase < INSPIRATION ? Math.sin((Math.PI * phase) / INSPIRATION) ** 2 : 0;
  }

  // ---------------------------------------------------------------- external pressures

  private updateExternal(): void {
    const th = this.params.thorax;
    let pTh = 0, pAbd = 0;
    if (th.breathing === "spontaneous") {
      // Deviation from the resting mean (which the calibration already includes):
      // pleural pressure falls on inspiration while the descending diaphragm raises abdominal pressure.
      const drive = this.inspiration() - INSPIRATION / 2;
      pTh = -th.swing * drive;
      pAbd = ABDOMINAL_SHARE * th.swing * drive;
    } else if (th.breathing === "ventilated") {
      pTh = th.transmission * this.airwayPressure() * CM_H2O;
      pAbd = 0.3 * pTh;
    }
    if (th.valsalva > 0 && this.t % VALSALVA_CYCLE < VALSALVA_STRAIN) {
      // Strain squeezes the chest fully but only the abdominal share of the systemic veins:
      // blood returning from the head and limbs is dammed back.
      pTh += th.valsalva;
      pAbd += ABDOMINAL_SHARE * th.valsalva;
    }
    this.pTh = pTh;
    this.pAbd = pAbd;
    const pc = this.params.pericardium;
    const volume = this.vLA + this.vLV + this.vRA + this.vRV + pc.effusion;
    this.pPeri = Math.max(0, Math.exp(Math.min(6, (volume - pc.volume) / pc.stiffness)) - 1);
  }

  /** Airway pressure under ventilation, cmH₂O. */
  private airwayPressure(): number {
    const th = this.params.thorax;
    return th.breathing === "ventilated" ? th.peep + th.drivingPressure * this.inspiration() : 0;
  }

  /** Lung inflation squeezes the alveolar vessels: PVR rises with airway pressure. */
  private lungResistanceFactor(): number {
    return 1 + 0.012 * this.airwayPressure();
  }

  // ---------------------------------------------------------------- autonomic

  private updateAutonomic(dt: number): void {
    const a = this.params.autonomic;
    if (a.baroreflex > 0) {
      const map = this.pSA; // systemic arterial pressure, mean-filtered below
      this.mapSensed += (dt / BARO_SENSE) * (map - this.mapSensed);
      const target = Math.min(1.5, Math.max(-1, (a.baroreflex * BARO_SLOPE * (a.setPoint - this.mapSensed)) / a.setPoint));
      this.reflex += (dt / BARO_EFFECT) * (target - this.reflex);
    }
    if (this.stepCount % 50 === 0) {
      this.autonomic = autonomicEffect(this.params, this.reflex);
      this.applyAutonomicToRhythm();
    }
  }

  private applyAutonomicToRhythm(): void {
    this.rhythm.chronotropy = this.autonomic.chronotropy;
    this.rhythm.dromotropy = this.autonomic.dromotropy;
  }

  // ---------------------------------------------------------------- chambers

  private updateActivation(): void {
    const a = this.rhythm.activations(this.t);
    this.eA = a.eA;
    this.eLV = a.eLV;
    this.eRV = a.eRV;
    const ino = this.autonomic.inotropy;
    this.strengthLV = a.strengthLV * this.starling * this.anrep * ino;
    this.strengthRV = a.strengthRV * this.starling * ino;
  }

  private updatePressures(): void {
    const { chambers: c, vessels: v, pericardium: pc } = this.params;
    const heart = this.pPeri + (1 - pc.insulation) * this.pTh;
    const ino = this.autonomic.inotropy;
    this.pLA = chamberPressure(c.la, this.vLA, this.eA, ino) + heart;
    this.pRA = chamberPressure(c.ra, this.vRA, this.eA, ino) + heart;
    this.solveSeptum();
    this.pLV = chamberPressure(c.lv, this.vLV - this.xSpt, this.eLV, this.strengthLV) + heart;
    this.pRV = chamberPressure(c.rv, this.vRV + this.xSpt, this.eRV, this.strengthRV) + heart;
    let reflected = 0;
    const a = this.params.aorta;
    if (a.reflection > 0) {
      const back = Math.round(a.reflectionDelay * 1000);
      const i = (this.reflectHead - back + 2 * this.reflectHistory.length) % this.reflectHistory.length;
      reflected = a.reflection * WAVE_IMPEDANCE * Math.max(0, this.reflectHistory[i]);
    }
    this.pAo = vesselPressure(v.aorta, this.vAo) + this.pTh + reflected;
    this.pSA = vesselPressure(v.sysArt, this.vSA);
    this.pSV = vesselPressure(v.sysVen, this.vSV, this.autonomic.venous) + this.pAbd;
    this.pPA = vesselPressure(v.pulArt, this.vPA) + this.pTh;
    this.pPV = vesselPressure(v.pulVen, this.vPV) + this.pTh;
  }

  /**
   * Septal position: x = X·tanh(D / (Eₛ·X)), where D = ρ·P_LV − P_RV is how far
   * RV pressure sits below its normal share ρ of LV pressure (with the septum
   * at x), Eₛ the septum's activation-dependent stiffness and X its travel.
   * The LV free wall then holds V_LV − x and the RV free wall V_RV + x: a
   * pressure- or volume-loaded RV pushes the septum toward the LV (x < 0),
   * stiffening the LV's filling. Newton from the last step's position.
   */
  private solveSeptum(): void {
    const { chambers: c, septum: s } = this.params;
    const e = this.eLV;
    const Es = e * s.stiffnessSys + (1 - e) * s.stiffnessDia;
    const rho = SEPTAL_RATIO_DIA + (SEPTAL_RATIO_SYS - SEPTAL_RATIO_DIA) * e;
    const X = s.maxShift;
    let x = this.xSpt;
    for (let k = 0; k < 6; k++) {
      const vl = this.vLV - x, vr = this.vRV + x;
      const D = rho * chamberPressure(c.lv, vl, this.eLV, this.strengthLV) - chamberPressure(c.rv, vr, this.eRV, this.strengthRV);
      const th = Math.tanh(D / (Es * X));
      const h = x - X * th;
      if (Math.abs(h) < 1e-5) break;
      const dD = -(rho * chamberSlope(c.lv, vl, this.eLV, this.strengthLV) + chamberSlope(c.rv, vr, this.eRV, this.strengthRV));
      x -= h / (1 - ((1 - th * th) * dD) / Es);
    }
    this.xSpt = x;
  }

  // ---------------------------------------------------------------- oxygen

  /**
   * Carry saturation with every flow (well-mixed compartments), load oxygen in
   * the lungs and unload it in the systemic capillaries.
   */
  private updateOxygen(dt: number, qPulVen: number, qVsd: number, qAsd: number, qPfo: number, qPda: number): void {
    const S = this.saturation;
    const ox = this.params.oxygen;
    const d = this.o2Delta;
    d.fill(0);
    const move = (from: number, to: number, q: number, carried = S[from], back = S[to]) => {
      if (q > 0) d[to] += q * (carried - S[to]);
      else if (q < 0) d[from] += -q * (back - S[from]);
    };
    const v = this.valves;
    move(O2.pv, O2.la, qPulVen);
    move(O2.la, O2.lv, v.mitral.q);
    move(O2.lv, O2.ao, v.aortic.q);
    move(O2.ao, O2.sa, this.qAoChar);
    // Systemic capillaries: extraction = VO₂ / (flow × O₂ capacity).
    const capacity = (HUFNER * ox.hb) / 100; // mL O₂ per mL blood
    if (this.qSys > 0) {
      const extraction = ox.vo2 / 60 / (this.qSys * capacity);
      move(O2.sa, O2.sv, this.qSys, Math.max(0.02, S[O2.sa] - extraction));
    }
    move(O2.sa, O2.sv, this.qFistula);
    move(O2.sv, O2.ra, this.qVen);
    move(O2.ra, O2.rv, v.tricuspid.q);
    move(O2.rv, O2.pa, v.pulmonary.q);
    // Lungs: end-capillary blood saturates, apart from any intrapulmonary shunt.
    const lung = (1 - ox.pulmonaryShunt) * ox.alveolarSaturation + ox.pulmonaryShunt * S[O2.pa];
    if (this.qPul > 0) move(O2.pa, O2.pv, this.qPul, lung);
    move(O2.lv, O2.rv, qVsd);
    move(O2.la, O2.ra, qAsd);
    move(O2.ra, O2.la, qPfo);
    move(O2.ao, O2.pa, qPda);
    const vols = this.o2Volumes;
    vols[0] = this.vLA; vols[1] = this.vLV; vols[2] = this.vAo; vols[3] = this.vSA; vols[4] = this.vSV;
    vols[5] = this.vRA; vols[6] = this.vRV; vols[7] = this.vPA; vols[8] = this.vPV;
    for (let i = 0; i < 9; i++) S[i] = Math.min(1, Math.max(0, S[i] + (dt * d[i]) / Math.max(1, vols[i] * O2_MIX[i])));
  }

  // ---------------------------------------------------------------- beats

  private accumulateBeat(dt: number): void {
    const b = this.beat;
    b.time += dt;
    b.lvsp = Math.max(b.lvsp, this.pLV);
    b.rvsp = Math.max(b.rvsp, this.pRV);
    b.ao += this.pAo * dt;
    if (this.valves.aortic.q <= 0) {
      b.aoDia += this.pAo * dt;
      b.aoDiaTime += dt;
    }
    if (this.valves.pulmonary.q <= 0) {
      b.rvDia += this.pRV * dt;
      b.rvDiaTime += dt;
    }
  }

  /** At a beat's onset: compare the finished beat's coronary supply with its demand, per territory. */
  private updatePerfusion(): void {
    const b = this.beat;
    if (b.time > 0.2 && b.aoDiaTime > 0.02) {
      const state: PerfusionState = {
        heartRate: 60 / b.time,
        lvsp: b.lvsp,
        rvsp: b.rvsp,
        aoDiastolicMean: b.aoDia / b.aoDiaTime,
        aoMean: b.ao / b.time,
        lvedp: b.lvedp,
        rvDiastolicMean: b.rvDiaTime > 0 ? b.rvDia / b.rvDiaTime : 0,
        diastolicFraction: b.aoDiaTime / b.time,
        lvEdv: b.lvEdv,
        inotropy: this.autonomic.inotropy,
      };
      const target = perfusionTargets(this.params.coronary, state);
      let changed = false;
      for (let i = 0; i < 21; i++) {
        const next = this.perfusion[i] + PERFUSION_RATE * (target[i] - this.perfusion[i]);
        if (Math.abs(next - this.perfusion[i]) > 1e-4 || (next === 1) !== (this.perfusion[i] === 1)) changed = true;
        this.perfusion[i] = Math.abs(next - 1) < 1e-4 ? 1 : next;
      }
      if (changed) this.rhythm.setPerfusion(this.perfusion);
    }
    this.beat = { lvsp: 0, rvsp: 0, aoDia: 0, aoDiaTime: 0, ao: 0, rvDia: 0, rvDiaTime: 0, time: 0, lvedp: this.pLV, lvEdv: this.vLV };
  }

  /** Share of LV contraction currently lost to ischaemia. */
  get ischaemia(): number {
    let lost = 0;
    for (let i = 0; i < 17; i++) lost += LV_WEIGHTS[i] * (1 - this.perfusion[i]);
    return lost;
  }

  private detectBeat(onBeat: (start: number, end: number, info: BeatInfo) => void): void {
    const r = this.params.rhythm;
    const { atrial, ventricular } = this.rhythm.events(this.t);
    for (const v of ventricular) {
      // A beat begins when its earliest segment starts to contract (end-diastole).
      const onset = v.t + r.emd + Math.min(...v.pattern.lv);
      if (onset <= this.lastOnset || onset > this.t) continue;
      if (Number.isFinite(this.lastOnset)) this.closeBeat(onBeat, onset, atrial);
      this.lastOnset = onset;
      this.openBeat = v;
      this.updatePerfusion();
      // Frank–Starling beyond the elastance model: contractility follows end-diastolic volume.
      const g = this.params.mechanics.frankStarling;
      this.starling = g === 0 ? 1 : Math.min(1.5, Math.max(0.6, Math.pow(this.vLV / REFERENCE_EDV, g)));
      // Anrep: a raised afterload slowly raises contractility (a quarter of the way each beat).
      const anrep = this.params.mechanics.anrep;
      if (anrep === 0) this.anrep = 1;
      else if (this.aoTime > 0.2) {
        const target = Math.min(1.5, Math.max(0.7, Math.pow(this.aoIntegral / this.aoTime / REFERENCE_AORTIC_MEAN, anrep)));
        this.anrep += 0.25 * (target - this.anrep);
      }
      this.aoIntegral = 0;
      this.aoTime = 0;
    }
    // No organised beats at all (VF): analyse fixed windows so the numbers keep flowing.
    // (Only in VF — a sinus pause or a dropped beat is a long beat, not a missing one.)
    if (r.ventricular === "vf") {
      const since = Number.isFinite(this.lastOnset) ? this.lastOnset : 0;
      if (this.t - since >= PSEUDO_WINDOW) {
        onBeat(since, since + PSEUDO_WINDOW, { nextAtrialOnset: NaN, qrs: NaN, pr: NaN, kind: "none", qrsOnset: NaN, organised: false, ischaemia: this.ischaemia });
        this.lastOnset = since + PSEUDO_WINDOW;
        this.openBeat = null;
      }
    }
  }

  private closeBeat(onBeat: (start: number, end: number, info: BeatInfo) => void, end: number, atrial: readonly { t: number }[]): void {
    const r = this.params.rhythm;
    let nextAtrialOnset = NaN;
    const organisedAtria = !(r.atrial === "af" && r.ventricular !== "svt" && r.ventricular !== "junctional");
    if (organisedAtria) {
      for (const a of atrial) {
        const on = a.t + ATRIAL_EMD;
        if (on > this.lastOnset && on < end) nextAtrialOnset = on;
      }
    }
    const b = this.openBeat;
    onBeat(this.lastOnset, end, {
      nextAtrialOnset,
      qrs: b?.pattern.qrs ?? NaN,
      pr: b?.pr ?? NaN,
      kind: b?.kind ?? "none",
      qrsOnset: b?.t ?? NaN,
      organised: b !== null,
      ischaemia: this.ischaemia,
    });
  }
}

/** Autonomic outputs from static tone, drugs and the baroreflex output `reflex`. */
export function autonomicEffect(p: CirculationParams, reflex: number): AutonomicEffect {
  const a = p.autonomic;
  const sympathetic = a.sympathetic + Math.max(0, reflex);
  const vagal = a.vagal + Math.max(0, -reflex);
  // β-blockade blunts sympathetic effects on the heart, not on the vessels.
  const cardiac = sympathetic * (1 - a.betaBlock);
  return {
    chronotropy: a.hrScale * Math.exp(0.5 * cardiac - 0.45 * vagal),
    dromotropy: (a.avScale * (1 + 0.6 * vagal)) / (1 + 0.3 * Math.max(0, cardiac)),
    inotropy: a.inotropy * (1 + 0.35 * cardiac),
    vasomotor: Math.max(0.3, 1 + 0.15 * sympathetic - 0.1 * vagal),
    venous: -300 * sympathetic,
  };
}
