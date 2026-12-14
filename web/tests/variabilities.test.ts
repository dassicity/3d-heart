// Every hallmark case of every registered variability: compose it alone onto
// the healthy baseline, run to steady state, and hold it to its textbook ranges.
import { describe, expect, it } from "vitest";
import { checkHallmarks } from "../src/sim/hallmarks";
import { flattenMetrics } from "../src/sim/metrics";
import { SimulationRun } from "../src/sim/run";
import { compose } from "../src/variabilities/compose";
import { REGISTRY } from "../src/variabilities/registry";
import { resolveSettings } from "../src/variabilities/types";

// Manoeuvres without a steady state (Valsalva) are checked over time in their own tests.
for (const v of REGISTRY.filter((x) => x.hallmarks.length > 0)) {
  describe(v.label, () => {
    for (const c of v.hallmarks) {
      it(c.name, () => {
        const settings = resolveSettings(v, c.settings);
        const { scenario, conflicts } = compose([{ variability: v, settings }]);
        expect(conflicts).toEqual([]);
        const run = new SimulationRun(scenario.circulation);
        expect(run.settle(90)).toBe(true);
        const beat = run.summary();
        const violations = checkHallmarks(beat, c.spec);
        if (violations.length) {
          const flat = flattenMetrics(beat);
          console.log(`${v.label} · ${c.name}:`, violations.map((x) => `${x.key}=${x.value.toFixed(3)} ∉ [${x.range}]`).join(", "),
            `| hr ${flat.heartRate.toFixed(0)} rrCv ${flat.rrCv.toFixed(2)} svCv ${flat.svCv.toFixed(2)} qrs ${flat.qrsDuration.toFixed(0)} pr ${flat.prInterval.toFixed(0)} lvEdv ${flat.lvEdv.toFixed(0)} lvEf ${flat.lvEf.toFixed(2)} co ${flat.co.toFixed(1)} effCo ${flat.effectiveCo.toFixed(1)} ao ${flat.aoSys.toFixed(0)}/${flat.aoDia.toFixed(0)} la ${flat.laMean.toFixed(1)} ra ${flat.raMean.toFixed(1)} raPk ${flat.raPeak.toFixed(0)} A ${flat.mitralA.toFixed(2)} ET ${flat.ejectionTime.toFixed(3)}`);
        }
        expect(violations).toEqual([]);
      });
    }
  });
}

describe("composition", () => {
  it("combines lesions on different valves without conflict", () => {
    const pick = (id: string) => REGISTRY.find((v) => v.id === id)!;
    const { scenario, conflicts } = compose([
      { variability: pick("mitral-stenosis"), settings: resolveSettings(pick("mitral-stenosis")) },
      { variability: pick("aortic-regurgitation"), settings: resolveSettings(pick("aortic-regurgitation"), { severity: "moderate" }) },
    ]);
    expect(conflicts).toEqual([]);
    expect(scenario.circulation.valves.mitral.areaOpen).toBeCloseTo(0.9);
    expect(scenario.circulation.valves.aortic.areaClosed).toBeCloseTo(0.2);
    // Effects on a shared path combine by rule, independent of order: two LA
    // enlargements add; area limits take the tighter one.
    expect(scenario.circulation.chambers.la.v0).toBeCloseTo(12 + 60);
  });

  it("keeps a mixed valve's open area above its leak", () => {
    const as = REGISTRY.find((v) => v.id === "aortic-stenosis")!;
    const ar = REGISTRY.find((v) => v.id === "aortic-regurgitation")!;
    const { scenario } = compose([
      { variability: as, settings: resolveSettings(as, { severity: "severe", area: 0.3 }) },
      { variability: ar, settings: resolveSettings(ar, { severity: "severe", eroa: 0.6 }) },
    ]);
    expect(scenario.circulation.valves.aortic.areaOpen).toBeGreaterThan(scenario.circulation.valves.aortic.areaClosed);
  });

  it("resynchronises an LBBB heart with CRT: narrower QRS, shorter pre-ejection, better EF", () => {
    const at = (ids: [string, Record<string, string | number>][]) => {
      const { scenario } = compose(ids.map(([id, st]) => ({ variability: REGISTRY.find((v) => v.id === id)!, settings: resolveSettings(REGISTRY.find((v) => v.id === id)!, st) })));
      const run = new SimulationRun(scenario.circulation);
      run.settle();
      return run.summary();
    };
    const lbbb = at([["bundle-branch-block", { type: "lbbb" }]]);
    const crt = at([["bundle-branch-block", { type: "lbbb" }], ["pacing", { mode: "crt" }]]);
    expect(crt.qrsDuration).toBeLessThan(lbbb.qrsDuration - 10);
    expect(crt.preEjectionPeriod).toBeLessThan(lbbb.preEjectionPeriod - 10);
    expect(crt.lvEf).toBeGreaterThan(lbbb.lvEf);
  });

  it("reports conflicting rhythms instead of silently merging them", () => {
    const af = REGISTRY.find((v) => v.id === "atrial-fibrillation")!;
    const flutter = REGISTRY.find((v) => v.id === "atrial-flutter")!;
    const { conflicts } = compose([
      { variability: af, settings: resolveSettings(af) },
      { variability: flutter, settings: resolveSettings(flutter) },
    ]);
    expect(conflicts.some((c) => c.includes("circulation.rhythm.atrial"))).toBe(true);
  });
});
