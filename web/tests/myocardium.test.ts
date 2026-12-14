// Myocardial function beyond single hallmarks: shape modes sized to the drawn
// heart, beat-to-beat mechanics, relaxation, SAM and coronary territories.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { Atlas, type AtlasManifest } from "../src/geometry/atlas";
import { buildShapeModeTable, renderShapeModeTable } from "../src/geometry/shapeModes";
import { VentricleMotion } from "../src/geometry/motion";
import { healthyAdult, type CirculationParams } from "../src/sim/params";
import { SimulationRun } from "../src/sim/run";
import { shapeModeVolumes } from "../src/sim/shapeModes";
import { compose } from "../src/variabilities/compose";
import { territory } from "../src/variabilities/myocardium";
import { byId } from "../src/variabilities/registry";
import { resolveSettings, type Settings } from "../src/variabilities/types";

const dir = resolve(__dirname, "../public/atlas");
const bin = readFileSync(`${dir}/ukb_biv.bin`);
const atlas = Atlas.fromBuffers(
  JSON.parse(readFileSync(`${dir}/ukb_biv.json`, "utf8")) as AtlasManifest,
  bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) as ArrayBuffer,
);

const steady = (edit: (p: CirculationParams) => void = () => {}) => {
  const p = healthyAdult();
  edit(p);
  const run = new SimulationRun(p);
  run.settle(90);
  return { run, beat: run.summary() };
};

const scenarioOf = (id: string, settings: Settings = {}) => compose([{ variability: byId(id), settings: resolveSettings(byId(id), settings) }]).scenario;

describe("population shape modes", () => {
  it("matches the generated table the simulation uses (run `npm run gen:modes`)", () => {
    expect(readFileSync(resolve(__dirname, "../src/sim/shapeModes.generated.ts"), "utf8")).toBe(renderShapeModeTable(buildShapeModeTable(atlas)));
  });

  it("predicts the drawn volumes of a mixed shape from the per-mode cubics", () => {
    const w = [-1.2, 0.8, -0.5, 1, 0.6, -0.7, 0.4, 0.3, -0.9, 0.5];
    const predicted = shapeModeVolumes(w);
    const ed = atlas.shape(w, "ED");
    expect(Math.abs(predicted.lvEdv / atlas.cavityVolume(ed, "LV") - 1)).toBeLessThan(0.03);
    expect(Math.abs(predicted.rvEdv / atlas.cavityVolume(ed, "RV") - 1)).toBeLessThan(0.03);
  });

  it("sizes the physiology to the drawn heart: the LV beats from its own end-diastolic shape", () => {
    const scenario = scenarioOf("population-shape", { pc1: -2 });
    const run = new SimulationRun(scenario.circulation);
    run.settle(90);
    const motion = new VentricleMotion(atlas, scenario.anatomy.shape);
    const beat = run.lastBeat!;
    // Drawn LV EDV 209 mL: the simulated end-diastole sits within a few percent of the shape's own.
    expect(Math.abs(beat.lvEdv / motion.atlasVolumes.lvEd - 1)).toBeLessThan(0.06);
    motion.update(beat.lvEdv, beat.rvEdv);
    expect(Math.abs(motion.phaseLV)).toBeLessThan(0.15);
  });
});

describe("myocardial mechanics", () => {
  it("slows relaxation: longer τ and IVRT, lower E, higher A", () => {
    const normal = steady().beat;
    const slow = steady((p) => { p.activation.lvRelaxation = 2.5; }).beat;
    expect(slow.tau).toBeGreaterThan(normal.tau + 15);
    expect(slow.ivrt).toBeGreaterThan(normal.ivrt + 30);
    expect(slow.mitralE).toBeLessThan(normal.mitralE);
    expect(slow.mitralA).toBeGreaterThan(normal.mitralA);
  });

  it("makes stroke volume follow preload more steeply with Frank–Starling gain", () => {
    const sv = (gain: number, extra: number) => steady((p) => { p.mechanics.frankStarling = gain; p.bloodVolume += extra; }).beat.lvSv;
    const plain = sv(0, 500) - sv(0, 0);
    const steep = sv(1, 500) - sv(1, 0);
    expect(steep).toBeGreaterThan(1.3 * plain);
  });

  it("raises contractility with rate (Bowditch) and lowers it in a failing heart", () => {
    const ef = (ff: number) => steady((p) => { p.mechanics.forceFrequency = ff; p.heartRate = 120; }).beat.lvEf;
    expect(ef(0.5)).toBeGreaterThan(ef(0) + 0.02);
    expect(ef(-0.3)).toBeLessThan(ef(0) - 0.01);
  });

  it("recovers stroke volume against a raised afterload with the Anrep effect", () => {
    const sv = (anrep: number) => steady((p) => { p.mechanics.anrep = anrep; p.resistances.systemic *= 1.5; }).beat.lvSv;
    expect(sv(0.5)).toBeGreaterThan(sv(0) + 2);
  });
});

describe("dynamic outflow obstruction", () => {
  it("rises when the LV is underfilled or driven harder, as in obstructive HCM", () => {
    const base = scenarioOf("hcm").circulation;
    const run = (edit: (p: CirculationParams) => void) => {
      const p = structuredClone(base);
      edit(p);
      const r = new SimulationRun(p);
      r.settle(90);
      return r.summary();
    };
    const rest = run(() => {});
    const dry = run((p) => { p.bloodVolume -= 250; });
    const inotrope = run((p) => { p.chambers.lv.ees *= 1.4; });
    const filled = run((p) => { p.bloodVolume += 400; });
    expect(dry.aorticPeakGradient).toBeGreaterThan(rest.aorticPeakGradient + 8);
    expect(inotrope.aorticPeakGradient).toBeGreaterThan(rest.aorticPeakGradient + 15);
    // …and falls with volume loading, the bedside treatment.
    expect(filled.aorticPeakGradient).toBeLessThan(rest.aorticPeakGradient - 8);
  });

  it("opens a mitral leak while SAM holds the leaflet off coaptation", () => {
    const withSam = steady((p) => Object.assign(p, scenarioOf("hcm").circulation)).beat;
    const noSam = steady((p) => Object.assign(p, scenarioOf("hcm", { obstruction: "no" }).circulation)).beat;
    expect(withSam.valves.mitral.regurgitantFraction).toBeGreaterThan(noSam.valves.mitral.regurgitantFraction + 0.05);
  });
});

describe("coronary territories", () => {
  it("assigns the inferior wall by dominance", () => {
    expect(territory("rca", "proximal", "right").core).toEqual(expect.arrayContaining([4, 10, 15, 18]));
    expect(territory("rca", "proximal", "left").core).not.toContain(4);
    expect(territory("lcx", "proximal", "left").core).toEqual(expect.arrayContaining([4, 10, 15]));
  });

  it("takes more of the wall the closer to the origin the LAD is blocked", () => {
    const ef = (s: string) => {
      const run = new SimulationRun(scenarioOf("myocardial-infarction", { site: s }).circulation);
      run.settle(90);
      return run.summary().lvEf;
    };
    expect(ef("proximal")).toBeLessThan(ef("mid"));
    expect(ef("mid")).toBeLessThan(ef("distal"));
  });
});
