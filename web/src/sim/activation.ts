/**
 * Chamber activation e(t) ∈ [0, 1]: 0 fully relaxed, 1 peak contraction.
 *
 * Each contraction follows a double-Hill curve (Stergiopulos et al., 1996),
 * tabulated once for speed. A ventricle's activation is the area-weighted
 * sum of its wall segments' curves, each starting when the electrical wave
 * reaches that segment (conduction.ts). With normal conduction the segments
 * fire within ~80 ms and the sum is one crisp contraction; with a bundle
 * branch block or a paced beat they fire over ~160 ms, and the summed
 * contraction is lower, slower and wider — dyssynchrony costs function
 * without any special-case code.
 */
import type { ActivationShape } from "./params";

const TABLE_X_MAX = 1.6;
const TABLE_N = 3200;

/** A double-Hill curve in normalised time x = t / T, peak exactly 1. */
export class ContractionCurve {
  private readonly table: Float64Array;

  /**
   * `lag` (in units of normalised time) slows relaxation: once the curve starts
   * to fall it can only follow with first-order lag, leaving an exponential tail
   * of active tension into early diastole — impaired relaxation (longer τ).
   */
  constructor(shape: ActivationShape, lag = 0) {
    const raw = (x: number) => {
      const g1 = Math.pow(x / shape.rise, shape.mRise);
      const g2 = Math.pow(x / shape.fall, shape.mFall);
      return (g1 / (1 + g1)) * (1 / (1 + g2));
    };
    this.table = new Float64Array(TABLE_N + 1);
    let peak = 0;
    for (let i = 1; i <= TABLE_N; i++) {
      this.table[i] = raw((i / TABLE_N) * TABLE_X_MAX);
      if (lag > 0) {
        const prev = this.table[i - 1];
        const k = 1 - Math.exp(-TABLE_X_MAX / TABLE_N / lag);
        if (this.table[i] < prev) this.table[i] = prev + (this.table[i] - prev) * k;
      }
      peak = Math.max(peak, this.table[i]);
    }
    for (let i = 0; i <= TABLE_N; i++) this.table[i] /= peak;
  }

  /** Activation `dt` seconds after onset for a beat of timescale `T` seconds. */
  at(dt: number, T: number): number {
    if (dt <= 0) return 0;
    const x = (dt / T / TABLE_X_MAX) * TABLE_N;
    if (x >= TABLE_N) return 0;
    const i = Math.floor(x);
    const f = x - i;
    return this.table[i] * (1 - f) + this.table[i + 1] * f;
  }
}

/**
 * Sum of segment contractions for one beat: Σ wᵢ · curve(t − onset − aᵢ).
 * `activation` holds segment activation times (s); `weights` sum to 1.
 */
export function segmentSum(curve: ContractionCurve, t: number, onset: number, T: number, activation: readonly number[], weights: readonly number[]): number {
  let e = 0;
  for (let i = 0; i < weights.length; i++) {
    const w = weights[i];
    if (w !== 0) e += w * curve.at(t - onset - activation[i], T);
  }
  return e;
}
