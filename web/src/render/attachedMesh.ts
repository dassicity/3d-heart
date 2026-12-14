/**
 * The parametric attached anatomy (atria, great vessels, veins) as meshes.
 *
 * A matte finish sets these apart from the glossier atlas ventricles, and the
 * legend says which is which: these shapes are parametric, not atlas-derived.
 */
import * as THREE from "three";
import { ATTACHED_PART_IDS, type AttachedAnatomy, type AttachedPartId } from "../geometry/attached";
import { PRESSURE_RAMP, RESTING, TISSUE, oxygenColour, pressureColour, sideColour, type ColourMode, type Side } from "./colours";
import { setOpacity } from "./heartMesh";
import { highlightAttribute, patchHighlight } from "./highlight";

export type PressureSite = "la" | "ra" | "ao" | "pa";

interface AttachedDef {
  label: string;
  side: Side;
  anatomical: string;
  pressure: PressureSite;
}

export const ATTACHED: Record<AttachedPartId, AttachedDef> = {
  la: { label: "Left atrium", side: "LEFT", anatomical: TISSUE.atrium, pressure: "la" },
  ra: { label: "Right atrium", side: "RIGHT", anatomical: TISSUE.atrium, pressure: "ra" },
  pulmonaryVeins: { label: "Pulmonary veins", side: "LEFT", anatomical: TISSUE.vein, pressure: "la" },
  cavae: { label: "Venae cavae", side: "RIGHT", anatomical: TISSUE.vein, pressure: "ra" },
  aorta: { label: "Aorta", side: "LEFT", anatomical: TISSUE.artery, pressure: "ao" },
  pulmonaryArtery: { label: "Pulmonary artery", side: "RIGHT", anatomical: TISSUE.artery, pressure: "pa" },
};

export class AttachedMesh {
  readonly group = new THREE.Group();
  private readonly meshes = {} as Record<AttachedPartId, THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>>;
  private mode: ColourMode = "side";

  constructor(private readonly anatomy: AttachedAnatomy) {
    this.group.name = "attached";
    for (const id of ATTACHED_PART_IDS) {
      const src = anatomy.groups[id];
      const geometry = new THREE.BufferGeometry();
      const position = new THREE.BufferAttribute(new Float32Array(src.positions.length), 3);
      position.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute("position", position);
      geometry.setAttribute("highlight", highlightAttribute(src.positions.length / 3));
      geometry.setIndex(new THREE.BufferAttribute(src.indices, 1));
      const material = new THREE.MeshPhysicalMaterial({ roughness: 0.78, metalness: 0, side: THREE.DoubleSide });
      patchHighlight(material, true);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = id;
      this.meshes[id] = mesh;
      this.group.add(mesh);
    }
    this.sync();
  }

  /** Copy the anatomy's current positions into the GPU buffers. */
  sync(): void {
    for (const id of ATTACHED_PART_IDS) {
      const g = this.meshes[id].geometry;
      const attr = g.getAttribute("position") as THREE.BufferAttribute;
      (attr.array as Float32Array).set(this.anatomy.groups[id].positions);
      attr.needsUpdate = true;
      g.computeVertexNormals();
      g.computeBoundingSphere();
    }
  }

  setColourMode(mode: ColourMode): void {
    this.mode = mode;
    for (const id of ATTACHED_PART_IDS) {
      const m = this.meshes[id].material;
      if (mode === "anatomical") m.color.set(ATTACHED[id].anatomical);
      else if (mode === "side") m.color.set(sideColour(ATTACHED[id].side));
      else if (mode === "activation" || mode === "wallMotion") m.color.set(RESTING);
    }
  }

  /** In oxygen mode, colour each part by the saturation of its blood (%). */
  setOxygen(sat: Record<AttachedPartId, number>): void {
    if (this.mode !== "oxygen") return;
    for (const id of ATTACHED_PART_IDS) this.meshes[id].material.color.set(oxygenColour(sat[id]));
  }

  setPressures(p: Record<PressureSite, number>): void {
    if (this.mode !== "pressure") return;
    for (const id of ATTACHED_PART_IDS) this.meshes[id].material.color.set(pressureColour(p[ATTACHED[id].pressure]));
  }

  /**
   * Activation map: an atrium lights up while it contracts; fibrillating atria
   * flicker. Vessels are not myocardium and stay at rest.
   */
  setAtrialActivation(eA: number, fibrillating: boolean): void {
    if (this.mode !== "activation") return;
    const on = fibrillating ? eA > 0.035 : eA > 0.2;
    const colour = on ? PRESSURE_RAMP[fibrillating ? 2 : 1] : RESTING;
    this.meshes.la.material.color.set(colour);
    this.meshes.ra.material.color.set(colour);
  }

  setVisible(id: AttachedPartId, visible: boolean): void {
    this.meshes[id].visible = visible;
  }

  setWallOpacity(opacity: number): void {
    for (const id of ATTACHED_PART_IDS) setOpacity(this.meshes[id].material, opacity);
  }

  /** Explain-mode level of each vertex of a part (or one level for all of it). */
  setHighlight(id: AttachedPartId, levels: Float32Array | number): void {
    const attr = this.meshes[id].geometry.getAttribute("highlight") as THREE.BufferAttribute;
    const a = attr.array as Float32Array;
    if (typeof levels === "number") a.fill(levels);
    else a.set(levels);
    attr.needsUpdate = true;
  }

  setClipPlanes(planes: THREE.Plane[]): void {
    for (const mesh of Object.values(this.meshes)) mesh.material.clippingPlanes = planes;
  }
}
