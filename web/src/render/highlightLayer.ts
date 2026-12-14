/**
 * Puts Explain-mode levels onto the drawn heart: from a set of lit parts
 * (part → 1 affected, 2 site) to per-vertex levels on the ventricles, atria
 * and vessels, per-part levels on leaflets, pericardium, fat and masses, and
 * the conduction markers. Also finds where a part sits, for the callout label
 * and for turning it toward the camera.
 *
 * Ventricle regions come from the atlas's labelled surfaces and the 17 + 4
 * wall segments; partial regions of the parametric parts (aortic root,
 * isthmus, atrial septum, LA appendage) are the vertices near the
 * corresponding landmark, found when the levels are set.
 */
import type { Atlas } from "../geometry/atlas";
import { VALVES, centroid, add, norm, normalize, scale, sub, type ValveId, type Vec3 } from "../geometry/anatomy";
import type { AnnulusFrame } from "../geometry/annulus";
import { ATTACHED_PART_IDS, type AttachedAnatomy, type AttachedPartId } from "../geometry/attached";
import type { ConductionGeometry } from "../geometry/conduction";
import { expand, partInfo, type PartKey } from "../explain/parts";
import { territory } from "../sim/coronary";
import { SEPTAL_SEGMENTS } from "../sim/segments";
import type { AttachedMesh } from "./attachedMesh";
import type { ConductionMarkers } from "./conductionMarkers";
import type { HeartMesh } from "./heartMesh";
import type { LeafletMesh } from "./leafletMesh";
import type { HeartStructures } from "./structures";
import type { ThrombusMesh } from "./thrombusMesh";

/** Radii (mm) of the partial regions on the parametric parts. */
const NEAR = { aorticRoot: 26, aorticIsthmus: 16, atrialSeptum: 14, laAppendage: 18 };
/** Labels sit this far outside the heart's centre-to-part direction (mm). */
const PUSH_MM = 12;

type Dominance = "right" | "left" | "co";

export interface HighlightTargets {
  heart: HeartMesh;
  attached: AttachedMesh;
  leaflets: () => LeafletMesh;
  thrombus: ThrombusMesh;
  structures: HeartStructures;
  markers: ConductionMarkers;
  anatomy: AttachedAnatomy;
}

export class HighlightLayer {
  private readonly masks = new Map<string, Uint32Array>();
  private readonly atlasLevels: Float32Array;
  private levels = new Map<PartKey, number>();
  private dominance: Dominance = "right";
  /** Vertices of each partial attached region, found when levels are set. */
  private readonly partial = new Map<string, { id: AttachedPartId; vertices: Uint32Array }[]>();

  constructor(atlas: Atlas, meanShape: Float32Array, geo: ConductionGeometry, private readonly t: HighlightTargets) {
    this.atlasLevels = new Float32Array(atlas.nVertices);
    const lvWall = atlas.verticesOf("LV_ENDOCARDIAL", "LV_EPICARDIAL");
    const rvWall = atlas.verticesOf("RV_FREEWALL", "RV_EPICARDIAL", "RV_SEPTUM");
    const lvEndo = atlas.verticesOf("LV_ENDOCARDIAL");
    this.masks.set("lv", lvWall);
    this.masks.set("rv", rvWall);
    for (let n = 1; n <= 21; n++) {
      const wall = n <= 17 ? lvWall : rvWall;
      this.masks.set(`seg${n}`, Uint32Array.from(Array.from(wall).filter((v) => geo.segmentOf[v] === n)));
    }
    this.masks.set("septum", Uint32Array.from([...Array.from(lvEndo).filter((v) => SEPTAL_SEGMENTS.includes(geo.segmentOf[v])), ...atlas.verticesOf("RV_SEPTUM")]));
    const aorticCentre = centroid(meanShape, atlas.verticesOf("AORTA_VALVE"));
    this.masks.set("lvot", Uint32Array.from(Array.from(lvEndo).filter((v) => dist(meanShape, v, aorticCentre) < 22)));
    this.masks.set("rvot", this.masks.get("seg21")!);
    for (const v of VALVES) this.masks.set(v.id, atlas.verticesOf(v.plane, v.rim));
  }

  get active(): boolean {
    return this.levels.size > 0;
  }

  /** Light these parts. `dominance` decides which segments the circumflex and RCA supply. */
  set(levels: ReadonlyMap<PartKey, number>, dominance: Dominance, wpwSite: string, frames: Record<ValveId, AnnulusFrame>): void {
    this.levels = new Map();
    // A part lights what it contains: "lung vessels", not drawn itself, lights the pulmonary artery and veins.
    for (const [part, level] of levels) for (const p of expand(part)) this.levels.set(p, Math.max(this.levels.get(p) ?? 0, level));
    // A named accessory pathway sits where the model's pathway is.
    if (this.levels.has("accessoryPathway")) this.levels.set(`site:${wpwSite}` as PartKey, this.levels.get("accessoryPathway")!);
    this.dominance = dominance;
    this.findPartials(frames);
    this.apply();
  }

