/**
 * An apical LV thrombus: a lumpy mass sitting up in the apex of the LV cavity,
 * riding on the beating wall. Drawn only.
 */
import type * as THREE from "three";
import type { Atlas } from "../geometry/atlas";
import { add, lvFrame, scale, sub, vertex } from "../geometry/anatomy";
import { TISSUE, type ColourMode } from "./colours";
import { MassMesh } from "./massMesh";
import { token } from "./theme";

export class ThrombusMesh {
  private readonly mass = new MassMesh("lv-thrombus");
  /** The LV endocardial vertex at the apex. */
  private readonly apexEndo: number;

  constructor(private readonly atlas: Atlas, meanShape: Float32Array) {
    const apex = vertex(meanShape, atlas.landmarks.APEX);
    let best = -1, bestD = Infinity;
    for (const v of atlas.verticesOf("LV_ENDOCARDIAL")) {
      const d = Math.hypot(...sub(vertex(meanShape, v), apex));
      if (d < bestD) { bestD = d; best = v; }
    }
    this.apexEndo = best;
  }

  get mesh(): THREE.Mesh {
    return this.mass.mesh;
  }

  /** Explain-mode level. */
  setHighlight(level: number): void {
    this.mass.highlight.level.value = level;
  }

  /** Place the thrombus (diameter `sizeMm`, 0 hides it) in the current ventricle positions. */
  update(positions: Float32Array, sizeMm: number): void {
    const r = sizeMm / 2;
    const axis = lvFrame(this.atlas, positions).axis; // base → apex
    // The apical cavity narrows to a point: sit the mass up in it, resting on the apex.
    const centre = add(vertex(positions, this.apexEndo), scale(axis, -1.05 * r));
    this.mass.place(centre, axis, [0.75 * r, 0.75 * r, r]);
  }

  setColourMode(mode: ColourMode): void {
    this.mass.setColour(mode === "anatomical" ? TISSUE.thrombus : token("--ink-body"));
  }

  setClipPlanes(planes: THREE.Plane[]): void {
    this.mass.setClipPlanes(planes);
  }
}
