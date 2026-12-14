// M5 behaviour that no single steady-state hallmark captures: manoeuvres over
// time, shunt reversal, supply–demand ischaemia, reflex compensation,
// respiratory signs, which way the septum flattens, and conservation laws.
import { describe, expect, it } from "vitest";
import { Circulation } from "../src/sim/circulation";
import type { BeatMetrics } from "../src/sim/metrics";
import { healthyAdult, type CirculationParams } from "../src/sim/params";
import { SimulationRun } from "../src/sim/run";
import { compose } from "../src/variabilities/compose";
import { byId } from "../src/variabilities/registry";
import { resolveSettings, type Settings } from "../src/variabilities/types";

const scenario = (conds: Record<string, Settings>) =>
  compose(Object.entries(conds).map(([id, s]) => ({ variability: byId(id), settings: resolveSettings(byId(id), s) }))).scenario.circulation;

const steady = (p: CirculationParams) => {
  const run = new SimulationRun(p);
  run.settle(90);
  return run.summary();
};

describe("Valsalva manoeuvre", () => {
  // One 45 s cycle after two warm-up cycles: strain 0–15 s, release after.
  const run = new SimulationRun(scenario({ valsalva: {} }));
  run.advance(90);
  const start = run.circulation.t;
  run.advance(45);
  const beats = run.beats.filter((b) => b.start >= start);
  const at = (from: number, to: number) => beats.filter((b) => b.start - start >= from && b.start - start < to);
  const mean = (bs: BeatMetrics[], f: (b: BeatMetrics) => number) => bs.reduce((a, b) => a + f(b), 0) / bs.length;
  const baseline = at(35, 45);

  it("raises pressure at the onset of strain (phase I)", () => {
    expect(Math.max(...at(0, 2).map((b) => b.aoSys))).toBeGreaterThan(mean(baseline, (b) => b.aoSys) + 10);
  });

  it("drops pulse pressure while the heart speeds up during sustained strain (phase II)", () => {
    const late = at(9, 15);
    expect(mean(late, (b) => b.pulsePressure)).toBeLessThan(0.75 * mean(baseline, (b) => b.pulsePressure));
    expect(mean(late, (b) => b.heartRate)).toBeGreaterThan(mean(baseline, (b) => b.heartRate) + 8);
  });

  it("overshoots after release, with reflex slowing (phase IV)", () => {
    const overshoot = at(17, 26);
    expect(Math.max(...overshoot.map((b) => b.aoSys))).toBeGreaterThan(mean(baseline, (b) => b.aoSys) + 5);
    expect(Math.min(...overshoot.map((b) => b.heartRate))).toBeLessThan(mean(at(9, 15), (b) => b.heartRate) - 8);
  });
});

describe("shunts", () => {
  it("keeps a PFO shut at rest but opens it right-to-left with strain", () => {
    const flow = (p: CirculationParams) => {
      const c = new Circulation(p);
      c.advance(50);
      let rl = 0;
      c.advance(45, (cc) => (rl += Math.max(0, cc.pfo.q) * 1e-4));
      return rl;
    };
    expect(flow(scenario({ pfo: {} }))).toBeLessThan(0.5);
    expect(flow(scenario({ pfo: {}, valsalva: {} }))).toBeGreaterThan(2);
  });

  it("reverses a large VSD once pulmonary resistance exceeds systemic (Eisenmenger)", () => {
    const leftToRight = steady(scenario({ vsd: { size: "large" } }));
    const reversed = steady(scenario({ vsd: { size: "large" }, pah: { severity: "severe" } }));
    expect(leftToRight.qpQs).toBeGreaterThan(2);
    expect(leftToRight.saO2).toBeGreaterThan(96);
    expect(reversed.qpQs).toBeLessThan(1);
    expect(reversed.saO2).toBeLessThan(90);
  });

  it("conserves blood volume exactly with every shunt open", () => {
    const p = healthyAdult();
    Object.assign(p.shunts, { vsd: 0.5, asd: 1, pfo: 0.3, pda: 0.2, avFistula: 1.5 });
    const c = new Circulation(p);
    const v0 = c.totalVolume;
    c.advance(10);
    expect(Math.abs(c.totalVolume - v0)).toBeLessThan(1e-6);
  });
});

