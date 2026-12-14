/**
 * The atlas ventricles as three.js meshes.
 *
 * One mesh per display part, all sharing a single position attribute: moving
 * the heart each frame is one array copy, uploaded once. Each part keeps its
 * own normals, so shading stays crisp where three surfaces meet at a valve rim
 * instead of smearing across it.
 */
import * as THREE from "three";
import type { Atlas } from "../geometry/atlas";
import { VALVES } from "../geometry/anatomy";
import { highlightAttribute, patchHighlight } from "./highlight";
import { ACTIVATION_EDGES, PRESSURE_RAMP, RESTING, TISSUE, oxygenColour, pressureColour, sideColour, wallMotionClass, type ColourMode, type Side } from "./colours";

const linear = (hex: string) => new THREE.Color(hex); // Color.set converts sRGB → linear, as vertex colours expect
const RAMP_LINEAR = PRESSURE_RAMP.map(linear);
const RESTING_LINEAR = linear(RESTING);

export type PartId = "rvEndo" | "rvEpi" | "lvEndo" | "lvEpi" | "valvePlanes" | "valveRims";

interface PartDef {
  label: string;
  surfaces: string[];
  side: Side;
  anatomical: string;
  /** Which chamber's pressure colours this part in pressure mode (none: neutral). */
  chamber: "lv" | "rv" | null;
}

export const PARTS: Record<PartId, PartDef> = {
  rvEpi: { label: "RV outer wall", surfaces: ["RV_EPICARDIAL"], side: "RIGHT", anatomical: TISSUE.ventricleOuter, chamber: "rv" },
  lvEpi: { label: "LV outer wall", surfaces: ["LV_EPICARDIAL"], side: "LEFT", anatomical: TISSUE.ventricleOuter, chamber: "lv" },
  rvEndo: { label: "RV inner wall", surfaces: ["RV_SEPTUM", "RV_FREEWALL"], side: "RIGHT", anatomical: TISSUE.ventricleInner, chamber: "rv" },
  lvEndo: { label: "LV inner wall", surfaces: ["LV_ENDOCARDIAL"], side: "LEFT", anatomical: TISSUE.ventricleInner, chamber: "lv" },
  valvePlanes: { label: "Valve annulus planes", surfaces: VALVES.map((v) => v.plane), side: "VALVE", anatomical: TISSUE.valvePlane, chamber: null },
  valveRims: { label: "Wall cut at valves", surfaces: VALVES.map((v) => v.rim), side: "RIM", anatomical: TISSUE.wallCut, chamber: null },
};

export const PART_IDS = Object.keys(PARTS) as PartId[];

export class HeartMesh {
  readonly group = new THREE.Group();
  private readonly position: THREE.BufferAttribute;
  /** Per-vertex colours, used by the activation and wall-motion maps. */
  private readonly colour: THREE.BufferAttribute;
  /** Per-vertex Explain-mode level (0 none, 1 affected, 2 site). */
  private readonly highlight: THREE.BufferAttribute;
  private readonly meshes = {} as Record<PartId, THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>>;
  private wallOpacity = 1;
  private mode: ColourMode = "side";

