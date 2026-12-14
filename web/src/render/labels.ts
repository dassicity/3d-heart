/**
 * Direct labels in the scene: the four valves, four chambers and two great
 * arteries.
 *
 * Labels carry identity that colour alone cannot — the side encoding has one
 * hue per side, and all valve planes share one hue (whose sub-3:1 contrast on
 * the light background needs this relief anyway). Text uses ink tokens; a
 * small swatch beside it carries the side colour.
 */
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { Atlas } from "../geometry/atlas";
import { VALVES, add, centroid, normalize, scale, vertex, type Vec3 } from "../geometry/anatomy";
import type { AttachedAnatomy } from "../geometry/attached";
import type { Side } from "./colours";

type LabelSide = Exclude<Side, "RIM">;

export type LabelMode = "off" | "anatomy" | "all";

interface Anchor {
  object: CSS2DObject;
  swatch: HTMLElement;
  side: LabelSide;
  /** Valve labels point at the annulus planes, which atria and vessels usually hide. */
  valve: boolean;
  /** Where the label sits, recomputed each frame so it follows the beating shape. */
  locate: (positions: Float32Array) => Vec3;
}

// Labels sit just outside the surface, pushed away from the ventricular
// centre (the ED centroid, the origin), so they do not bury themselves in walls.
const PUSH_MM = 14;
const pushOut = (p: Vec3): Vec3 => add(p, scale(normalize(p), PUSH_MM));
/** Cosine between label direction and camera direction below which a label counts as behind. */
const BEHIND_BELOW = -0.15;

export class HeartLabels {
  readonly group = new THREE.Group();
  private readonly anchors: Anchor[] = [];
  private readonly scratch = new THREE.Vector3();
  private readonly toCamera = new THREE.Vector3();

  constructor(atlas: Atlas, attached: AttachedAnatomy) {
    for (const valve of VALVES) {
      const idx = atlas.verticesOf(valve.plane);
      this.add(valve.label, "VALVE", (p) => pushOut(centroid(p, idx)), true);
    }
    const rvOuter = atlas.verticesOf("RV_EPICARDIAL");
    const lvLateral = atlas.landmarks.LV_EPI_LATERAL;
    this.add("RV", "RIGHT", (p) => pushOut(centroid(p, rvOuter)));
    this.add("LV", "LEFT", (p) => pushOut(vertex(p, lvLateral)));
    this.add("LA", "LEFT", () => pushOut(attached.anchors.la));
    this.add("RA", "RIGHT", () => pushOut(attached.anchors.ra));
    this.add("Aorta", "LEFT", () => attached.anchors.aorta);
    this.add("PA", "RIGHT", () => attached.anchors.pulmonaryArtery);
  }

  update(positions: Float32Array): void {
    for (const a of this.anchors) a.object.position.set(...a.locate(positions));
  }

  setColours(colour: (side: LabelSide) => string): void {
    for (const a of this.anchors) a.swatch.style.background = colour(a.side);
  }

  setMode(mode: LabelMode): void {
    for (const a of this.anchors) a.object.visible = mode === "all" || (mode === "anatomy" && !a.valve);
  }

  /**
   * CSS labels draw on top of everything, so depth is handled by hand: labels
   * on the far side of the heart are dimmed (otherwise a posterior valve's
   * label sits over the front wall as if visible), and labels in a region
   * removed by a cut plane are hidden.
   */
  updateFacing(camera: THREE.Camera, clipPlanes: readonly THREE.Plane[], centre: THREE.Vector3): void {
    this.toCamera.copy(camera.position).sub(centre).normalize();
    for (const a of this.anchors) {
      a.object.getWorldPosition(this.scratch);
      const clipped = clipPlanes.some((p) => p.distanceToPoint(this.scratch) < 0);
      const behind = this.scratch.sub(centre).normalize().dot(this.toCamera) < BEHIND_BELOW;
      a.object.element.classList.toggle("clipped", clipped);
      a.object.element.classList.toggle("behind", behind);
    }
  }

  private add(text: string, side: LabelSide, locate: Anchor["locate"], valve = false): void {
    const el = document.createElement("div");
    el.className = "scene-label";
    const swatch = document.createElement("span");
    swatch.className = "swatch";
    el.append(swatch, document.createTextNode(text));
    const object = new CSS2DObject(el);
    this.group.add(object);
    this.anchors.push({ object, swatch, side, locate, valve });
  }
}