describe("oxygen", () => {
  it("obeys the Fick principle: VO₂ = CO × (arterial − venous O₂ content)", () => {
    for (const vo2 of [250, 500]) {
      const p = healthyAdult();
      p.oxygen.vo2 = vo2;
      const b = steady(p);
      const content = (sat: number) => (1.34 * p.oxygen.hb * 10 * sat) / 100; // mL O₂ per L blood
      const fick = b.co * (content(b.saO2) - content(b.svO2));
      expect(Math.abs(fick / vo2 - 1)).toBeLessThan(0.05);
    }
  });
});

describe("coronary supply and demand", () => {
  it("makes a severe aortic stenosis ischaemic on exertion but not at rest (open coronaries)", () => {
    expect(steady(scenario({ "aortic-stenosis": { severity: "severe" } })).ischaemia).toBeLessThan(0.01);
    expect(steady(scenario({ "aortic-stenosis": { severity: "severe" }, exercise: { level: "moderate" } })).ischaemia).toBeGreaterThan(0.02);
  });

  it("makes a 80 % LAD stenosis ischaemic with exercise but not at rest", () => {
    expect(steady(scenario({ "coronary-stenosis": { lad: 80 } })).ischaemia).toBeLessThan(0.01);
    expect(steady(scenario({ "coronary-stenosis": { lad: 80 }, exercise: {} })).ischaemia).toBeGreaterThan(0.03);
  });
});

describe("reflexes", () => {
  it("defends pressure after haemorrhage with tachycardia only when the baroreflex is on", () => {
    const withReflex = scenario({ "blood-volume": { change: 1000 } });
    const without = structuredClone(withReflex);
    without.autonomic.baroreflex = 0;
    const a = steady(withReflex), b = steady(without);
    expect(a.heartRate).toBeGreaterThan(b.heartRate + 20);
    expect(a.aoMean).toBeGreaterThan(b.aoMean + 10);
  });
});

describe("breathing and the pericardium", () => {
  const quiet = steady(scenario({ breathing: {} }));
  const tamponade = steady(scenario({ "pericardial-effusion": { kind: "tamponade" } }));
  const constriction = steady(scenario({ "constrictive-pericarditis": {} }));

  it("shows pulsus paradoxus in tamponade but not with quiet breathing", () => {
    expect(quiet.pulsusParadoxus).toBeLessThan(10);
    expect(tamponade.pulsusParadoxus).toBeGreaterThan(12);
  });

  it("shows Kussmaul's sign in constriction, not in tamponade or health", () => {
    expect(quiet.raInspiratoryChange).toBeLessThan(0);
    expect(tamponade.raInspiratoryChange).toBeLessThan(0.3);
    expect(constriction.raInspiratoryChange).toBeGreaterThan(0.05);
  });
});

describe("the septum", () => {
  it("flattens in systole under RV pressure load and in diastole under RV volume load", () => {
    const pah = steady(scenario({ pah: { severity: "severe" } }));
    const asd = steady(scenario({ asd: { size: "large" } }));
    expect(pah.septalShiftSys).toBeLessThan(-3);
    expect(pah.septalShiftSys).toBeLessThan(pah.septalShiftDia);
    expect(asd.septalShiftDia).toBeLessThan(-1);
    expect(asd.septalShiftDia).toBeLessThan(asd.septalShiftSys);
  });

  it("stays in its normal position in a healthy heart", () => {
    const b = steady(healthyAdult());
    expect(Math.abs(b.septalShiftSys)).toBeLessThan(1.5);
    expect(Math.abs(b.septalShiftDia)).toBeLessThan(1.5);
  });
});
