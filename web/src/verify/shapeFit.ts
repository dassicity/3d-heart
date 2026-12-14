/**
 * The atlas extrapolation test (Stage2_Brief §3, task 9): which shape
 * weights b reproduce a patient's M-mode LV dimensions, and how far from the
 * atlas population that puts them.
 *
 * The UK Biobank atlas is built on healthy, mostly older British adults; the
 * cohort is young South Asian patients with valve disease. If a patient's
 * dimensions need large |b|, morphing the template to them is extrapolation.
 *
 * Each shape is measured exactly as the virtual echo measures the simulated
 * heart: the PLAX M-mode line at the leaflet tips, on the atlas's own
 * end-diastolic and end-systolic surfaces for that b (the modes carry both
 * phases together).
 *
 * Two fits, over the first FIT_MODES modes (the brief: PC1 confidently,
 * PC2–3 weakly; four numbers cannot pin more):
 *   free    least squares on the dimensions alone: how far the modes must go
 *   prior   the same with the atlas prior b ~ N(0, 1) (the MAP estimate)
 * And the patient's place in the population's own distribution of these four
 * dimensions, from shapes sampled from the atlas prior.
 */
import type { Atlas } from "../geometry/atlas";
import type { EchoMeasurer } from "../geometry/echoMeasure";

export const FIT_MODES = 3;
/** Dimensions fitted, and the repeat-measurement SD of each (mm). */
export const FIT_DIMENSIONS = [
  { id: "lvidd", label: "LVIDd", sd: 2 },
  { id: "lvids", label: "LVIDs", sd: 2 },
  { id: "ivsd", label: "IVSd", sd: 1 },
  { id: "pwtd", label: "PWTd", sd: 1 },
] as const;

export type Dimensions = Record<(typeof FIT_DIMENSIONS)[number]["id"], number>;

/** The dimensions a target has (a workbook record has no IVSd: it is NaN and left out). */
const present = (target: Dimensions) => FIT_DIMENSIONS.filter((d) => Number.isFinite(target[d.id]));

export function measureShape(atlas: Atlas, measurer: EchoMeasurer, b: readonly number[]): Dimensions {
  const d = measurer.mMode(atlas.shape(b, "ED"));
  const s = measurer.mMode(atlas.shape(b, "ES"));
  return { lvidd: d.lvid, lvids: s.lvid, ivsd: d.ivs, pwtd: d.pw };
}

export interface ShapeFit {
  b: number[];
  norm: number;
  /** Dimensions of the fitted shape, and the misfit (fitted − measured) in mm. */
  fitted: Dimensions;
  misfit: Dimensions;
}

/** Gauss–Newton on the first `modes` weights, over the dimensions the target has; `prior` adds the N(0, 1) penalty. */
export function fitShape(atlas: Atlas, measurer: EchoMeasurer, target: Dimensions, prior: boolean, modes = FIT_MODES): ShapeFit {
  const dims = present(target);
  const res = (b: number[]) => {
    const m = measureShape(atlas, measurer, b);
    const r = dims.map((d) => (m[d.id] - target[d.id]) / d.sd);
    return prior ? [...r, ...b] : r;
  };
  let b = new Array<number>(modes).fill(0);
  let r = res(b);
  const cost = (v: number[]) => v.reduce((s, x) => s + x * x, 0);
  for (let it = 0; it < 30; it++) {
    const h = 0.05;
    const J = r.map(() => new Array<number>(modes).fill(0));
    for (let j = 0; j < modes; j++) {
      const bj = b.slice();
      bj[j] += h;
      const rj = res(bj);
      for (let i = 0; i < r.length; i++) J[i][j] = (rj[i] - r[i]) / h;
    }
    // Normal equations with a small Levenberg damping.
    const JtJ = Array.from({ length: modes }, (_, i) => Array.from({ length: modes }, (_, j) => J.reduce((s, row) => s + row[i] * row[j], 0) + (i === j ? 1e-3 : 0)));
    const Jtr = Array.from({ length: modes }, (_, i) => J.reduce((s, row, k) => s + row[i] * r[k], 0));
    const step = solveSmall(JtJ, Jtr.map((x) => -x));
    let accepted = false;
    for (let a = 1; a >= 1 / 64; a /= 2) {
      const bn = b.map((x, i) => x + a * step[i]);
      const rn = res(bn);
      if (cost(rn) < cost(r)) {
        b = bn;
        r = rn;
        accepted = true;
        break;
      }
    }
    if (!accepted || Math.hypot(...step) < 1e-3) break;
  }
  const fitted = measureShape(atlas, measurer, b);
  const misfit = Object.fromEntries(FIT_DIMENSIONS.map((d) => [d.id, fitted[d.id] - target[d.id]])) as Dimensions;
  return { b, norm: Math.hypot(...b), fitted, misfit };
}

