/**
 * Structures drawn around and inside the heart that are not ventricles,
 * atria, vessels or valves: the pericardium and any effusion, epicardial fat,
 * an LA appendage thrombus, an LA myxoma, and where the shunt jets start.
 *
 * Each is placed every frame from the moving anatomy and the simulation, so
 * an effusion's layer tracks the simulated fluid volume, a myxoma drops into
 * the mitral orifice as the valve opens, and a shunt jet leaves its defect in
 * whichever direction the simulated flow is going.
 */
import * as THREE from "three";
import type { Atlas } from "../geometry/atlas";
import { add, centroid, lvFrame, normalize, scale, sub, type ValveId, type Vec3 } from "../geometry/anatomy";
import type { AnnulusFrame } from "../geometry/annulus";
import type { AttachedLandmarks } from "../geometry/attached";
import { Shell } from "../geometry/shell";
import type { Circulation } from "../sim/circulation";
import type { StructureLooks } from "../variabilities/scenario";
import { TISSUE, type ColourMode } from "./colours";
import type { ShuntJet } from "./jets";
import { MassMesh } from "./massMesh";
import { ShellMesh } from "./shellMesh";
import { token } from "./theme";

/** Segments where each drawn VSD sits (perimembranous: just below the aortic valve). */
const VSD_SEGMENTS: Record<StructureLooks["vsdSite"], number[]> = {
  perimembranous: [2],
  muscular: [8, 9],
  apical: [14],
  inferoseptal: [3],
};
/** Height up the interatrial septum of each ASD type (0 floor → 1 roof). */
const ASD_HEIGHT: Record<StructureLooks["asdSite"], number> = { primum: -4, secundum: 0, "sinus-venosus": 8 };

export class HeartStructures {
  readonly group = new THREE.Group();
  private readonly pericardiumShell: Shell;
  private readonly fatShell: Shell;
  private readonly pericardium: ShellMesh;
  private readonly fat: ShellMesh;
  private readonly appendage = new MassMesh("la-appendage-thrombus");
  private readonly myxoma = new MassMesh("la-myxoma", 0.6, 0.45);
  private readonly segmentVertices: Map<number, Uint32Array> = new Map();
  private readonly towardRv: Vec3;
  private mode: ColourMode = "side";
  private looks: StructureLooks | null = null;
  /** Explain mode: draw the pericardium or fat layer thinly even when the condition leaves none. */
  private forceShow = { pericardium: false, fat: false };

  constructor(atlas: Atlas, meanShape: Float32Array, segmentOf: Int8Array) {
    this.group.name = "structures";
    this.pericardiumShell = new Shell(atlas, meanShape);
    this.fatShell = new Shell(atlas, meanShape);
    this.pericardium = new ShellMesh(this.pericardiumShell, "pericardium");
    this.fat = new ShellMesh(this.fatShell, "epicardial-fat");
    this.group.add(this.fat.mesh, this.pericardium.mesh, this.appendage.mesh, this.myxoma.mesh);
    const endo = atlas.verticesOf("LV_ENDOCARDIAL");
    for (let s = 1; s <= 17; s++) this.segmentVertices.set(s, Uint32Array.from(Array.from(endo).filter((v) => segmentOf[v] === s)));
    this.towardRv = lvFrame(atlas, meanShape).septal;
  }

  /** Place every structure for this frame. */
  update(positions: Float32Array, frames: Record<ValveId, AnnulusFrame>, land: AttachedLandmarks, c: Circulation, looks: StructureLooks): void {
    this.looks = looks;
    const effusion = c.params.pericardium.effusion;
    const thick = looks.pericardialThickness;
    if (effusion > 5 || thick > 0.2 || this.forceShow.pericardium) {
      this.pericardiumShell.update(positions, this.pericardiumShell.thicknessFor(effusion) + Math.max(1, thick));
      this.applyLook();
      this.pericardium.sync();
    } else this.pericardium.setLook(null);

    if (looks.epicardialFat > 0 || this.forceShow.fat) {
      this.fatShell.update(positions, Math.max(1.5, looks.epicardialFat));
      this.applyLook();
      this.fat.sync();
    } else this.fat.setLook(null);

    // LA appendage thrombus: filling the tip of the appendage.
    const r = looks.appendageThrombus / 2;
    this.appendage.place(land.appendageTip, sub(land.appendageTip, frames.mitral.innerCentre), [r, r, 1.2 * r]);

    // Myxoma: on a stalk from the interatrial septum; in diastole it drops toward, and into, the mitral orifice.
    const m = looks.myxoma / 2;
    if (m > 0) {
      const mitral = frames.mitral;
      const open = c.valves.mitral.zeta;
      const inLa = add(mitral.innerCentre, scale(mitral.normal, 1.1 * m + 6));
      const inOrifice = add(mitral.innerCentre, scale(mitral.normal, 0.2 * m));
      const rest = add(scale(land.septumLA, 0.35), scale(inLa, 0.65));
      const centre = add(scale(rest, 1 - open), scale(inOrifice, open));
      this.myxoma.place(centre, sub(mitral.innerCentre, land.septumLA), [0.85 * m, 0.85 * m, m * (1 + 0.25 * open)]);
    } else this.myxoma.place([0, 0, 0], [0, 0, 1], [0, 0, 0]);
  }

