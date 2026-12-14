/**
 * Valve leaflets as meshes. Thickened leaflets (rheumatic or calcific) are
 * drawn paler and more matte in anatomical colour; in the side and pressure
 * encodings every leaflet wears the valve hue.
 */
import * as THREE from "three";
import { patchHighlight, type HighlightHandle } from "./highlight";
import { VALVES, type ValveId } from "../geometry/anatomy";
import type { ValveLeaflets } from "../geometry/leaflets";
import type { ValveLook } from "../variabilities/scenario";
import { TISSUE, sideColour, type ColourMode } from "./colours";

const CALCIFIED = new THREE.Color("#fbf8f1");

export class LeafletMesh {
  readonly group = new THREE.Group();
  private readonly meshes = {} as Record<ValveId, THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>>;
  private readonly highlight = {} as Record<ValveId, HighlightHandle>;

  constructor(private readonly leaflets: ValveLeaflets, private readonly looks: Record<ValveId, ValveLook>) {
    this.group.name = "leaflets";
    for (const { id } of VALVES) {
      const src = leaflets.groups[id];
      const geometry = new THREE.BufferGeometry();
      const position = new THREE.BufferAttribute(new Float32Array(src.positions.length), 3);
      position.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute("position", position);
      geometry.setIndex(new THREE.BufferAttribute(src.indices, 1));
      const material = new THREE.MeshPhysicalMaterial({
        roughness: 0.45 + 0.45 * looks[id].thickening,
        metalness: 0,
        side: THREE.DoubleSide,
      });
      this.highlight[id] = patchHighlight(material, false);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = `leaflets-${id}`;
      this.meshes[id] = mesh;
      this.group.add(mesh);
    }
    this.sync();
  }

  sync(): void {
    for (const { id } of VALVES) {
      const g = this.meshes[id].geometry;
      const attr = g.getAttribute("position") as THREE.BufferAttribute;
      (attr.array as Float32Array).set(this.leaflets.groups[id].positions);
      attr.needsUpdate = true;
      g.computeVertexNormals();
      g.computeBoundingSphere();
    }
  }

  setColourMode(mode: ColourMode): void {
    for (const { id } of VALVES) {
      const m = this.meshes[id].material;
      if (mode === "anatomical") m.color.set(TISSUE.valvePlane).lerp(CALCIFIED, this.looks[id].thickening);
      else m.color.set(sideColour("VALVE"));
    }
  }

  setClipPlanes(planes: THREE.Plane[]): void {
    for (const mesh of Object.values(this.meshes)) mesh.material.clippingPlanes = planes;
  }

  /** Explain-mode level of one valve's leaflets. */
  setHighlight(id: ValveId, level: number): void {
    this.highlight[id].level.value = level;
  }

  setVisible(visible: boolean): void {
    this.group.visible = visible;
  }

  dispose(): void {
    for (const mesh of Object.values(this.meshes)) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
