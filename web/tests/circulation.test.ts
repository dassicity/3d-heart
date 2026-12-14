// The 0-D circulation: healthy calibration, conservation, steady state, and
// the rate response the plan relies on. Variabilities add their own hallmark
// specs from M2 onward.
import { describe, expect, it } from "vitest";
import { DT, Valve } from "../src/sim/circulation";
import { HEALTHY, checkHallmarks } from "../src/sim/hallmarks";
import { healthyAdult, type CirculationParams } from "../src/sim/params";
import { SimulationRun } from "../src/sim/run";

function settled(params: CirculationParams = healthyAdult()) {
  const run = new SimulationRun(params);
  const ok = run.settle();
  return { run, ok, beat: run.lastBeat! };
}

const healthy = settled();

describe("healthy adult", () => {
  it("reaches a periodic steady state", () => {
    expect(healthy.ok).toBe(true);
    expect(healthy.run.beats.length).toBeLessThan(25);
  });

  it("meets every healthy hallmark", () => {
    expect(checkHallmarks(healthy.beat, HEALTHY)).toEqual([]);
  });

  it("matches the atlas mean LV it is drawn on (EDV 141.4, ESV 61.8 mL)", () => {
    expect(healthy.beat.lvEdv).toBeGreaterThan(141.4 - 3);
    expect(healthy.beat.lvEdv).toBeLessThan(141.4 + 3);
    expect(healthy.beat.lvEsv).toBeGreaterThan(61.8 - 4);
    expect(healthy.beat.lvEsv).toBeLessThan(61.8 + 4);
  });

  it("pumps the same stroke volume through both sides", () => {
    expect(Math.abs(healthy.beat.lvSv - healthy.beat.rvSv)).toBeLessThan(1.5);
  });

  it("conserves blood volume exactly", () => {
    const c = healthy.run.circulation;
    expect(Math.abs(c.totalVolume - c.params.bloodVolume)).toBeLessThan(1e-6);
  });
});

describe("heart rate", () => {
  const at = (hr: number) => settled({ ...healthyAdult(), heartRate: hr }).beat;
  const slow = at(60);
  const fast = at(120);

  it("keeps ejection time on the Weissler regression (LVET = 413 − 1.7·HR ms)", () => {
    for (const b of [slow, healthy.beat, fast]) {
      const expected = (413 - 1.7 * b.heartRate) / 1000;
      expect(Math.abs(b.ejectionTime - expected)).toBeLessThan(0.03);
    }
  });

  it("shortens diastole proportionally more than systole", () => {
    const systole = (b: typeof slow) => b.ejectionTime;
    const diastole = (b: typeof slow) => b.duration - b.ejectionTime;
    const systolicCut = 1 - systole(fast) / systole(slow);
    const diastolicCut = 1 - diastole(fast) / diastole(slow);
    // Weissler predicts ~1.8× between 60 and 120 bpm.
    expect(diastolicCut).toBeGreaterThan(1.3 * systolicCut);
  });

  it("reports E/A as not measurable once E and A fuse", () => {
    expect(Number.isNaN(fast.eOverA)).toBe(true);
  });

  it("raises output with rate over the resting range, while stroke volume falls", () => {
    expect(fast.co).toBeGreaterThan(slow.co);
    expect(fast.lvSv).toBeLessThan(slow.lvSv);
  });
});

describe("valve", () => {
  const params = healthyAdult().valves.aortic;

  it("passes no flow once shut if competent", () => {
    const v = new Valve(params);
    for (let i = 0; i < 2000; i++) v.step(-80, DT);
    expect(v.q).toBe(0);
  });

  it("leaks backward through a regurgitant orifice", () => {
    const v = new Valve({ ...params, areaClosed: 0.3 });
    for (let i = 0; i < 2000; i++) v.step(-80, DT);
    expect(v.q).toBeLessThan(0);
    // Bernoulli: 80 mmHg across 0.3 cm² → |v| ≈ sqrt(80 / 3.975e-4) cm/s ≈ 4.5 m/s.
    expect(Math.abs(v.velocity)).toBeCloseTo(Math.sqrt(80 / 3.975e-4) / 100, 1);
  });
});

describe("live parameter change", () => {
  it("settles to the new state rather than stopping on beats from the old one", () => {
    const run = new SimulationRun(healthyAdult());
    run.settle();
    const p = healthyAdult();
    p.valves.mitral.areaOpen = 0.9; // severe mitral stenosis, acutely
    run.setParams(p);
    expect(run.lastBeat!.valves.mitral.meanGradient).toBeGreaterThan(5);
    // …and the same state a fresh run reaches.
    const fresh = new SimulationRun(p);
    fresh.settle();
    expect(run.lastBeat!.laMean).toBeCloseTo(fresh.lastBeat!.laMean, 0);
  });
});
