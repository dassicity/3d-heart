/**
 * Run a scenario to steady state and read it the way the patient was read:
 * the virtual echo report on the posed heart, plus the vitals and pressures a
 * record also holds (pulse, blood pressure, SpO₂, RA pressure for the JVP).
 *
 * Verification and tests only (reads the atlas from disk).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Atlas, type AtlasManifest } from "../geometry/atlas";
import { extractAnnuli } from "../geometry/annulus";
import { EchoMeasurer } from "../geometry/echoMeasure";
import { echoReport, type EchoRow } from "../echo/report";
import { measureScenario } from "../echo/measureScenario";
import type { BeatMetrics } from "../sim/metrics";
import { SimulationRun } from "../sim/run";
import { compose } from "../variabilities/compose";
import { byId } from "../variabilities/registry";
import type { Scenario } from "../variabilities/scenario";
import { resolveSettings, type Settings } from "../variabilities/types";

export interface Simulated {
  /** The echo report rows (ids as in echo/report.ts). */
  rows: EchoRow[];
  /** Row values by id, plus the extra readings below. */
  values: Record<string, number>;
  summary: ReturnType<SimulationRun["summary"]>;
  beats: BeatMetrics[];
}

const dir = resolve(import.meta.dirname, "../../public/atlas");
let cached: { atlas: Atlas; measurer: EchoMeasurer } | null = null;

export function loadAtlas(): { atlas: Atlas; measurer: EchoMeasurer } {
  if (!cached) {
    const bin = readFileSync(`${dir}/ukb_biv.bin`);
    const atlas = Atlas.fromBuffers(
      JSON.parse(readFileSync(`${dir}/ukb_biv.json`, "utf8")) as AtlasManifest,
      bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) as ArrayBuffer,
    );
    cached = { atlas, measurer: new EchoMeasurer(atlas, extractAnnuli(atlas, atlas.shape([], "ED"))) };
  }
  return cached;
}

export const scenarioOf = (conditions: Record<string, Settings>): Scenario =>
  compose(Object.entries(conditions).map(([id, s]) => ({ variability: byId(id), settings: resolveSettings(byId(id), s) }))).scenario;

export function simulate(scenario: Scenario, seconds = 90): Simulated {
  const { atlas, measurer } = loadAtlas();
  const run = new SimulationRun(scenario.circulation);
  run.settle(seconds);
  const m = run.summary();
  const g = measureScenario(atlas, measurer, scenario, m);
  const rows = echoReport(g, m);
  const beats = run.beats.filter((b) => b.start >= run.circulation.t - 20);
  const es = beats.map((b) => b.mitralE).filter((e) => e > 0);
  const values: Record<string, number> = {
    ...Object.fromEntries(rows.map((row) => [row.id, row.value])),
    saO2: m.saO2,
    raMean: m.raMean,
    rrCv: m.rrCv,
    mitralEMin: Math.min(...es),
    mitralEMax: Math.max(...es),
    lvEdv: m.lvEdv,
    lvEsv: m.lvEsv,
    strokeVolume: m.lvEdv - m.lvEsv,
    forwardOutput: m.effectiveCo,
    laMean: m.laMean,
    paSys: m.paSys,
  };
  return { rows, values, summary: m, beats };
}
