/**
 * A layer around the ventricles: the epicardial surfaces pushed outward along
 * their normals. Used for pericardial fluid and the pericardial sac, and for
 * epicardial fat. Rebuilt from the moving ventricles every frame, so the layer
 * beats with the heart.
 */
import type { Atlas } from "./atlas";
import { cross, sub, vertex } from "./anatomy";

export class Shell {
  /** Faces over atlas vertex indices (the epicardial surfaces). */
  readonly indices: Uint32Array;
  /** Positions for every atlas vertex; only the epicardial ones are meaningful. */
  readonly positions: Float32Array;
  /** Epicardial area of the mean shape, mm². */
  readonly area: number;
  private readonly vertices: Uint32Array;
  private readonly normals: Float32Array;

  constructor(atlas: Atlas, positions: Float32Array) {
    this.indices = atlas.facesFor("LV_EPICARDIAL", "RV_EPICARDIAL");
    this.vertices = Uint32Array.from(new Set(this.indices));
    this.positions = new Float32Array(positions.length);
    this.normals = new Float32Array(positions.length);
    let area = 0;
    const f = this.indices;
    for (let k = 0; k < f.length; k += 3) {
      const a = vertex(positions, f[k]), b = vertex(positions, f[k + 1]), c = vertex(positions, f[k + 2]);
      area += Math.hypot(...cross(sub(b, a), sub(c, a))) / 2;
    }
    this.area = area;
  }

  /** Mean thickness (mm) of a layer holding `volumeMl` spread evenly over the epicardium. */
  thicknessFor(volumeMl: number): number {
    return (volumeMl * 1000) / this.area;
  }

  /** Place the layer `thickness` mm outside the epicardium of `positions`. */
  update(positions: Float32Array, thickness: number): void {
    const n = this.normals;
    n.fill(0);
    const f = this.indices;
    let cx = 0, cy = 0, cz = 0;
    for (const v of this.vertices) {
      cx += positions[v * 3];
      cy += positions[v * 3 + 1];
      cz += positions[v * 3 + 2];
    }
    const m = this.vertices.length;
    cx /= m; cy /= m; cz /= m;
    for (let k = 0; k < f.length; k += 3) {
      const a = vertex(positions, f[k]), b = vertex(positions, f[k + 1]), c = vertex(positions, f[k + 2]);
      const w = cross(sub(b, a), sub(c, a)); // area-weighted face normal
      for (let j = 0; j < 3; j++) {
        const i = f[k + j] * 3;
        n[i] += w[0]; n[i + 1] += w[1]; n[i + 2] += w[2];
      }
    }
    // Orient outward: face winding is not guaranteed, so compare with the direction from the centre.
    let agree = 0;
    for (const v of this.vertices) {
      const i = v * 3;
      agree += Math.sign(n[i] * (positions[i] - cx) + n[i + 1] * (positions[i + 1] - cy) + n[i + 2] * (positions[i + 2] - cz));
    }
    const sign = agree >= 0 ? 1 : -1;
    for (const v of this.vertices) {
      const i = v * 3;
      const len = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
      const k = (sign * thickness) / len;
      this.positions[i] = positions[i] + n[i] * k;
      this.positions[i + 1] = positions[i + 1] + n[i + 1] * k;
      this.positions[i + 2] = positions[i + 2] + n[i + 2] * k;
    }
  }
}
