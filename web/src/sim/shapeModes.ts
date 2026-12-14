/**
 * Population shape modes on the physiology side: how big the drawn ventricles
 * are for a set of mode weights, from the generated table (no atlas needed).
 *
 * A mode that enlarges the heart is read as a proportionally larger person:
 * every chamber and vessel volume scales with the drawn LV, and resistances
 * scale inversely, so pressures stay normal while volumes and flows follow the
 * drawn size. The RV is additionally sized to its own drawn volume.
 */
import { SHAPE_MODE_TABLE } from "./shapeModes.generated";

export interface ShapeModeTable {
  sweepSd: number;
  /** Measures of the population mean shape. */
  mean: Record<string, number> & { lvEdv: number; rvEdv: number };
  modes: {
    /** Share of population shape variance, %. */
    explained: number;
    /** [c1, c2, c3]: EDV(w) − EDV(0) = c1 w + c2 w² + c3 w³, mL. */
    lvEdv: number[];
    rvEdv: number[];
    /** Measures at −sweepSd and +sweepSd. */
    sweep: Record<string, [number, number]>;
  }[];
}

/** Drawn end-diastolic volumes (mL) for the given mode weights (SD). */
export function shapeModeVolumes(weights: readonly number[]): { lvEdv: number; rvEdv: number } {
  const t = SHAPE_MODE_TABLE;
  let lv = t.mean.lvEdv, rv = t.mean.rvEdv;
  weights.forEach((w, i) => {
    const m = t.modes[i];
    if (!m || w === 0) return;
    lv += w * (m.lvEdv[0] + w * (m.lvEdv[1] + w * m.lvEdv[2]));
    rv += w * (m.rvEdv[0] + w * (m.rvEdv[1] + w * m.rvEdv[2]));
  });
  return { lvEdv: lv, rvEdv: rv };
}

/** Size factors relative to the population mean: body (and LV) and RV. */
export function shapeModeScales(weights: readonly number[]): { body: number; rv: number } {
  const v = shapeModeVolumes(weights);
  const body = v.lvEdv / SHAPE_MODE_TABLE.mean.lvEdv;
  return { body, rv: v.rvEdv / SHAPE_MODE_TABLE.mean.rvEdv / body };
}

export { SHAPE_MODE_TABLE };
