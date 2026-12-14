/**
 * The callout on the heart in Explain mode: the site's name and what happens
 * there, on a short leader ending in a pulsing dot at the site itself.
 */
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { Vec3 } from "../geometry/anatomy";

export class Callout {
  readonly object: CSS2DObject;
  private readonly name: HTMLElement;
  private readonly tag: HTMLElement;
  private readonly scratch = new THREE.Vector3();

  constructor() {
    const el = document.createElement("div");
    el.className = "callout";
    const box = document.createElement("div");
    box.className = "callout-box";
    this.name = document.createElement("span");
    this.tag = document.createElement("span");
    this.tag.className = "callout-tag";
    box.append(this.name, this.tag);
    const leader = document.createElement("div");
    leader.className = "callout-leader";
    const dot = document.createElement("div");
    dot.className = "callout-dot";
    el.append(box, leader, dot);
    this.object = new CSS2DObject(el);
    // Anchor the dot (bottom centre of the element) at the site.
    this.object.center.set(0.5, 1);
    this.object.visible = false;
  }

  show(name: string, tagline: string): void {
    this.name.textContent = name;
    this.tag.textContent = tagline ? ` · ${tagline}` : "";
    this.object.visible = true;
  }

  hide(): void {
    this.object.visible = false;
  }

  /** Place at a point (atlas frame); hidden while a cut plane removes it. */
  place(at: Vec3, clipPlanes: readonly THREE.Plane[]): void {
    this.object.position.set(...at);
    this.object.getWorldPosition(this.scratch);
    this.object.element.classList.toggle("clipped", clipPlanes.some((p) => p.distanceToPoint(this.scratch) < 0));
  }
}
