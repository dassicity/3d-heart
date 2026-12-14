// Cross-language check: the TypeScript loader reproduces src/atlas.py.
// Reference values in the manifest were computed in Python (float64) by
// prep/export_atlas.py; FINDINGS.md §5 reports LV 141.4 / 61.8 mL.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { Atlas, type AtlasManifest, type Phase } from "../src/geometry/atlas";

const dir = resolve(__dirname, "../public/atlas");
const manifest = JSON.parse(readFileSync(`${dir}/ukb_biv.json`, "utf8")) as AtlasManifest;
const bin = readFileSync(`${dir}/ukb_biv.bin`);
const atlas = Atlas.fromBuffers(
  manifest,
  bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) as ArrayBuffer,
);

function volumes(b: number[]) {
  const at = (phase: Phase) => atlas.shape(b, phase);
  const ed = at("ED"), es = at("ES");
  return {
    LV_EDV: atlas.cavityVolume(ed, "LV"),
    LV_ESV: atlas.cavityVolume(es, "LV"),
    RV_EDV: atlas.cavityVolume(ed, "RV"),
    RV_ESV: atlas.cavityVolume(es, "RV"),
  };
}

describe("exported atlas", () => {
  it("has the verified template dimensions", () => {
    expect(atlas.nVertices).toBe(5810);
    expect(atlas.faces.length).toBe(11760 * 3);
    expect(atlas.nModes).toBe(10);
  });

  it("mean-shape cavity volumes match Python", () => {
    const got = volumes([]);
    for (const [k, v] of Object.entries(manifest.reference.meanVolumesMl)) {
      expect(got[k as keyof typeof got]).toBeCloseTo(v, 2);
    }
    expect(got.LV_EDV).toBeCloseTo(141.4, 1);
    expect(got.LV_ESV).toBeCloseTo(61.8, 1);
  });

  it("non-trivial shape weights reproduce Python", () => {
    const b = manifest.reference.testB;
    const got = volumes(b);
    for (const [k, v] of Object.entries(manifest.reference.testVolumesMl)) {
      expect(got[k as keyof typeof got]).toBeCloseTo(v, 2);
    }
    const ed = atlas.shape(b, "ED");
    const apex = manifest.landmarks.APEX * 3;
    manifest.reference.testApexED.forEach((c, i) => expect(ed[apex + i]).toBeCloseTo(c, 3));
  });

  it("rejects more weights than exported modes", () => {
    expect(() => atlas.shape(new Array(11).fill(0), "ED")).toThrow();
  });
});