  constructor(atlas: Atlas, positions: Float32Array) {
    this.group.name = "ventricles";
    this.position = new THREE.BufferAttribute(new Float32Array(positions.length), 3);
    this.position.setUsage(THREE.DynamicDrawUsage);
    this.colour = new THREE.BufferAttribute(new Float32Array(positions.length).fill(1), 3);
    this.colour.setUsage(THREE.DynamicDrawUsage);
    this.highlight = highlightAttribute(positions.length / 3);

    for (const id of PART_IDS) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", this.position);
      geometry.setAttribute("color", this.colour);
      geometry.setAttribute("highlight", this.highlight);
      geometry.setIndex(new THREE.BufferAttribute(atlas.facesFor(...PARTS[id].surfaces), 1));
      const material = new THREE.MeshPhysicalMaterial({ roughness: 0.55, metalness: 0, side: THREE.DoubleSide });
      patchHighlight(material, true);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = id;
      this.meshes[id] = mesh;
      this.group.add(mesh);
    }
    this.setPositions(positions);
  }

  /** Replace every vertex position (flat xyz, LPS mm) and refresh normals. */
  setPositions(positions: Float32Array): void {
    (this.position.array as Float32Array).set(positions);
    this.position.needsUpdate = true;
    for (const mesh of Object.values(this.meshes)) {
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingSphere();
    }
  }

  setVisible(id: PartId, visible: boolean): void {
    this.meshes[id].visible = visible;
  }

  /**
   * Opacity of the heart walls (inner and outer surfaces, and the wall cuts).
   * Below 1 the blood pool shows through: leaflets and flow jets inside.
   */
  setWallOpacity(opacity: number): void {
    this.wallOpacity = opacity;
    for (const id of PART_IDS) {
      if (id !== "valvePlanes") setOpacity(this.meshes[id].material, opacity);
    }
  }

  setColourMode(mode: ColourMode): void {
    this.mode = mode;
    for (const id of PART_IDS) {
      const def = PARTS[id];
      const m = this.meshes[id].material;
      const vertexColours = (mode === "activation" || mode === "wallMotion") && def.chamber !== null;
      if (m.vertexColors !== vertexColours) m.needsUpdate = true;
      m.vertexColors = vertexColours;
      if (vertexColours) m.color.set("#ffffff");
      else if (mode === "anatomical") m.color.set(def.anatomical);
      // Pressure mode recolours chambers per frame; valve planes and wall cuts keep their side colour.
      else if (mode === "side" || def.chamber === null || mode === "activation" || mode === "wallMotion") m.color.set(sideColour(def.side));
      // A thin clearcoat reads as wet tissue; it only muddies flat encodings.
      m.clearcoat = mode === "anatomical" ? 0.35 : 0;
      m.clearcoatRoughness = 0.4;
    }
    this.setWallOpacity(this.wallOpacity);
  }

  /** In oxygen mode, colour each ventricle by the saturation of the blood it holds (%). */
  setOxygen(sat: { lv: number; rv: number }): void {
    if (this.mode !== "oxygen") return;
    for (const id of PART_IDS) {
      const chamber = PARTS[id].chamber;
      if (chamber) this.meshes[id].material.color.set(oxygenColour(sat[chamber]));
    }
  }

  /** In pressure mode, colour each ventricle by its current pressure (mmHg). */
  setPressures(p: { lv: number; rv: number }): void {
    if (this.mode !== "pressure") return;
    for (const id of PART_IDS) {
      const chamber = PARTS[id].chamber;
      if (chamber) this.meshes[id].material.color.set(pressureColour(p[chamber]));
    }
  }

  /**
   * Activation map for the current beat. `times` holds each vertex's activation
   * time after QRS onset; tissue counts as activated from then until `active`
   * seconds later (depolarised through systole). `sinceQrs` is time since the
   * latest QRS. In VF (`vf` = per-vertex phase), chaotic wavelets instead.
   */
  setActivation(times: Float32Array, sinceQrs: number, active: number, vf: { t: number; phase: Float32Array } | null): void {
    if (this.mode !== "activation") return;
    const c = this.colour.array as Float32Array;
    const bins = ACTIVATION_EDGES;
    for (let v = 0; v < times.length; v++) {
      let col = RESTING_LINEAR;
      if (vf) {
        if (Math.sin(2 * Math.PI * 5.3 * vf.t - vf.phase[v]) > 0.3) col = RAMP_LINEAR[2];
      } else {
        const tau = times[v];
        if (sinceQrs >= tau && sinceQrs < tau + active) {
          let i = 0;
          while (i < bins.length && tau >= bins[i]) i++;
          col = RAMP_LINEAR[i];
        }
      }
      c[v * 3] = col.r;
      c[v * 3 + 1] = col.g;
      c[v * 3 + 2] = col.b;
    }
    this.colour.needsUpdate = true;
  }

  /** Wall-motion map: colour every vertex by its segment's contractility class. */
  setWallMotion(segmentOf: Int8Array, contractility: readonly number[]): void {
    if (this.mode !== "wallMotion") return;
    const c = this.colour.array as Float32Array;
    const byClass = new Map<string, THREE.Color>();
    for (let v = 0; v < segmentOf.length; v++) {
      const seg = segmentOf[v];
      const hex = seg ? wallMotionClass(contractility[seg - 1]).colour : RESTING;
      let col = byClass.get(hex);
      if (!col) byClass.set(hex, (col = linear(hex)));
      c[v * 3] = col.r;
      c[v * 3 + 1] = col.g;
      c[v * 3 + 2] = col.b;
    }
    this.colour.needsUpdate = true;
  }

  /** Explain-mode level of every vertex (0 none, 1 affected, 2 site). */
  setHighlight(levels: Float32Array): void {
    (this.highlight.array as Float32Array).set(levels);
    this.highlight.needsUpdate = true;
  }

  setClipPlanes(planes: THREE.Plane[]): void {
    for (const mesh of Object.values(this.meshes)) mesh.material.clippingPlanes = planes;
  }
}

export function setOpacity(m: THREE.Material, opacity: number): void {
  const transparent = opacity < 0.999;
  if (m.transparent !== transparent) m.needsUpdate = true;
  m.transparent = transparent;
  m.depthWrite = !transparent;
  m.opacity = opacity;
}
