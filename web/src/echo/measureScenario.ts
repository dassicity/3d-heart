/**
 * Read a simulated heart the way an echo does: pose the scenario's ventricles
 * at the beat's end-diastolic and end-systolic volumes and measure them with
 * the virtual M-mode (geometry/echoMeasure.ts). Shared by the verification
 * scripts (Node) and the app's background worker.
 */
import type { Atlas } from "../geometry/atlas";
import type { EchoGeometry, EchoMeasurer } from "../geometry/echoMeasure";
import { VentricleMotion } from "../geometry/motion";
import type { BeatMetrics } from "../sim/metrics";
import type { Scenario } from "../variabilities/scenario";

export function measureScenario(atlas: Atlas, measurer: EchoMeasurer, scenario: Scenario, m: BeatMetrics): EchoGeometry {
  const r = scenario.remodel;
  const motion = new VentricleMotion(atlas, scenario.anatomy.shape, {
    lvWall: r.lvWall,
    rvWall: r.rvWall,
    lvEdv: r.lvResize ? m.lvEdv : undefined,
    rvEdv: r.rvResize ? m.rvEdv : undefined,
    segmentWall: r.segmentWall,
    segmentBulge: r.segmentBulge,
    trabeculation: r.trabeculation,
    lvSphericity: r.lvSphericity,
  });
  return measurer.measure(motion, {
    lvEdv: m.lvEdv, lvEsv: m.lvEsv, rvEdv: m.rvEdv, rvEsv: m.rvEsv,
    septalDia: m.septalShiftDia, septalSys: m.septalShiftSys,
    laMax: m.laMax, raMax: m.raMax, aorticPressure: m.aoMean, pulmonaryPressure: m.paMean,
    aorticRootMm: scenario.structures.aorticRoot,
  });
}
