/**
 * Control panel (lil-gui, restyled to LightScope). Simulation transport and
 * viewing controls; from M2 the variabilities get a panel generated from their
 * registry.
 */
import GUI, { type Controller } from "lil-gui";
import { ATTACHED_PART_IDS, type AttachedPartId } from "../geometry/attached";
import { ATTACHED } from "../render/attachedMesh";
import { ECHO_VIEWS } from "../geometry/echoViews";
import type { ClipMode } from "../render/clip";
import type { LabelMode } from "../render/labels";
import type { ColourMode } from "../render/colours";
import { PARTS, PART_IDS, type PartId } from "../render/heartMesh";
import type { ViewName } from "../render/viewer";

export interface ViewState {
  playing: boolean;
  heartRate: number;
  speed: number;
  colourMode: ColourMode;
  labels: LabelMode;
  jets: boolean;
  leaflets: boolean;
  outerOpacity: number;
  parts: Record<PartId, boolean>;
  attached: Record<AttachedPartId, boolean>;
  clip: ClipMode;
  clipPosition: number;
  clipFlip: boolean;
  /** Keep only a thin slab about the plane (a tomographic slice) instead of half the heart. */
  clipSlice: boolean;
  autoRotate: boolean;
}

export const DEFAULT_STATE: ViewState = {
  playing: true,
  heartRate: 70,
  speed: 1,
  colourMode: "side",
  labels: "anatomy",
  jets: true,
  leaflets: true,
  outerOpacity: 1,
  // Leaflets replace the flat annulus discs, which would hide them.
  parts: Object.fromEntries(PART_IDS.map((id) => [id, id !== "valvePlanes"])) as Record<PartId, boolean>,
  attached: Object.fromEntries(ATTACHED_PART_IDS.map((id) => [id, true])) as Record<AttachedPartId, boolean>,
  clip: "off",
  clipPosition: 0.35,
  clipFlip: false,
  clipSlice: false,
  autoRotate: false,
};

export interface PanelHandlers {
  /** Any state change; the app re-applies what changed. */
  changed(key: keyof ViewState): void;
  view(name: ViewName): void;
  /** Back to a healthy adult at rest with the default view. */
  reset(): void;
}

/** `afterSimulation` adds folders (the generated Conditions panel) right below Simulation. */
export function buildPanel(container: HTMLElement, state: ViewState, on: PanelHandlers, afterSimulation?: (gui: GUI) => void): GUI {
  const gui = new GUI({ container, title: "Controls", width: 272 });

  const sim = gui.addFolder("Simulation");
  // The screen's one primary (pink) action.
  const play: Controller = sim
    .add({ toggle: () => {
      state.playing = !state.playing;
      play.name(state.playing ? "Pause" : "Play");
      on.changed("playing");
    } }, "toggle")
    .name("Pause");
  play.domElement.classList.add("primary");
  sim.add(state, "heartRate", 40, 180, 1).name("Heart rate (bpm)").onFinishChange(() => on.changed("heartRate"));
  sim
    .add(state, "speed", { "1× (real time)": 1, "0.5×": 0.5, "0.25×": 0.25, "0.1× (slow motion)": 0.1 })
    .name("Speed")
    .onChange(() => on.changed("speed"));
  const reset = sim.add({ reset: () => on.reset() }, "reset").name("Reset");
  reset.domElement.classList.add("reset");
  reset.domElement.title = "Back to a healthy adult at rest: every condition off, values you set cleared, the default view";

  afterSimulation?.(gui);

  const display = gui.addFolder("Display");
  display
    .add(state, "colourMode", { "Side of heart": "side", Anatomical: "anatomical", "Chamber pressure": "pressure", "Activation (electrical)": "activation", "Wall motion": "wallMotion", "Oxygen saturation": "oxygen" })
    .name("Colour")
    .onChange(() => on.changed("colourMode"));
  display.add(state, "outerOpacity", 0.05, 1, 0.01).name("Wall opacity").onChange(() => on.changed("outerOpacity"));
  display
    .add(state, "labels", { Off: "off", "Chambers and vessels": "anatomy", "Chambers, vessels, valves": "all" })
    .name("Labels")
    .onChange(() => on.changed("labels"));
  display.add(state, "jets").name("Flow jets").onChange(() => on.changed("jets"));

  const surfaces = gui.addFolder("Surfaces");
  for (const id of PART_IDS) surfaces.add(state.parts, id).name(PARTS[id].label).onChange(() => on.changed("parts"));
  surfaces.add(state, "leaflets").name("Valve leaflets (parametric)").onChange(() => on.changed("leaflets"));
  for (const id of ATTACHED_PART_IDS) {
    surfaces.add(state.attached, id).name(`${ATTACHED[id].label} (parametric)`).onChange(() => on.changed("attached"));
  }
  surfaces.close();

  const clip = gui.addFolder("Cut plane & echo views");
  const planes: Record<string, ClipMode> = { Off: "off", "Short axis (free)": "shortAxis", "Four-chamber (free)": "fourChamber" };
  for (const [id, label] of Object.entries(ECHO_VIEWS)) planes[`Echo · ${label}`] = id as ClipMode;
  clip
    .add(state, "clip", planes)
    .name("Plane")
    .onChange(() => on.changed("clip"));
  clip.add(state, "clipPosition", 0.05, 0.95, 0.01).name("Position").onChange(() => on.changed("clipPosition"));
  clip.add(state, "clipSlice").name("Thin slice").onChange(() => on.changed("clipSlice"));
  clip.add(state, "clipFlip").name("Keep other side").onChange(() => on.changed("clipFlip"));
  clip.close();

  const camera = gui.addFolder("View");
  const views: [ViewName, string][] = [
    ["anterior", "Front"],
    ["leftLateral", "Left side"],
    ["posterior", "Back"],
    ["fromBase", "From base (atria)"],
    ["fromApex", "From apex"],
  ];
  for (const [name, label] of views) camera.add({ go: () => on.view(name) }, "go").name(label);
  camera.add(state, "autoRotate").name("Auto-rotate").onChange(() => on.changed("autoRotate"));
  camera.close();

  return gui;
}
