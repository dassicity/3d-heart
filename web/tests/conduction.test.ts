// Segments, conduction geometry and conduction patterns.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { Atlas, type AtlasManifest } from "../src/geometry/atlas";
import { buildConductionGeometry } from "../src/geometry/conduction";
import { lvShareField } from "../src/geometry/fields";
import { renderSegmentTable } from "../src/geometry/segmentTableSource";
import { LV_WEIGHTS, RV_WEIGHTS, conductedPattern, focalPattern, qrsDuration, segmentActivation } from "../src/sim/conduction";
import { SEGMENTS } from "../src/sim/segments";

const dir = resolve(__dirname, "../public/atlas");
const bin = readFileSync(`${dir}/ukb_biv.bin`);
const atlas = Atlas.fromBuffers(
  JSON.parse(readFileSync(`${dir}/ukb_biv.json`, "utf8")) as AtlasManifest,
  bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) as ArrayBuffer,
);
const geo = buildConductionGeometry(atlas, atlas.shape([], "ED"));

describe("segment map", () => {
  it("puts every LV vertex in an AHA segment (1–17) and every RV free-wall vertex in 18–21", () => {
    const share = lvShareField(atlas);
    for (let v = 0; v < atlas.nVertices; v++) {
      const s = geo.segmentOf[v];
      if (share[v] >= 0.5) expect(s >= 1 && s <= 17).toBe(true);
      else expect(s >= 18 && s <= 21).toBe(true);
    }
  });

  it("uses every segment, with weights summing to 1 per ventricle", () => {
    const lv = LV_WEIGHTS.reduce((a, b) => a + b, 0);
    const rv = RV_WEIGHTS.reduce((a, b) => a + b, 0);
    expect(lv).toBeCloseTo(1, 2);
    expect(rv).toBeCloseTo(1, 2);
    for (const s of SEGMENTS) expect(geo.table.weight[s.id - 1]).toBeGreaterThan(0.01);
  });

  it("reaches every vertex from every source through myocardium", () => {
    for (const d of Object.values(geo.distance)) expect(d.every(Number.isFinite)).toBe(true);
  });

  it("matches the generated table the simulation uses (run `npm run gen:segments`)", () => {
    expect(readFileSync(resolve(__dirname, "../src/sim/segmentTable.generated.ts"), "utf8")).toBe(renderSegmentTable(geo.table));
  });
});

describe("conduction patterns", () => {
  const ms = (x: number) => x * 1000;
  const normal = segmentActivation(conductedPattern("normal", 1));
  const lbbb = segmentActivation(conductedPattern("lbbb", 1));
  const rbbb = segmentActivation(conductedPattern("rbbb", 1));
  const rvPace = segmentActivation(focalPattern([{ site: "rv-apex", delay: 0 }], 1));
  const crt = segmentActivation(focalPattern([{ site: "rv-apex", delay: 0 }, { site: "lv-lateral", delay: 0 }], 1));

  it("gives clinical QRS widths", () => {
    expect(ms(qrsDuration(normal))).toBeGreaterThan(70);
    expect(ms(qrsDuration(normal))).toBeLessThan(100);
    expect(ms(qrsDuration(lbbb))).toBeGreaterThanOrEqual(130);
    expect(ms(qrsDuration(lbbb))).toBeLessThan(180);
    expect(ms(qrsDuration(rbbb))).toBeGreaterThanOrEqual(120);
    expect(ms(qrsDuration(rvPace))).toBeGreaterThan(140);
    expect(qrsDuration(crt)).toBeLessThan(qrsDuration(rvPace));
  });

  it("activates the septum before the basal lateral wall normally", () => {
    expect(normal[7]).toBeLessThan(normal[5]); // mid anteroseptal before basal anterolateral
  });

  it("activates the LV lateral wall last in LBBB and the RV free wall last in RBBB", () => {
    const lastOf = (a: number[]) => a.indexOf(Math.max(...a)) + 1;
    expect([5, 6, 11, 12]).toContain(lastOf(lbbb));
    expect([18, 19, 20, 21]).toContain(lastOf(rbbb));
  });

  it("pre-excites the accessory-pathway region in WPW", () => {
    const wpw = segmentActivation(conductedPattern("normal", 1, { site: "ap-left-lateral", preexcitation: 0.04 }));
    expect(wpw[4]).toBeLessThan(normal[4] - 0.02); // basal inferolateral activated early
    expect(qrsDuration(wpw)).toBeGreaterThan(qrsDuration(normal));
  });
});