  /** Re-apply after any mesh holding levels was rebuilt (e.g. the leaflets). */
  apply(): void {
    const lv = this.atlasLevels.fill(0);
    const attached = new Map<AttachedPartId, Float32Array>();
    const attachedLevel = (id: AttachedPartId) => {
      let a = attached.get(id);
      if (!a) attached.set(id, (a = new Float32Array(this.t.anatomy.groups[id].positions.length / 3)));
      return a;
    };
    const valves = { mitral: 0, aortic: 0, tricuspid: 0, pulmonary: 0 } as Record<ValveId, number>;
    const structures = { pericardium: 0, fat: 0, appendage: 0, myxoma: 0 };
    let thrombus = 0;
    const raise = (arr: Float32Array, vertices: ArrayLike<number>, level: number) => {
      for (let i = 0; i < vertices.length; i++) arr[vertices[i]] = Math.max(arr[vertices[i]], level);
    };

    for (const [part, level] of this.levels) {
      for (const atlasRegion of this.atlasRegions(part)) raise(lv, atlasRegion, level);
      if (part in valves) valves[part as ValveId] = Math.max(valves[part as ValveId], level);
      if ((ATTACHED_PART_IDS as readonly string[]).includes(part)) attachedLevel(part as AttachedPartId).fill(level);
      for (const p of this.partial.get(part) ?? []) raise(attachedLevel(p.id), p.vertices, level);
      if (part === "pericardium") structures.pericardium = level;
      if (part === "epicardialFat") structures.fat = level;
      if (part === "laThrombus") structures.appendage = level;
      if (part === "myxoma") structures.myxoma = level;
      if (part === "lvThrombus") thrombus = level;
    }
    this.t.heart.setHighlight(lv);
    for (const id of ATTACHED_PART_IDS) this.t.attached.setHighlight(id, attached.get(id) ?? 0);
    const leaflets = this.t.leaflets();
    for (const v of VALVES) leaflets.setHighlight(v.id, valves[v.id]);
    this.t.structures.setHighlight(structures);
    this.t.thrombus.setHighlight(thrombus);
    this.t.markers.setLevels(this.levels);
  }

  /**
   * Where a part sits now (atlas frame), pushed a little outward so a label
   * there clears the surface (unless `push` is off); null for parts that are
   * not drawn.
   */
  anchor(part: PartKey, positions: Float32Array, centre: Vec3, push = true): Vec3 | null {
    // In a thin echo slice the label must stay on the part, inside the slab.
    const out = (p: Vec3) => (push ? add(p, scale(normalize(sub(p, centre)), PUSH_MM)) : p);
    const atlas = this.atlasRegions(part);
    if (atlas.length) return out(centroid(positions, concat(atlas)));
    if ((ATTACHED_PART_IDS as readonly string[]).includes(part)) {
      const g = this.t.anatomy.groups[part as AttachedPartId];
      return out(centroid(g.positions, range(g.positions.length / 3)));
    }
    const partial = this.partial.get(part);
    if (partial?.length) return out(centroid(this.t.anatomy.groups[partial[0].id].positions, partial[0].vertices));
    if (partInfo(part).kind === "conduction") return this.t.markers.anchor(part);
    const structure = { pericardium: "pericardium", epicardialFat: "fat", laThrombus: "appendage", myxoma: "myxoma" } as const;
    if (part in structure) return this.t.structures.anchor(structure[part as keyof typeof structure]);
    if (part === "lvThrombus") {
      const m = this.t.thrombus.mesh;
      return m.visible ? [m.position.x, m.position.y, m.position.z] : null;
    }
    return null;
  }

  private atlasRegions(part: PartKey): Uint32Array[] {
    const mask = this.masks.get(part);
    if (mask) return [mask];
    if (part === "lad" || part === "lcx" || part === "rca") {
      return territory(part, "proximal", this.dominance).core.map((n) => this.masks.get(`seg${n}`)!);
    }
    return [];
  }

  private findPartials(frames: Record<ValveId, AnnulusFrame>): void {
    this.partial.clear();
    const land = this.t.anatomy.landmarks;
    const near = (id: AttachedPartId, at: Vec3, r: number) => {
      const p = this.t.anatomy.groups[id].positions;
      const out: number[] = [];
      for (let v = 0; v < p.length / 3; v++) if (Math.hypot(p[3 * v] - at[0], p[3 * v + 1] - at[1], p[3 * v + 2] - at[2]) < r) out.push(v);
      return { id, vertices: Uint32Array.from(out) };
    };
    for (const part of this.levels.keys()) {
      if (part === "aorticRoot") this.partial.set(part, [near("aorta", frames.aortic.innerCentre, NEAR.aorticRoot)]);
      if (part === "aorticIsthmus") this.partial.set(part, [near("aorta", land.isthmus, NEAR.aorticIsthmus)]);
      if (part === "atrialSeptum") this.partial.set(part, [near("la", land.septumLA, NEAR.atrialSeptum), near("ra", land.septumRA, NEAR.atrialSeptum)]);
      if (part === "laAppendage") this.partial.set(part, [near("la", land.appendageTip, NEAR.laAppendage)]);
    }
  }
}

function dist(positions: Float32Array, v: number, p: Vec3): number {
  return norm([positions[3 * v] - p[0], positions[3 * v + 1] - p[1], positions[3 * v + 2] - p[2]]);
}

function concat(arrays: Uint32Array[]): Uint32Array {
  if (arrays.length === 1) return arrays[0];
  return Uint32Array.from(arrays.flatMap((a) => Array.from(a)));
}

function range(n: number): Uint32Array {
  return Uint32Array.from({ length: n }, (_, i) => i);
}
