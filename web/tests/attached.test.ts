// Attached parametric anatomy: atria must hold the simulated volumes, and
// every part must join its valve ring exactly.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { Atlas, type AtlasManifest } from "../src/geometry/atlas";
import { VALVES, type ValveId } from "../src/geometry/anatomy";
import { annulusFrame, extractAnnuli, resampleRing } from "../src/geometry/annulus";
import { AttachedAnatomy } from "../src/geometry/attached";

const dir = resolve(__dirname, "../public/atlas");
const bin = readFileSync(`${dir}/ukb_biv.bin`);
const atlas = Atlas.fromBuffers(
  JSON.parse(readFileSync(`${dir}/ukb_biv.json`, "utf8")) as AtlasManifest,
  bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) as ArrayBuffer,
);
const positions = atlas.shape([], "ED");
const rings = extractAnnuli(atlas, positions);
const frames = Object.fromEntries(VALVES.map((v) => [v.id, annulusFrame(rings[v.id], positions)])) as Record<ValveId, ReturnType<typeof annulusFrame>>;

// Enclosed volume of a sac grid closed across its base ring, mL.
function sacVolume(pos: Float32Array, indices: Uint32Array, cols: number, rows: number, centre: number[]): number {
  const at = (v: number) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
  const det = (a: number[], b: number[], c: number[]) =>
    a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  let v = 0;
  const sacTris = ((rows - 1) * cols * 2 + cols) * 3;
  for (let k = 0; k < sacTris; k += 3) v += det(at(indices[k]), at(indices[k + 1]), at(indices[k + 2]));
  for (let c = 0; c < cols; c++) v += det(centre, at(c), at((c + 1) % cols));
  return Math.abs(v) / 6000;
}

describe("valve annuli", () => {
  it("orders each ring and orients each normal out of its ventricle", () => {
    expect(rings.mitral.outer.length).toBe(48);
    expect(rings.aortic.outer.length).toBe(24);
    expect(rings.tricuspid.outer.length).toBe(40);
    expect(rings.pulmonary.outer.length).toBe(32);
    // Mitral normal points to the LA: rightward, posterior, superior (LPS: −x, +y, +z).
    const n = frames.mitral.normal;
    expect(n[0]).toBeLessThan(0);
    expect(n[1]).toBeGreaterThan(0);
    expect(n[2]).toBeGreaterThan(0);
  });
});

describe("attached anatomy", () => {
  const anatomy = new AttachedAnatomy();
  const run = (la: number, ra: number) =>
    anatomy.update({ frames, laVolume: la, raVolume: ra, aorticPressure: 95, pulmonaryPressure: 15 });

  for (const [la, ra] of [[25, 25], [42, 40], [60, 58], [110, 90]]) {
    it(`sizes the atria to LA ${la} mL and RA ${ra} mL`, () => {
      run(la, ra);
      const g = anatomy.groups;
      const laVol = sacVolume(g.la.positions, g.la.indices, 48, 16, frames.mitral.centre);
      const raVol = sacVolume(g.ra.positions, g.ra.indices, 48, 16, frames.tricuspid.centre);
      console.log(`LA ${la} → ${laVol.toFixed(2)} (scale ${anatomy.atrialScales.la.toFixed(2)}), RA ${ra} → ${raVol.toFixed(2)} (scale ${anatomy.atrialScales.ra.toFixed(2)})`);
      expect(Math.abs(laVol - la)).toBeLessThan(0.1);
      expect(Math.abs(raVol - ra)).toBeLessThan(0.1);
    });
  }

  it("stands the LA exactly on the mitral ring and the aorta on the aortic ring", () => {
    run(42, 40);
    const ringLA = resampleRing(frames.mitral, 48);
    const g = anatomy.groups;
    // The sac's first row is the ring resampled in the sac's own frame; check it lies on the rim polygon.
    for (let c = 0; c < 48; c++) {
      const p = [g.la.positions[c * 3], g.la.positions[c * 3 + 1], g.la.positions[c * 3 + 2]];
      const nearest = Math.min(...ringLA.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])));
      expect(nearest).toBeLessThan(4); // within one ring segment of the rim
    }
    const ringAo = resampleRing(frames.aortic, 32);
    for (let c = 0; c < 32; c++) {
      const p = [g.aorta.positions[c * 3], g.aorta.positions[c * 3 + 1], g.aorta.positions[c * 3 + 2]];
      expect(Math.hypot(p[0] - ringAo[c][0], p[1] - ringAo[c][1], p[2] - ringAo[c][2])).toBeLessThan(1e-3);
    }
  });

  it("produces finite geometry everywhere", () => {
    run(42, 40);
    for (const g of Object.values(anatomy.groups)) {
      expect(g.positions.every(Number.isFinite)).toBe(true);
    }
  });

  it("makes fibrillating atria quiver while still holding the simulated volume", () => {
    const at = (time: number) => {
      anatomy.update({ frames, laVolume: 50, raVolume: 45, aorticPressure: 95, pulmonaryPressure: 15, fibrillating: true, time });
      return Float32Array.from(anatomy.groups.la.positions);
    };
    const a = at(0.1), b = at(0.137);
    let moved = 0;
    for (let i = 0; i < a.length; i++) moved = Math.max(moved, Math.abs(a[i] - b[i]));
    expect(moved).toBeGreaterThan(0.3); // the wall ripples…
    expect(moved).toBeLessThan(3); // …finely
    const vol = sacVolume(anatomy.groups.la.positions, anatomy.groups.la.indices, 48, 16, frames.mitral.centre);
    expect(Math.abs(vol - 50)).toBeLessThan(0.1);
  });
});
