// Volume-driven ventricle motion: the mesh cavities must hold exactly the
// volumes the simulation asks for, across the healthy cycle and beyond it.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { Atlas, type AtlasManifest } from "../src/geometry/atlas";
import { assignSegments } from "../src/geometry/conduction";
import { VentricleMotion } from "../src/geometry/motion";

const dir = resolve(__dirname, "../public/atlas");
const bin = readFileSync(`${dir}/ukb_biv.bin`);
const atlas = Atlas.fromBuffers(
  JSON.parse(readFileSync(`${dir}/ukb_biv.json`, "utf8")) as AtlasManifest,
  bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) as ArrayBuffer,
);

describe("ventricle motion", () => {
  const motion = new VentricleMotion(atlas);

  it("reproduces the atlas LV volumes at phase 0 and 1", () => {
    expect(motion.atlasVolumes.lvEd).toBeCloseTo(141.4, 1);
    expect(motion.atlasVolumes.lvEs).toBeCloseTo(61.8, 1);
  });

  // Healthy cycle (simulated LV 142 → 60, RV 143 → 62), then dilated and small hearts.
  const targets: [number, number][] = [
    [142, 143], [100, 102], [60, 62], [141.4, 178.9], [200, 240], [45, 50],
  ];

  for (const [lv, rv] of targets) {
    it(`holds LV ${lv} mL and RV ${rv} mL`, () => {
      motion.update(lv, rv);
      expect(Math.abs(atlas.cavityVolume(motion.positions, "LV") - lv)).toBeLessThan(0.05);
      expect(Math.abs(atlas.cavityVolume(motion.positions, "RV") - rv)).toBeLessThan(0.05);
    });
  }

  it("returns to the exact atlas ED shape at the atlas ED volumes", () => {
    motion.update(141.4, 178.9);
    const ed = atlas.shape([], "ED");
    let worst = 0;
    for (let i = 0; i < ed.length; i++) worst = Math.max(worst, Math.abs(ed[i] - motion.positions[i]));
    expect(worst).toBeLessThan(0.1);
  });
});

describe("remodelling", () => {
  const thickness = (p: Float32Array) => {
    const at = (i: number) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
    const d = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const L = atlas.landmarks;
    return { ivs: d(at(L.LV_ENDO_SEPTAL), at(L.SEPTUM_RV_SIDE)), pw: d(at(L.LV_ENDO_LATERAL), at(L.LV_EPI_LATERAL)) };
  };
  const base = thickness(new VentricleMotion(atlas).positions);

  it("thickens the septum and posterior wall by the requested millimetres", () => {
    const m = new VentricleMotion(atlas, [], { lvWall: 4, rvWall: 0 });
    const t = thickness(m.positions);
    expect(t.ivs - base.ivs).toBeCloseTo(4, 0);
    expect(t.pw - base.pw).toBeCloseTo(4, 0);
    expect(m.atlasVolumes.lvEd).toBeLessThan(141.4); // concentric: the cavity shrinks
  });

  it("keeps the valve rings the same size when the wall thickens", () => {
    const ring = atlas.verticesOf("MITRAL_VALVE_CUT");
    const m = new VentricleMotion(atlas, [], { lvWall: 4, rvWall: 3 });
    const ed = atlas.shape([], "ED");
    let worst = 0;
    for (const v of ring) worst = Math.max(worst, Math.hypot(ed[v * 3] - m.positions[v * 3], ed[v * 3 + 1] - m.positions[v * 3 + 1], ed[v * 3 + 2] - m.positions[v * 3 + 2]));
    expect(worst).toBeLessThan(0.5);
  });

  for (const edv of [90, 220, 300]) {
    it(`resizes the LV to an end-diastolic volume of ${edv} mL and still beats on volume`, () => {
      const m = new VentricleMotion(atlas, [], { lvWall: 0, rvWall: 0, lvEdv: edv });
      expect(m.atlasVolumes.lvEd).toBeCloseTo(edv, 0);
      m.update(edv * 0.55, 150);
      expect(Math.abs(atlas.cavityVolume(m.positions, "LV") - edv * 0.55)).toBeLessThan(0.05);
    });
  }

  it("resizes the RV to its end-diastolic volume", () => {
    const m = new VentricleMotion(atlas, [], { lvWall: 0, rvWall: 2, rvEdv: 260 });
    m.update(141.4, 260);
    expect(Math.abs(atlas.cavityVolume(m.positions, "RV") - 260)).toBeLessThan(0.05);
    expect(Math.abs(m.phaseRV)).toBeLessThan(0.1); // drawn at rest size, not stretched to it
  });
});

