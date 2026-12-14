// Measurement explain: every measurement on screen has a plain-language explanation
// naming the part it is taken from, and every echo report row belongs to one.
import { describe, expect, it } from "vitest";
import { ECHO_ROW_MEASUREMENT, MEASUREMENT_IDS, MEASUREMENT_TEXT, sideOf } from "../src/explain/measurements";
import { isPart } from "../src/explain/parts";
import { echoReport } from "../src/echo/report";
import type { EchoGeometry } from "../src/geometry/echoMeasure";
import type { BeatMetrics } from "../src/sim/metrics";

describe("measurement explanations", () => {
  for (const id of MEASUREMENT_IDS) {
    it(`${id}: complete and plain`, () => {
      const m = MEASUREMENT_TEXT[id];
      expect(m, "missing explanation").toBeDefined();
      expect(m!.tagline.length).toBeLessThanOrEqual(40);
      expect(m!.what.length).toBeGreaterThan(40);
      expect(m!.site.length).toBeGreaterThan(0);
      for (const p of m!.site) expect(isPart(p), p).toBe(true);
      expect(m!.low ?? m!.high, "a low or high side").toBeDefined();
      for (const side of [m!.low, m!.high]) {
        if (!side) continue;
        expect(side.meaning.length).toBeGreaterThan(20);
        expect(side.affects.length).toBeGreaterThan(0);
        for (const a of side.affects) expect(isPart(a.part), a.part).toBe(true);
      }
      expect(m!.watch.length).toBeGreaterThan(0);
      const text = JSON.stringify(m);
      expect(text).not.toMatch(/reconstruct/i);
    });
  }

  it("every echo report row belongs to a measurement", () => {
    const g = { ivsd: 9, lvidd: 49, pwtd: 7, ivss: 12, lvids: 36, pwts: 10, laAp: 38, aorticRoot: 26, tapse: 22, mapse: 14 } as EchoGeometry;
    const m = { valves: { mitral: { peakVelocity: 1, meanGradient: 1 }, aortic: { peakVelocity: 1.2, meanGradient: 3 } }, mitralPressureHalfTime: 60 } as unknown as BeatMetrics;
    for (const row of echoReport(g, m)) expect(ECHO_ROW_MEASUREMENT[row.id], row.id).toBeDefined();
  });

  it("reads a value as low, normal or high against its range", () => {
    expect(sideOf(35, [52, 72])).toBe("low");
    expect(sideOf(60, [52, 72])).toBe("normal");
    expect(sideOf(80, [52, 72])).toBe("high");
    expect(sideOf(NaN, [52, 72])).toBe("normal");
  });
});

describe("echo rows that point the other way", () => {
  it("send a long DT and a small valve area to the right side", async () => {
    const { rowSide } = await import("../src/explain/measurements");
    expect(rowSide("dt", 300, [160, 240])).toBe("low"); // slow relaxation
    expect(rowSide("mva", 1.0, [3, 6])).toBe("high"); // stenosis
    expect(rowSide("eOverA", 0.6, [0.8, 2])).toBe("low");
  });
});
