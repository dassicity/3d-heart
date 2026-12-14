/**
 * A drawn mass: a lumpy ellipsoid placed by centre, long axis and radii. Used
 * for thrombi (LV apex, LA appendage) and the LA myxoma.
 */
import * as THREE from "three";
import { patchHighlight, type HighlightHandle } from "./highlight";
import type { Vec3 } from "../geometry/anatomy";

export class MassMesh {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  private readonly up = new THREE.Vector3(0, 0, 1);
  readonly highlight: HighlightHandle;

  constructor(name: string, lumpiness = 1, roughness = 0.8) {
    // A unit sphere made lumpy with fixed low-frequency bumps.
    const geometry = new THREE.IcosahedronGeometry(1, 3);
    const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const r = 1 + lumpiness * (0.12 * Math.sin(3.1 * x + 1.7) * Math.sin(2.7 * y - 0.6) + 0.08 * Math.sin(4.3 * z + 0.9));
      pos.setXYZ(i, x * r, y * r, z * r);
    }
    geometry.computeVertexNormals();
    // Double-sided: a cut plane through the mass shows its inside rather than nothing.
    const material = new THREE.MeshPhysicalMaterial({ roughness, metalness: 0, side: THREE.DoubleSide });
    this.highlight = patchHighlight(material, false);
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.name = name;
    this.mesh.visible = false;
  }

  /** Place the mass (atlas frame); `radii` along [across, across, axis], mm. Radii of 0 hide it. */
  place(centre: Vec3, axis: Vec3, radii: Vec3): void {
    this.mesh.visible = radii[2] > 0;
    if (!this.mesh.visible) return;
    this.mesh.position.set(...centre);
    this.mesh.quaternion.setFromUnitVectors(this.up, new THREE.Vector3(...axis).normalize());
    this.mesh.scale.set(...radii);
  }

  setColour(colour: string): void {
    this.mesh.material.color.set(colour);
  }

  setClipPlanes(planes: THREE.Plane[]): void {
    this.mesh.material.clippingPlanes = planes;
  }
}
