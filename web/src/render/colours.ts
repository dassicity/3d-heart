/**
 * Colour encodings for the 3-D heart. One module, so the meshes, labels and
 * legend always agree.
 *
 * - side:       left heart / right heart / valve planes / wall cuts. Three
 *               categorical hues (validated all-pairs; a 3-D view lets any two
 *               touch) plus a neutral. Chamber identity is carried by labels.
 * - anatomical: tissue tones. A rendering choice, not a data encoding.
 * - pressure:   a stepped one-hue ramp. Five bins, validated as an ordinal
 *               scale (monotone lightness, visible gaps, light end ≥ 2:1 on the
 *               render frame). Stepped rather than continuous so the legend is
 *               exact and no gradient appears in the UI.
 * - wallMotion: each segment's function, diverging about a neutral grey
 *               "normal": a validated three-step warm ordinal arm for loss
 *               (hypokinetic → akinetic → dyskinetic), blue for hyperkinetic.
 * - oxygen:     blood oxygen saturation per chamber and vessel: a validated
 *               five-step violet ordinal ramp, light = saturated, dark =
 *               desaturated (a hue no other mode uses).
 */
import { token } from "./theme";

export type ColourMode = "side" | "anatomical" | "pressure" | "activation" | "wallMotion" | "oxygen";
export type Side = "RIGHT" | "LEFT" | "VALVE" | "RIM";

const SIDE_TOKEN: Record<Side, string> = {
  RIGHT: "--series-1",
  LEFT: "--series-2",
  VALVE: "--series-3",
  RIM: "--rim",
};

export const SIDE_LABEL: Record<Side, string> = {
  RIGHT: "Right heart",
  LEFT: "Left heart",
  VALVE: "Valve leaflets",
  RIM: "Wall cut at valves",
};

export function sideColour(side: Side): string {
  return token(SIDE_TOKEN[side]);
}

/** Upper bounds (mmHg) of all but the last pressure bin. */
export const PRESSURE_EDGES = [5, 15, 30, 80] as const;
/** Blue sequential steps 250, 350, 450, 550, 650. */
export const PRESSURE_RAMP = ["#86b6ef", "#5598e7", "#2a78d6", "#1c5cab", "#104281"] as const;

export function pressureColour(mmHg: number): string {
  let i = 0;
  while (i < PRESSURE_EDGES.length && mmHg >= PRESSURE_EDGES[i]) i++;
  return PRESSURE_RAMP[i];
}

export function pressureBinLabels(): string[] {
  const e = PRESSURE_EDGES;
  return [`< ${e[0]}`, ...e.slice(1).map((hi, i) => `${e[i]}–${hi}`), `≥ ${e[e.length - 1]}`].map((s) => `${s} mmHg`);
}

/**
 * Activation map: each region, once the electrical wave reaches it, takes the
 * colour of its activation time after QRS onset (same validated ramp, early →
 * light, late → dark); tissue not currently activated rests in pale grey.
 */
export const ACTIVATION_EDGES = [0.02, 0.04, 0.07, 0.11] as const;
export const RESTING = "#e8ebf2";

export function activationColour(seconds: number): string {
  let i = 0;
  while (i < ACTIVATION_EDGES.length && seconds >= ACTIVATION_EDGES[i]) i++;
  return PRESSURE_RAMP[i];
}

export function activationBinLabels(): string[] {
  const e = ACTIVATION_EDGES.map((x) => Math.round(x * 1000));
  return [`< ${e[0]}`, ...e.slice(1).map((hi, i) => `${e[i]}–${hi}`), `≥ ${e[e.length - 1]}`].map((x) => `${x} ms`);
}

/** Oxygen saturation bins, %: upper bounds of all but the last. Ramp runs low (dark) → high (light). */
export const OXYGEN_EDGES = [70, 80, 90, 95] as const;
export const OXYGEN_RAMP = ["#381c70", "#56329c", "#744dc0", "#9670d6", "#b99ae3"] as const;

export function oxygenColour(percent: number): string {
  let i = 0;
  while (i < OXYGEN_EDGES.length && percent >= OXYGEN_EDGES[i]) i++;
  return OXYGEN_RAMP[i];
}

export function oxygenBinLabels(): string[] {
  const e = OXYGEN_EDGES;
  return [`< ${e[0]} %`, ...e.slice(1).map((hi, i) => `${e[i]}–${hi} %`), `≥ ${e[e.length - 1]} %`];
}

/** Wall-motion classes, from a segment's contractility (1 = normal). */
export const WALL_MOTION = [
  { label: "Hyperkinetic", colour: "#2a78d6", min: 1.15 },
  { label: "Normal", colour: "#c3c9d6", min: 0.85 },
  { label: "Hypokinetic", colour: "#f0915f", min: 0.25 },
  { label: "Akinetic", colour: "#d4561f", min: -0.1 },
  { label: "Dyskinetic", colour: "#8f2e10", min: -Infinity },
] as const;

export function wallMotionClass(contractility: number): (typeof WALL_MOTION)[number] {
  return WALL_MOTION.find((c) => contractility >= c.min)!;
}

/** Anatomical tissue tones. */
export const TISSUE = {
  ventricleOuter: "#9c3d36",
  ventricleInner: "#c0675b",
  atrium: "#a84a41",
  artery: "#d7a591",
  vein: "#946a84",
  valvePlane: "#e8dac6",
  wallCut: "#7c2e28",
  thrombus: "#5b2320",
  myxoma: "#c9a86a",
  fat: "#e3c46b",
  effusion: "#e2cf98",
  haemopericardium: "#6e1f1c",
  pericardium: "#b4bcce",
} as const;
