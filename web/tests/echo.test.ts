// Virtual echo: views, measurements on the drawn heart and the report's
// derived quantities.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { Atlas, type AtlasManifest } from "../src/geometry/atlas";
import { VALVES, dot, lvFrame, type ValveId, type Vec3 } from "../src/geometry/anatomy";
import { annulusFrame, extractAnnuli } from "../src/geometry/annulus";
import { EchoMeasurer } from "../src/geometry/echoMeasure";
import { ECHO_VIEWS, echoViewPlane, screenRight, type EchoAnatomy, type EchoView } from "../src/geometry/echoViews";
import { VentricleMotion } from "../src/geometry/motion";
import { echoReport } from "../src/echo/report";
import { clipPlanes } from "../src/render/clip";
import { SimulationRun } from "../src/sim/run";
import { compose } from "../src/variabilities/compose";
import { byId } from "../src/variabilities/registry";
import type { Scenario } from "../src/variabilities/scenario";
import { resolveSettings, type Settings } from "../src/variabilities/types";

const dir = resolve(__dirname, "../public/atlas");
const bin = readFileSync(`${dir}/ukb_biv.bin`);
const atlas = Atlas.fromBuffers(
  JSON.parse(readFileSync(`${dir}/ukb_biv.json`, "utf8")) as AtlasManifest,
  bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) as ArrayBuffer,
);
const meanED = atlas.shape([], "ED");
const rings = extractAnnuli(atlas, meanED);
const measurer = new EchoMeasurer(atlas, rings);

/** Run a scenario to steady state and read its echo report. */
function echoOf(scenario: Scenario): Record<string, number> {
  const run = new SimulationRun(scenario.circulation);
  run.settle(90);
  const m = run.summary();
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
  const g = measurer.measure(motion, {
    lvEdv: m.lvEdv, lvEsv: m.lvEsv, rvEdv: m.rvEdv, rvEsv: m.rvEsv,
    septalDia: m.septalShiftDia, septalSys: m.septalShiftSys,
    laMax: m.laMax, raMax: m.raMax, aorticPressure: m.aoMean, pulmonaryPressure: m.paMean,
    aorticRootMm: scenario.structures.aorticRoot,
  });
  return Object.fromEntries(echoReport(g, m).map((row) => [row.id, row.value]));
}
const scenarioOf = (conds: Record<string, Settings>) =>
  compose(Object.entries(conds).map(([id, s]) => ({ variability: byId(id), settings: resolveSettings(byId(id), s) }))).scenario;

const healthy = echoOf(scenarioOf({}));

describe("virtual echo on the healthy heart", () => {
  it("measures normal adult dimensions and function", () => {
    const within: Record<string, [number, number]> = {
      ivsd: [6, 10], lvidd: [42, 58], pwtd: [6, 10], lvids: [25, 40], fs: [25, 43], efTeichholz: [50, 72],
      laAp: [30, 40], tapse: [17, 30], mapse: [10, 20], eOverA: [0.8, 2.2], dt: [140, 240], trVelocity: [1.5, 2.8], rvsp: [15, 35],
    };
    for (const [k, [lo, hi]] of Object.entries(within)) {
      expect(healthy[k], k).toBeGreaterThanOrEqual(lo);
      expect(healthy[k], k).toBeLessThanOrEqual(hi);
    }
  });
});

describe("virtual echo follows disease", () => {
  it("dilates the LV in DCM and thickens the septum in HCM and walls in hypertension", () => {
    expect(echoOf(scenarioOf({ dcm: {} })).lvidd).toBeGreaterThan(healthy.lvidd + 6);
    expect(echoOf(scenarioOf({ hcm: {} })).ivsd).toBeGreaterThan(15);
    const htn = echoOf(scenarioOf({ "hypertensive-heart": {} }));
    expect(htn.pwtd).toBeGreaterThan(healthy.pwtd + 2);
    expect(htn.rwt).toBeGreaterThan(healthy.rwt);
  });

  it("reads mitral stenosis from the Doppler: long pressure half-time, small valve area, high gradient", () => {
    const ms = echoOf(scenarioOf({ "mitral-stenosis": { severity: "severe" } }));
    expect(ms.pht).toBeGreaterThan(150);
    expect(ms.mva).toBeLessThan(1.5);
    expect(ms.mitralMeanGradient).toBeGreaterThan(10);
    expect(ms.laAp).toBeGreaterThan(healthy.laAp + 5);
  });

  it("finds pulmonary hypertension from the TR jet", () => {
    const pah = echoOf(scenarioOf({ pah: { severity: "moderate" } }));
    expect(pah.trVelocity).toBeGreaterThan(3.2);
    expect(pah.rvsp).toBeGreaterThan(50);
  });
});

describe("echo views", () => {
  const lv = lvFrame(atlas, meanED);
  const anatomy: EchoAnatomy = {
    lv,
    centres: Object.fromEntries(VALVES.map((v) => [v.id, annulusFrame(rings[v.id], meanED).innerCentre])) as Record<ValveId, Vec3>,
  };
  const view = (v: EchoView) => {
    const p = echoViewPlane(v, anatomy);
    return { p, right: screenRight(p) };
  };
  const LEFT: Vec3 = [1, 0, 0], ANTERIOR: Vec3 = [0, -1, 0];

  it("orients each view the way echo displays it", () => {
    const a4c = view("a4c");
    expect(dot(a4c.p.up, lv.axis)).toBeGreaterThan(0.99); // apex at the top
    expect(dot(a4c.right, lv.septal)).toBeLessThan(-0.5); // LV lateral wall on the right, RV on the left
    const plax = view("plax");
    expect(dot(plax.right, lv.axis)).toBeLessThan(-0.5); // apex on the left, aorta on the right
    expect(dot(plax.p.up, ANTERIOR)).toBeGreaterThan(0.5); // RV (anterior) at the top
    for (const v of ["psaxAv", "psaxMv", "psaxPm", "psaxApex"] as const) {
      const s = view(v);
      expect(dot(s.p.toViewer, lv.axis)).toBeGreaterThan(0.99); // seen from the apex
      expect(dot(s.right, LEFT)).toBeGreaterThan(0.3); // patient's left on the right
    }
    const a2c = view("a2c");
    expect(dot(a2c.right, ANTERIOR)).toBeGreaterThan(0.5); // anterior wall on the right
    expect(Object.keys(ECHO_VIEWS)).toHaveLength(8);
  });

  it("keeps only a thin slab about the plane for a thin slice", () => {
    const planes = clipPlanes("a4c", 0.5, false, true, lv, anatomy, (v) => new THREE.Vector3(...v));
    expect(planes).toHaveLength(2);
    const p = echoViewPlane("a4c", anatomy);
    const on = new THREE.Vector3(...p.point);
    const off = on.clone().add(new THREE.Vector3(...p.normal).multiplyScalar(10));
    expect(planes.every((pl) => pl.distanceToPoint(on) >= 0)).toBe(true);
    expect(planes.some((pl) => pl.distanceToPoint(off) < 0)).toBe(true);
  });
});
