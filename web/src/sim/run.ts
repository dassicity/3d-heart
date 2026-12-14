/**
 * Drive a Circulation with a Recorder attached and collect per-beat metrics.
 * Shared by the live app and the headless hallmark tests.
 */
import { Circulation, DT } from "./circulation";
import { analyzeBeat, summarizeBeats, type BeatMetrics } from "./metrics";
import type { CirculationParams } from "./params";
import { Recorder } from "./recorder";

/** Recorder sampling interval: every 10 solver steps = 1 kHz. */
export const SAMPLE_EVERY = Math.round(1e-3 / DT);
/** Warm-up for irregular rhythms, and the span their summaries average over, s. */
const IRREGULAR_WARMUP = 30;
const IRREGULAR_SPAN = 20;
/** Warm-up before the beat-agreement check when slow processes are active, s. */
const SLOW_WARMUP = 40;

export class SimulationRun {
  readonly circulation: Circulation;
  readonly recorder: Recorder;
  readonly beats: BeatMetrics[] = [];
  private stepCount = 0;
  /** Beats completed since the run began (the `beats` list keeps only the latest 64). */
  private beatCount = 0;
  private readonly beatListeners: ((m: BeatMetrics) => void)[] = [];

  constructor(params: CirculationParams, recorderCapacity = 10_000) {
    this.circulation = new Circulation(params);
    this.recorder = new Recorder(recorderCapacity);
    this.recorder.push(this.circulation);
  }

  onBeat(listener: (m: BeatMetrics) => void): void {
    this.beatListeners.push(listener);
  }

  advance(seconds: number): void {
    this.circulation.advance(
      seconds,
      (c) => {
        if (++this.stepCount % SAMPLE_EVERY === 0) this.recorder.push(c);
      },
      (start, end, info) => {
        const m = analyzeBeat(this.recorder, start, end, info);
        this.beats.push(m);
        this.beatCount++;
        if (this.beats.length > 64) this.beats.shift();
        for (const l of this.beatListeners) l(m);
      },
    );
  }

  /** Change parameters mid-run and fast-forward to the new steady state. */
  setParams(params: CirculationParams, settle = true): boolean {
    this.circulation.setParams(params);
    return settle ? this.settle() : false;
  }

  /**
   * Metrics for reporting and hallmark checks: the last beat's numbers for a
   * regular rhythm, a many-beat average (with RR and SV variability) otherwise.
   */
  summary(): ReturnType<typeof summarizeBeats> {
    if (this.circulation.isRegular()) return summarizeBeats(this.beats.slice(-4));
    const from = this.circulation.t - IRREGULAR_SPAN;
    const recent = this.beats.filter((b) => b.start >= from);
    return summarizeBeats(recent.length >= 4 ? recent : this.beats.slice(-4));
  }

  get lastBeat(): BeatMetrics | undefined {
    return this.beats[this.beats.length - 1];
  }

  /**
   * Run until two consecutive beats agree (EDV and aortic systolic within
   * `tolerance`), or `maxSeconds` pass. Returns whether a steady state was reached.
   */
  settle(maxSeconds = 60, tolerance = 0.1): boolean {
    // Irregular rhythms (and breathing) never repeat beat for beat: run a fixed warm-up instead.
    if (!this.circulation.isRegular()) {
      this.advance(IRREGULAR_WARMUP);
      return true;
    }
    // Reflexes, oxygen mixing and coronary feedback settle over seconds, not beats.
    if (this.circulation.hasSlowDynamics) this.advance(SLOW_WARMUP);
    const chunk = 0.25;
    // Only beats completed after this call count: earlier ones reflect the old parameters.
    const startCount = this.beatCount;
    for (let t = 0; t < maxSeconds; t += chunk) {
      this.advance(chunk);
      const n = this.beats.length;
      if (this.beatCount - startCount >= 4) {
        const a = this.beats[n - 2], b = this.beats[n - 1];
        // Oxygen mixes more slowly than pressures settle: wait for the venous saturation too.
        if (Math.abs(a.lvEdv - b.lvEdv) < tolerance && Math.abs(a.aoSys - b.aoSys) < tolerance && Math.abs(a.svO2 - b.svO2) < 0.02) return true;
      }
    }
    return false;
  }
}
