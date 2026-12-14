// Leaflets must open to the simulated orifice area, meet when a competent
// valve shuts, and leave a gap proportional to a regurgitant orifice.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { Atlas, type AtlasManifest } from "../src/geometry/atlas";
import { VALVES, type ValveId } from "../src/geometry/anatomy";
import { annulusFrame, extractAnnuli, type AnnulusFrame } from "../src/geometry/annulus";
import { ValveLeaflets, type LeafletDrive } from "../src/geometry/leaflets";
import { healthyScenario } from "../src/variabilities/scenario";

const dir = resolve(__dirname, "../public/atlas");
const bin = readFileSync(`${dir}/ukb_biv.bin`);
const atlas = Atlas.fromBuffers(
  JSON.parse(readFileSync(`${dir}/ukb_biv.json`, "utf8")) as AtlasManifest,
  bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) as ArrayBuffer,
);
const ed = atlas.shape([], "ED");
const rings = extractAnnuli(atlas, ed);
const frames = Object.fromEntries(VALVES.map((v) => [v.id, annulusFrame(rings[v.id], ed)])) as Record<ValveId, AnnulusFrame>;
const NORMAL = { mitral: 5.0, aortic: 3.8, tricuspid: 6.0, pulmonary: 5.5 };

/** Mean distance of the aortic cusp tips at their mid-edge (the Y centre) from the orifice centre, as a fraction of radius. */
function aorticTipSpread(drive: Partial<LeafletDrive>): number {
  const looks = healthyScenario().looks;
  const leaflets = new ValveLeaflets(looks);
  const d = (id: ValveId): LeafletDrive => ({ zeta: 0, areaOpen: NORMAL[id], areaClosed: 0, areaNormal: NORMAL[id], ...(id === "aortic" ? drive : {}) });
  leaflets.update(frames, { mitral: d("mitral"), aortic: d("aortic"), tricuspid: d("tricuspid"), pulmonary: d("pulmonary") });
  const g = leaflets.groups.aortic;
  const f = frames.aortic;
  const rows = 7, cols = 14;
  let sum = 0;
  for (let k = 0; k < 3; k++) {
    const base = (k * rows * cols + (rows - 1) * cols + Math.floor(cols / 2)) * 3; // tip row, middle column
    const p = [g.positions[base], g.positions[base + 1], g.positions[base + 2]];
    const v = p.map((x, i) => x - f.innerCentre[i]);
    const along = v[0] * f.normal[0] + v[1] * f.normal[1] + v[2] * f.normal[2];
    sum += Math.hypot(v[0] - along * f.normal[0], v[1] - along * f.normal[1], v[2] - along * f.normal[2]);
  }
  return sum / 3 / f.innerRadius;
}

describe("aortic leaflets", () => {
  it("meet at the centre when a competent valve is shut", () => {
    expect(aorticTipSpread({ zeta: 0 })).toBeLessThan(0.12);
  });

  it("open to the simulated orifice: radius ∝ √(area fraction)", () => {
    for (const frac of [0.2, 0.5, 1]) {
      const spread = aorticTipSpread({ zeta: 1, areaOpen: NORMAL.aortic * frac });
      expect(spread).toBeGreaterThan(Math.sqrt(frac) - 0.15);
      expect(spread).toBeLessThan(Math.sqrt(frac) + 0.15);
    }
  });

  it("leave a regurgitant gap when shut", () => {
    const leak = aorticTipSpread({ zeta: 0, areaClosed: 0.5 });
    expect(leak).toBeGreaterThan(0.2);
    expect(leak).toBeGreaterThan(aorticTipSpread({ zeta: 0 }) + 0.15);
  });

  it("produce finite geometry for every valve and look", () => {
    const looks = healthyScenario().looks;
    looks.aortic.cusps = 2;
    looks.aortic.level = 1;
    looks.mitral.doming = 1;
    looks.mitral.prolapseLeaflet = 1;
    looks.mitral.prolapseDepth = 1;
    const leaflets = new ValveLeaflets(looks);
    // Fully shut (zeta 0) is the degenerate case: zero-length leaflets at the commissures.
    for (const zeta of [0, 5e-52, 0.5, 1]) {
      const d = (id: ValveId): LeafletDrive => ({ zeta, areaOpen: 1, areaClosed: 0.3, areaNormal: NORMAL[id] });
      leaflets.update(frames, { mitral: d("mitral"), aortic: d("aortic"), tricuspid: d("tricuspid"), pulmonary: d("pulmonary") });
      for (const g of Object.values(leaflets.groups)) expect(g.positions.every(Number.isFinite)).toBe(true);
    }
    const healthy = new ValveLeaflets(healthyScenario().looks);
    const shut = (id: ValveId): LeafletDrive => ({ zeta: 0, areaOpen: NORMAL[id], areaClosed: 0, areaNormal: NORMAL[id] });
    healthy.update(frames, { mitral: shut("mitral"), aortic: shut("aortic"), tricuspid: shut("tricuspid"), pulmonary: shut("pulmonary") });
    for (const g of Object.values(healthy.groups)) expect(g.positions.every(Number.isFinite)).toBe(true);
  });
});

describe("systolic anterior motion", () => {
  it("pulls the anterior mitral leaflet's tip toward the aortic valve and into the LV", () => {
    const tip = (sam: number) => {
      const leaflets = new ValveLeaflets(healthyScenario().looks);
      const d = (id: ValveId): LeafletDrive => ({ zeta: 0, areaOpen: NORMAL[id], areaClosed: 0, areaNormal: NORMAL[id], ...(id === "mitral" ? { sam } : {}) });
      leaflets.update(frames, { mitral: d("mitral"), aortic: d("aortic"), tricuspid: d("tricuspid"), pulmonary: d("pulmonary") });
      const g = leaflets.groups.mitral.positions;
      const base = ((7 - 1) * 14 + 7) * 3; // anterior leaflet (0): tip row, middle column
      return [g[base], g[base + 1], g[base + 2]];
    };
    const rest = tip(0), sam = tip(1);
    const dist = (p: number[], q: readonly number[]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    expect(dist(sam, frames.aortic.innerCentre)).toBeLessThan(dist(rest, frames.aortic.innerCentre) - 5);
    // Into the LV: against the mitral normal (which points to the LA).
    const n = frames.mitral.normal;
    const depth = (p: number[]) => -((p[0] - frames.mitral.innerCentre[0]) * n[0] + (p[1] - frames.mitral.innerCentre[1]) * n[1] + (p[2] - frames.mitral.innerCentre[2]) * n[2]);
    expect(depth(sam)).toBeGreaterThan(depth(rest) + 3);
    expect(sam.every(Number.isFinite)).toBe(true);
  });
});
