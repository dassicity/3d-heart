/**
 * The tour's steps: a quick tour (the essentials) and a full tour (every
 * part of the screen). Steps that demonstrate something act through `TourApp`;
 * the app puts your own settings back when the tour ends.
 */
import type { Target, TourKind, TourStep } from "./tour";

export interface TourApp {
  /** A page element by id. */
  byId(id: string): HTMLElement | null;
  /** A control-panel folder, opened (and its parents): its element, or a top-bar menu's title and drop-down. */
  folder(title: string): Target | null;
  /** A control-panel control's row, by its name. */
  control(name: string): HTMLElement | null;
  /** Switch a condition on (severe where it has a severity) and explain it. */
  showCondition(id: string): void;
  setColourMode(mode: "side" | "pressure" | "activation" | "wallMotion" | "oxygen" | "anatomical"): void;
  setEchoView(view: "off" | "plax" | "a4c" | "psaxPm"): void;
  openEchoReport(open: boolean): void;
  /** Explain a vitals tile's value (as if clicked). */
  explainTile(id: string): void;
  /** Let the simulation reach its new steady state before the step shows. */
  settle(): Promise<void>;
}

export function tourSteps(kind: TourKind, app: TourApp): TourStep[] {
  const q = (sel: string) => () => document.querySelector(sel);
  const welcome: TourStep = {
    title: "A heart you can change",
    text: "It beats on textbook physiology: pressures, flows and volumes are worked out every tenth of a millisecond. Switch conditions on and see what they do. It is a simulation, not a patient's heart.",
  };
  const heart: TourStep = {
    target: () => app.byId("stage"),
    title: "The heart",
    text: "Drag to turn it, scroll or pinch to zoom. Blue is the right side, orange the left; the valves are green. Labels name the chambers and vessels.",
  };
  const condition: TourStep = {
    target: () => app.folder("Conditions"),
    title: "Switch a condition on",
    text: "Every condition sits here, grouped: valves, rhythm, heart muscle, and more. As an example, we have switched on severe aortic regurgitation, a leaking aortic valve.",
    before: async () => {
      app.showCondition("aortic-regurgitation");
      await app.settle();
    },
  };
  const explain: TourStep = {
    target: () => app.byId("explain"),
    title: "What it does, and why",
    text: "The Explain card says where the condition acts, what happens step by step, which parts it affects and why, and what changed in this heart: the same heart simulated with and without it.",
  };
  const glow: TourStep = {
    target: () => app.byId("stage"),
    title: "On the heart",
    text: "The site pulses with a label (here the aortic valve), the parts it acts on stay in full colour, knock-on parts are half-faded, and the rest fades so what is inside shows through. Hover a part's name on the card to light only that part.",
  };
  const value: TourStep = {
    target: () => app.byId("vitals"),
    title: "Click any value",
    text: "Every vital and every echo value explains itself: what it measures, where on the heart, how it compares with normal, and what a low or high value does. We have clicked the LV ejection fraction.",
    before: () => app.explainTile("lvEf"),
  };
  const setValue: TourStep = {
    target: q(".explain-set"),
    title: "Set a value",
    text: "Type a value, say an EF of 35 %, and press Set. The simulator finds the setting that gives it, adds it as a condition marked as set by you, and shows what it does to the rest of the heart.",
  };
  const replay: TourStep = {
    target: () => app.byId("tour-button"),
    title: "Replay any time",
    text: "This button starts the tour again. Your own settings come back when the tour ends.",
  };

  if (kind === "quick") return [welcome, heart, condition, explain, value, replay];

  return [
    welcome,
    heart,
    {
      target: () => app.folder("Simulation"),
      title: "Simulation",
      text: "Pause or play the heart, set the heart rate, and slow it down to watch a single beat. Reset puts back a healthy heart at rest with the default view.",
    },
    {
      target: () => app.control("Preset"),
      title: "Presets",
      text: "Ready-made combinations, such as rheumatic heart disease or a heart attack. Everything stays editable afterwards.",
    },
    condition,
    explain,
    glow,
    {
      target: q(".explain-actions"),
      title: "Show me, and dim the rest",
      text: "Show me turns the site toward you, or, for a part inside the heart, opens the echo view that cuts through it. Untick Dim the rest to see the whole heart in full colour.",
    },
    {
      target: () => app.folder("Display"),
      title: "Colours and flow",
      text: "Colour the heart by side, anatomy, pressure, the electrical wave, wall motion or oxygen. We have switched to pressure: hot chambers are under high pressure. Flow jets show blood moving through the valves; lower the wall opacity to see inside.",
      before: () => app.setColourMode("pressure"),
    },
    {
      target: () => app.folder("Cut plane & echo views"),
      title: "Cuts and echo views",
      text: "Slice the heart, or jump to a standard echo view as a thin slice. This is the parasternal long-axis view (PLAX), the one used for the classic LV measurements.",
      before: async () => {
        app.setColourMode("side");
        app.setEchoView("plax");
        await app.settle();
      },
    },
    {
      target: () => app.byId("echo"),
      title: "The echo report",
      text: "The simulated heart measured the way a scanner measures a patient: M-mode at the mitral leaflet tips, Doppler from the flows. Values outside the normal range are marked ↑ or ↓.",
      before: () => {
        app.setEchoView("off");
        app.openEchoReport(true);
      },
    },
    {
      target: () => app.byId("charts"),
      title: "Live charts",
      text: "The ECG; the pressures in the LV, aorta and LA through each beat; the chamber volumes; and the LV pressure–volume loop, whose width is the stroke volume.",
      before: () => app.openEchoReport(false),
    },
    {
      target: () => app.byId("legend"),
      title: "The legend",
      text: "What the colours and flow-jet shades mean in the current colour mode.",
    },
    value,
    setValue,
    {
      target: q(".provenance"),
      title: "Where it comes from",
      text: "The ventricles are a real average shape from 630 healthy UK Biobank adults; the atria, vessels and valves are drawn shapes; the physiology is a textbook model. Nothing here is a patient's own heart.",
    },
    replay,
  ];
}
