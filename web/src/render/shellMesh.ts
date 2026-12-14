/**
 * A translucent layer around the ventricles (pericardial fluid and sac, or
 * epicardial fat), drawn from a Shell.
 */
import * as THREE from "three";
import { patchHighlight, type HighlightHandle } from "./highlight";
import type { Shell } from "../geometry/shell";

export class ShellMesh {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  private readonly position: THREE.BufferAttribute;
  readonly highlight: HighlightHandle;

  constructor(private readonly shell: Shell, name: string) {
    const geometry = new THREE.BufferGeometry();
    this.position = new THREE.BufferAttribute(new Float32Array(shell.positions.length), 3);
    this.position.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("position", this.position);
    geometry.setIndex(new THREE.BufferAttribute(shell.indices, 1));
    const material = new THREE.MeshPhysicalMaterial({ roughness: 0.6, metalness: 0, side: THREE.DoubleSide, transparent: true, depthWrite: false });
    this.highlight = patchHighlight(material, false);
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.name = name;
    this.mesh.renderOrder = 2; // after the opaque heart, so the heart shows through
    this.mesh.visible = false;
  }

  /** Show the layer in `colour` at `opacity`, or hide it (`colour` null). */
  setLook(colour: string | null, opacity = 0.35): void {
    this.mesh.visible = colour !== null;
    if (colour) {
      this.mesh.material.color.set(colour);
      this.mesh.material.opacity = opacity;
    }
  }

  /** Copy the shell's current positions to the GPU. */
  sync(): void {
    if (!this.mesh.visible) return;
    (this.position.array as Float32Array).set(this.shell.positions);
    this.position.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
    this.mesh.geometry.computeBoundingSphere();
  }

  setClipPlanes(planes: THREE.Plane[]): void {
    this.mesh.material.clippingPlanes = planes;
  }
}
