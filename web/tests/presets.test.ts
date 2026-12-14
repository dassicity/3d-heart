// Presets are combinations: each must reproduce its own hallmarks as a whole.
import { describe, expect, it } from "vitest";
import { checkHallmarks } from "../src/sim/hallmarks";
import { SimulationRun } from "../src/sim/run";
import { compose } from "../src/variabilities/compose";
import { PRESETS } from "../src/variabilities/presets";
import { byId } from "../src/variabilities/registry";
import { resolveSettings } from "../src/variabilities/types";

describe("presets", () => {
  for (const preset of PRESETS) {
    it(`${preset.label} reproduces its hallmarks`, () => {
      const active = Object.entries(preset.conditions).map(([id, s]) => ({ variability: byId(id), settings: resolveSettings(byId(id), s) }));
      const { scenario, conflicts } = compose(active);
      expect(conflicts).toEqual([]);
      const run = new SimulationRun(scenario.circulation);
      expect(run.settle(90)).toBe(true);
      expect(checkHallmarks(run.summary(), preset.hallmarks)).toEqual([]);
    });
  }
});
