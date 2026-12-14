/**
 * The heart's electrical wiring, drawn only while a rhythm condition is
 * explained: the sinus node, the AV node, the His bundle and bundle branches,
 * an accessory pathway, a pacing lead, and the starting point of an ectopic
 * beat. Small nodes and thin cords in ink, drawn through the walls (they lie
 * inside the heart), following the beating anatomy.
 *
 * Positions are schematic, placed from the anatomy: the sinus node where the
 * superior vena cava meets the RA, the AV node low on the atrial septum by
 * the tricuspid ring, the His bundle at the top of the ventricular septum, and
 * the branches down each side of it to the model's own activation sites.
 */
import * as THREE from "three";
import type { Atlas } from "../geometry/atlas";
import { add, centroid, scale, vertex, type ValveId, type Vec3 } from "../geometry/anatomy";
import type { AnnulusFrame } from "../geometry/annulus";
import type { AttachedAnatomy } from "../geometry/attached";
import type { ConductionGeometry } from "../geometry/conduction";
import type { PartKey } from "../explain/parts";
import type { SourceSite } from "../sim/segments";
import { HIGHLIGHT_UNIFORMS } from "./highlight";

type MarkerId = "sinusNode" | "avNode" | "hisBundle" | "leftBundle" | "rightBundle" | "accessoryPathway" | "pacingLead";

const NODE_MM = 3.2;
const CORD_MM = 1.1;

export class ConductionMarkers {
  readonly group = new THREE.Group();
  private readonly material = new THREE.MeshBasicMaterial({ color: "#0b1026", depthTest: false, transparent: true, opacity: 0.9 });
  private readonly nodes = new Map<string, THREE.Mesh>();
  private readonly cords = new Map<string, THREE.Mesh>();
  private readonly basalSeptum: Uint32Array;
  /** Which parts are lit, at which level (2 pulses). */
  private levels = new Map<string, number>();

  constructor(atlas: Atlas, private readonly geo: ConductionGeometry) {
    this.group.name = "conduction-markers";
    this.group.renderOrder = 10;
    const endo = atlas.verticesOf("LV_ENDOCARDIAL");
    this.basalSeptum = Uint32Array.from(Array.from(endo).filter((v) => geo.segmentOf[v] === 2 || geo.segmentOf[v] === 3));
  }

  /** Light these parts; any conduction part or `site:` key not listed is hidden. */
  setLevels(levels: ReadonlyMap<PartKey, number>): void {
    this.levels = new Map([...levels].filter(([k]) => isMarkerPart(k)));
    this.group.visible = this.levels.size > 0;
  }

  get active(): boolean {
    return this.levels.size > 0;
  }