  /** Where each active shunt's jet starts and which way positive flow points. */
  shuntJets(c: Circulation, positions: Float32Array, land: AttachedLandmarks): ShuntJet[] {
    const jets: ShuntJet[] = [];
    const s = c.params.shunts;
    const looks = this.looks;
    if (s.vsd > 0) {
      const segs = VSD_SEGMENTS[looks?.vsdSite ?? "perimembranous"];
      const verts = segs.flatMap((g) => Array.from(this.segmentVertices.get(g) ?? []));
      jets.push({ origin: centroid(positions, verts), axis: this.towardRv, q: c.vsd.q, area: c.vsd.area });
    }
    const across = normalize(sub(land.septumRA, land.septumLA));
    const mid = scale(add(land.septumLA, land.septumRA), 0.5);
    if (s.asd > 0) {
      const lift = ASD_HEIGHT[looks?.asdSite ?? "secundum"];
      jets.push({ origin: add(mid, [0, 0, lift]), axis: across, q: c.asd.q, area: c.asd.area });
    }
    if (s.pfo > 0) jets.push({ origin: add(mid, [0, 0, 4]), axis: scale(across, -1), q: c.pfo.q, area: c.pfo.area });
    if (s.pda > 0) jets.push({ origin: land.isthmus, axis: normalize(sub(land.pulmonaryFork, land.isthmus)), q: c.pda.q, area: c.pda.area });
    return jets;
  }

  setColourMode(mode: ColourMode): void {
    this.mode = mode;
    this.applyLook();
    const flat = token("--ink-body");
    this.appendage.setColour(mode === "anatomical" ? TISSUE.thrombus : flat);
    this.myxoma.setColour(mode === "anatomical" ? TISSUE.myxoma : flat);
  }

  /** Explain-mode levels of the drawn structures. */
  setHighlight(levels: { pericardium: number; fat: number; appendage: number; myxoma: number }): void {
    this.pericardium.highlight.level.value = levels.pericardium;
    this.fat.highlight.level.value = levels.fat;
    this.appendage.highlight.level.value = levels.appendage;
    this.myxoma.highlight.level.value = levels.myxoma;
    this.forceShow = { pericardium: levels.pericardium > 0, fat: levels.fat > 0 };
  }

  /** Where a drawn structure sits (for the callout label), or null when it is not drawn. */
  anchor(part: "pericardium" | "fat" | "appendage" | "myxoma"): [number, number, number] | null {
    const mesh = { pericardium: this.pericardium.mesh, fat: this.fat.mesh, appendage: this.appendage.mesh, myxoma: this.myxoma.mesh }[part];
    if (!mesh.visible) return null;
    if (part === "appendage" || part === "myxoma") return [mesh.position.x, mesh.position.y, mesh.position.z];
    mesh.geometry.computeBoundingBox();
    const b = mesh.geometry.boundingBox!;
    // The front of the sac, where it reads as a layer around the heart.
    return [(b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2];
  }

  setClipPlanes(planes: THREE.Plane[]): void {
    this.pericardium.setClipPlanes(planes);
    this.fat.setClipPlanes(planes);
    this.appendage.setClipPlanes(planes);
    this.myxoma.setClipPlanes(planes);
  }

  private applyLook(): void {
    const looks = this.looks;
    if (!looks) return;
    const anatomical = this.mode === "anatomical";
    const muted = token("--ink-muted");
    if (this.pericardium.mesh.visible || looks.pericardialThickness > 0.2 || this.forceShow.pericardium) {
      const fluid = looks.haemopericardium ? TISSUE.haemopericardium : TISSUE.effusion;
      // A thickened pericardium reads as a firm grey sac; fluid shows through translucent.
      const thickened = looks.pericardialThickness > 0.2;
      this.pericardium.setLook(anatomical ? (thickened ? TISSUE.pericardium : fluid) : muted, thickened ? 0.55 : 0.3);
    }
    if (looks.epicardialFat > 0 || this.forceShow.fat) this.fat.setLook(anatomical ? TISSUE.fat : muted, anatomical ? 0.75 : 0.3);
  }
}