export interface Population {
  n: number;
  mean: Dimensions;
  sd: Dimensions;
  /** Patient's z-score per dimension and Mahalanobis distance over all four. */
  z: Dimensions;
  mahalanobis: number;
  /** Share of sampled shapes further out (by Mahalanobis distance) than the patient. */
  beyond: number;
}

/** The four dimensions of `n` shapes sampled from the atlas prior (sample once, place many). */
export function samplePopulation(atlas: Atlas, measurer: EchoMeasurer, n = 400, seed = 1): Dimensions[] {
  const rand = mulberry32(seed);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
  const samples: Dimensions[] = [];
  for (let i = 0; i < n; i++) {
    const m = measureShape(atlas, measurer, Array.from({ length: atlas.nModes }, gauss));
    if (FIT_DIMENSIONS.every((d) => Number.isFinite(m[d.id]))) samples.push(m);
  }
  return samples;
}

/** The atlas population's distribution of the four dimensions, from `n` shapes sampled from the prior. */
export function placeInPopulation(atlas: Atlas, measurer: EchoMeasurer, target: Dimensions, n = 400, seed = 1): Population {
  return placeIn(samplePopulation(atlas, measurer, n, seed), target);
}

/** Where a target sits in sampled shapes, over the dimensions it has (absent ones read NaN). */
export function placeIn(population: readonly Dimensions[], target: Dimensions): Population {
  const ids = present(target).map((d) => d.id);
  const samples = population.map((m) => ids.map((id) => m[id]));
  const mean = ids.map((_, j) => samples.reduce((s, r) => s + r[j], 0) / samples.length);
  const cov = ids.map((_, i) => ids.map((_, j) => samples.reduce((s, r) => s + (r[i] - mean[i]) * (r[j] - mean[j]), 0) / (samples.length - 1)));
  const inv = invert(cov);
  const dist = (x: number[]) => {
    const d = x.map((v, i) => v - mean[i]);
    return Math.sqrt(d.reduce((s, di, i) => s + di * d.reduce((t, dj, j) => t + inv[i][j] * dj, 0), 0));
  };
  const patient = ids.map((id) => target[id]);
  const mahalanobis = dist(patient);
  const beyond = samples.filter((r) => dist(r) > mahalanobis).length / samples.length;
  const pack = (f: (j: number) => number) =>
    Object.fromEntries(FIT_DIMENSIONS.map((d) => [d.id, ids.includes(d.id) ? f(ids.indexOf(d.id)) : NaN])) as Dimensions;
  return {
    n: samples.length,
    mean: pack((j) => mean[j]),
    sd: pack((j) => Math.sqrt(cov[j][j])),
    z: pack((j) => (patient[j] - mean[j]) / Math.sqrt(cov[j][j])),
    mahalanobis,
    beyond,
  };
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function solveSmall(A: number[][], b: number[]): number[] {
  const inv = invert(A);
  return inv.map((row) => row.reduce((s, v, j) => s + v * b[j], 0));
}

/** Gauss–Jordan inverse of a small matrix. */
function invert(A: number[][]): number[][] {
  const n = A.length;
  const M = A.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c];
    for (let k = 0; k < 2 * n; k++) M[c][k] /= d;
    for (let i = 0; i < n; i++) {
      if (i === c) continue;
      const f = M[i][c];
      for (let k = 0; k < 2 * n; k++) M[i][k] -= f * M[c][k];
    }
  }
  return M.map((row) => row.slice(n));
}