  /** Place every marker for this frame. */
  update(positions: Float32Array, frames: Record<ValveId, AnnulusFrame>, anatomy: AttachedAnatomy, crt: boolean): void {
    if (!this.active) return;
    const v = (site: SourceSite) => vertex(positions, this.geo.sourceVertex[site]);
    const sinus = this.sinusNode(anatomy);
    const av = add(scale(anatomy.landmarks.septumRA, 0.55), scale(frames.tricuspid.innerCentre, 0.45));
    const his = centroid(positions, this.basalSeptum);
    const pulse = 1 + 0.35 * HIGHLIGHT_UNIFORMS.uHlPulse.value;
    const scaleFor = (id: string) => ((this.levels.get(id) ?? 0) >= 2 ? pulse : 1);

    const show = (id: MarkerId) => this.levels.has(id);
    this.node("sinusNode", show("sinusNode"), sinus, scaleFor("sinusNode"));
    this.node("avNode", show("avNode") || show("hisBundle"), av, scaleFor("avNode"));
    const wiring = show("hisBundle") || show("leftBundle") || show("rightBundle");
    this.cord("his", wiring, [av, his], scaleFor("hisBundle"));
    this.cord("left", show("leftBundle"), [his, v("lv-septum-mid"), v("lv-anterior-papillary")], scaleFor("leftBundle"));
    this.cord("left-posterior", show("leftBundle"), [v("lv-septum-mid"), v("lv-posterior-papillary")], scaleFor("leftBundle"));
    this.cord("right", show("rightBundle"), [his, v("rv-septal-apical")], scaleFor("rightBundle"));
    // A pacing lead runs down the superior vena cava, through the RA and tricuspid valve, to the RV apex (and, for CRT, around to the LV lateral wall).
    const leadOn = show("pacingLead");
    const svcTop = add(sinus, [0, 0, 30]);
    this.cord("lead", leadOn, [svcTop, sinus, frames.tricuspid.innerCentre, v("rv-apex")], scaleFor("pacingLead"));
    this.node("lead-tip", leadOn, v("rv-apex"), scaleFor("pacingLead"));
    this.cord("lead-lv", leadOn && crt, [svcTop, sinus, add(frames.mitral.innerCentre, [0, 12, -6]), v("lv-lateral")], scaleFor("pacingLead"));
    this.node("lead-lv-tip", leadOn && crt, v("lv-lateral"), scaleFor("pacingLead"));
    // Any named site (an ectopic focus, an accessory pathway) as a node.
    const sites = new Set<string>();
    for (const [k] of this.levels) if (k.startsWith("site:")) sites.add(k);
    for (const [id, mesh] of this.nodes) if (id.startsWith("site:") && !sites.has(id)) mesh.visible = false;
    for (const id of sites) this.node(id, true, v(id.slice(5) as SourceSite), scaleFor(id), 1.25);
  }

  /** Where a conduction part sits (for the callout label), or null. */
  anchor(part: PartKey): Vec3 | null {
    const id = part === "hisBundle" ? "his" : part === "leftBundle" ? "left" : part === "rightBundle" ? "right" : part === "pacingLead" ? "lead-tip" : part;
    const mesh = this.nodes.get(id) ?? this.cords.get(id);
    if (!mesh || !mesh.visible) return null;
    if (this.nodes.has(id)) return [mesh.position.x, mesh.position.y, mesh.position.z];
    const box = new THREE.Box3().setFromObject(mesh);
    const c = box.getCenter(new THREE.Vector3());
    return [c.x, c.y, c.z];
  }

  setClipPlanes(planes: THREE.Plane[]): void {
    this.material.clippingPlanes = planes;
  }

  private sinusNode(anatomy: AttachedAnatomy): Vec3 {
    // The first ring of the superior vena cava, where it joins the RA.
    const svc = anatomy.groups.cavae.grids[0];
    const ring = Array.from({ length: svc.cols }, (_, k) => svc.cols + k);
    return centroid(anatomy.groups.cavae.positions, ring);
  }

  private node(id: string, visible: boolean, at: Vec3, size: number, radius = 1): void {
    let mesh = this.nodes.get(id);
    if (!mesh) {
      mesh = new THREE.Mesh(new THREE.SphereGeometry(NODE_MM, 16, 12), this.material);
      mesh.renderOrder = 10;
      this.nodes.set(id, mesh);
      this.group.add(mesh);
    }
    mesh.visible = visible;
    if (!visible) return;
    mesh.position.set(...at);
    mesh.scale.setScalar(size * radius);
  }

  private cord(id: string, visible: boolean, points: Vec3[], size: number): void {
    let mesh = this.cords.get(id);
    if (!visible) {
      if (mesh) mesh.visible = false;
      return;
    }
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "centripetal");
    const geometry = new THREE.TubeGeometry(curve, 24, CORD_MM * size, 6, false);
    if (!mesh) {
      mesh = new THREE.Mesh(geometry, this.material);
      mesh.renderOrder = 10;
      this.cords.set(id, mesh);
      this.group.add(mesh);
    } else {
      mesh.geometry.dispose();
      mesh.geometry = geometry;
    }
    mesh.visible = true;
  }
}

const MARKERS = new Set(["sinusNode", "avNode", "hisBundle", "leftBundle", "rightBundle", "accessoryPathway", "pacingLead"]);
export const isMarkerPart = (k: string) => MARKERS.has(k) || k.startsWith("site:");
