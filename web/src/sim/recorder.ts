/**
 * Ring buffer of simulation samples. One buffer feeds both the live charts and
 * the per-beat measurements, so what is plotted and what is measured are the
 * same numbers.
 */
import type { Circulation } from "./circulation";

export const CHANNELS = [
  "t",
  "pLA", "pLV", "pAo", "pRA", "pRV", "pPA",
  "vLA", "vLV", "vRA", "vRV",
  "qMV", "qAV", "qTV", "qPV",
  "aMV", "aAV", "aTV", "aPV",
  "eA", "eLV", "eRV", "ecg",
  "pSA", "pPeri", "pTh", "xSpt", "sSA", "sSV", "sPA", "qPul", "qSys",
] as const;

export type Channel = (typeof CHANNELS)[number];
export type Samples = Record<Channel, Float64Array>;

export class Recorder {
  private readonly data: Samples;
  private head = 0;
  private count = 0;

  /** @param capacity samples kept (at 1 kHz, 10 000 = the last 10 s). */
  constructor(readonly capacity = 10_000) {
    this.data = Object.fromEntries(CHANNELS.map((c) => [c, new Float64Array(capacity)])) as Samples;
  }

  push(c: Circulation): void {
    const i = this.head;
    const d = this.data;
    const v = c.valves;
    d.t[i] = c.t;
    d.pLA[i] = c.pLA; d.pLV[i] = c.pLV; d.pAo[i] = c.pAo;
    d.pRA[i] = c.pRA; d.pRV[i] = c.pRV; d.pPA[i] = c.pPA;
    d.vLA[i] = c.vLA; d.vLV[i] = c.vLV; d.vRA[i] = c.vRA; d.vRV[i] = c.vRV;
    d.qMV[i] = v.mitral.q; d.qAV[i] = v.aortic.q; d.qTV[i] = v.tricuspid.q; d.qPV[i] = v.pulmonary.q;
    d.aMV[i] = v.mitral.area; d.aAV[i] = v.aortic.area; d.aTV[i] = v.tricuspid.area; d.aPV[i] = v.pulmonary.area;
    d.eA[i] = c.eA; d.eLV[i] = c.eLV; d.eRV[i] = c.eRV;
    d.ecg[i] = c.ecg;
    d.pSA[i] = c.pSA; d.pPeri[i] = c.pPeri; d.pTh[i] = c.pTh; d.xSpt[i] = c.xSpt;
    d.sSA[i] = c.saturation[3]; d.sSV[i] = c.saturation[4]; d.sPA[i] = c.saturation[7];
    d.qPul[i] = c.qPul; d.qSys[i] = c.qSys + c.qFistula;
    this.head = (i + 1) % this.capacity;
    this.count = Math.min(this.count + 1, this.capacity);
  }

  get size(): number {
    return this.count;
  }

  /** Time of the newest sample (NaN when empty). */
  get latestTime(): number {
    return this.count === 0 ? NaN : this.data.t[(this.head - 1 + this.capacity) % this.capacity];
  }

  /** Copies of the requested channels for samples with t0 ≤ t < t1, oldest first. */
  window<C extends Channel>(t0: number, t1: number, channels: readonly C[]): Record<C | "t", Float64Array> {
    const start = (this.head - this.count + this.capacity) % this.capacity;
    const idx: number[] = [];
    for (let k = 0; k < this.count; k++) {
      const i = (start + k) % this.capacity;
      const t = this.data.t[i];
      if (t >= t0 && t < t1) idx.push(i);
    }
    const out = {} as Record<C | "t", Float64Array>;
    for (const ch of ["t", ...channels] as (C | "t")[]) {
      const src = this.data[ch];
      const dst = new Float64Array(idx.length);
      for (let k = 0; k < idx.length; k++) dst[k] = src[idx[k]];
      out[ch] = dst;
    }
    return out;
  }
}