describe("regional motion", () => {
  const segmentOf = assignSegments(atlas, atlas.shape([], "ED"));
  const LAD = [1, 2, 7, 8, 13, 14, 17];
  const lad = (v: number) => LAD.includes(segmentOf[v]);
  const excursion = (m: VentricleMotion, pick: (v: number) => boolean) => {
    const ed = atlas.shape([], "ED");
    let sum = 0, k = 0;
    for (const v of atlas.verticesOf("LV_ENDOCARDIAL")) {
      if (!pick(v)) continue;
      sum += Math.hypot(m.positions[v * 3] - ed[v * 3], m.positions[v * 3 + 1] - ed[v * 3 + 1], m.positions[v * 3 + 2] - ed[v * 3 + 2]);
      k++;
    }
    return sum / k;
  };

  it("keeps an akinetic territory still while the rest works harder to eject the same volume", () => {
    const normal = new VentricleMotion(atlas);
    const c = new Array(21).fill(1);
    for (const s of LAD) c[s - 1] = 0;
    const infarct = new VentricleMotion(atlas, [], undefined, { contractility: c });
    // An LAD infarct ejects less: end-systole at ~85 mL rather than the healthy 62.
    for (const m of [normal, infarct]) m.update(85, 84);
    expect(Math.abs(atlas.cavityVolume(infarct.positions, "LV") - 85)).toBeLessThan(0.05);
    expect(infarct.phaseLV).toBeLessThan(2);
    // Interior of the territory (segment borders are softened) moves far less…
    expect(excursion(infarct, (v) => [7, 13, 17].includes(segmentOf[v]))).toBeLessThan(0.45 * excursion(normal, (v) => [7, 13, 17].includes(segmentOf[v])));
    // …and remote segments move more than normal to compensate.
    expect(excursion(infarct, (v) => !lad(v))).toBeGreaterThan(1.1 * excursion(normal, (v) => !lad(v)));
  });

  it("thickens only the segments asked for (asymmetric septal hypertrophy)", () => {
    const thickness = (p: Float32Array) => {
      const at = (i: number) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
      const d = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      const L = atlas.landmarks;
      return { ivs: d(at(L.LV_ENDO_SEPTAL), at(L.SEPTUM_RV_SIDE)), pw: d(at(L.LV_ENDO_LATERAL), at(L.LV_EPI_LATERAL)) };
    };
    const wall = new Array(21).fill(0);
    for (const s of [2, 3, 8, 9, 14]) wall[s - 1] = 10;
    const base = thickness(new VentricleMotion(atlas).positions);
    const hcm = thickness(new VentricleMotion(atlas, [], { lvWall: 0, rvWall: 0, segmentWall: wall }).positions);
    expect(hcm.ivs - base.ivs).toBeGreaterThan(6);
    expect(hcm.pw - base.pw).toBeLessThan(2);
  });

  it("rotates without changing volume when twist is added", () => {
    const m = new VentricleMotion(atlas, [], undefined, { twist: 15 });
    m.update(62, 84);
    expect(Math.abs(atlas.cavityVolume(m.positions, "LV") - 62)).toBeLessThan(0.3);
  });

  it("flattens the septum toward the LV (D-shape) while both cavities still hold their volumes", () => {
    const m = new VentricleMotion(atlas);
    const L = atlas.landmarks;
    const at = (p: Float32Array, i: number) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
    const d = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    m.update(110, 150);
    const normal = d(at(m.positions, L.LV_ENDO_SEPTAL), at(m.positions, L.LV_ENDO_LATERAL));
    m.update(110, 150, -12);
    expect(Math.abs(atlas.cavityVolume(m.positions, "LV") - 110)).toBeLessThan(0.3);
    expect(Math.abs(atlas.cavityVolume(m.positions, "RV") - 150)).toBeLessThan(0.1);
    // The septal–lateral diameter shrinks: the septum has moved toward the free wall.
    expect(d(at(m.positions, L.LV_ENDO_SEPTAL), at(m.positions, L.LV_ENDO_LATERAL))).toBeLessThan(normal - 3);
  });
});
