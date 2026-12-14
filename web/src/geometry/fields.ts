/**
 * Per-vertex fields on the atlas mesh: neighbour lists (cached per atlas) and
 * smoothing, used to turn per-segment values (regional motion, thickness,
 * bulge) into fields without seams at segment borders.
 */
import type { Atlas } from "./atlas";

const cache = new WeakMap<Atlas, number[][]>();

export function neighbourLists(atlas: Atlas): number[][] {
  let lists = cache.get(atlas);
  if (!lists) {
    const n = atlas.nVertices;
    const sets: Set<number>[] = Array.from({ length: n }, () => new Set());
    const f = atlas.faces;
    for (let k = 0; k < f.length; k += 3) {
      const a = f[k], b = f[k + 1], c = f[k + 2];
      sets[a].add(b).add(c);
      sets[b].add(a).add(c);
      sets[c].add(a).add(b);
    }
    lists = sets.map((s) => [...s]);
    cache.set(atlas, lists);
  }
  return lists;
}

/** Jacobi smoothing; vertices with pinned[v] keep their value. */
export function smoothField(atlas: Atlas, values: Float32Array, iterations: number, pinned?: Uint8Array): Float32Array {
  const nb = neighbourLists(atlas);
  let cur = Float32Array.from(values);
  let next = new Float32Array(cur);
  for (let it = 0; it < iterations; it++) {
    for (let v = 0; v < cur.length; v++) {
      if (pinned?.[v]) { next[v] = cur[v]; continue; }
      let sum = cur[v];
      for (const u of nb[v]) sum += cur[u];
      next[v] = sum / (nb[v].length + 1);
    }
    [cur, next] = [next, cur];
  }
  return cur;
}

/** Spread per-segment values (index = segment id − 1) onto vertices, softened across segment borders. */
export function segmentField(atlas: Atlas, segmentOf: Int8Array, values: readonly number[], iterations = 6): Float32Array {
  const raw = new Float32Array(segmentOf.length);
  for (let v = 0; v < raw.length; v++) raw[v] = segmentOf[v] ? values[segmentOf[v] - 1] : 0;
  return smoothField(atlas, raw, iterations);
}

const LV_SURFACES = ["LV_ENDOCARDIAL", "LV_EPICARDIAL", "MITRAL_VALVE", "MITRAL_VALVE_CUT", "AORTA_VALVE", "AORTA_VALVE_CUT"];
const RV_SURFACES = ["RV_FREEWALL", "RV_EPICARDIAL", "TRICUSPID_VALVE", "TRICUSPID_VALVE_CUT", "PULMONARY_VALVE", "PULMONARY_VALVE__CUT"];
const SEPTUM_LV_SHARE = 0.75;
/** Cavity surfaces keep exact weights so each cavity's volume depends only on the phases intended. */
const PINNED = ["LV_ENDOCARDIAL", "MITRAL_VALVE", "AORTA_VALVE", "RV_FREEWALL", "RV_SEPTUM", "TRICUSPID_VALVE", "PULMONARY_VALVE"];
const SMOOTHING_ITERATIONS = 30;

/** Per-vertex share of motion that follows the LV (0–1). */
export function lvShareField(atlas: Atlas): Float32Array {
  const n = atlas.nVertices;
  const w = new Float32Array(n);
  const onLV = new Uint8Array(n), onRV = new Uint8Array(n), pinned = new Uint8Array(n);
  for (const v of atlas.verticesOf(...LV_SURFACES)) onLV[v] = 1;
  for (const v of atlas.verticesOf(...RV_SURFACES)) onRV[v] = 1;
  for (const v of atlas.verticesOf(...PINNED)) pinned[v] = 1;
  for (let v = 0; v < n; v++) w[v] = onLV[v] && onRV[v] ? 0.5 : onLV[v] ? 1 : 0;
  for (const v of atlas.verticesOf("RV_SEPTUM")) w[v] = SEPTUM_LV_SHARE;

  // Jacobi smoothing on the free (non-cavity) vertices blends the LV/RV seam.
  const neighbours = neighbourLists(atlas);
  let next = new Float32Array(w);
  let cur = w;
  for (let it = 0; it < SMOOTHING_ITERATIONS; it++) {
    for (let v = 0; v < n; v++) {
      if (pinned[v]) continue;
      let sum = 0;
      for (const u of neighbours[v]) sum += cur[u];
      next[v] = sum / neighbours[v].length;
    }
    [cur, next] = [next, cur];
  }
  return cur;
}

