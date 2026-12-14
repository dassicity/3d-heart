/**
 * The variability contract. A variability is a condition or setting a user can
 * switch on ("Aortic stenosis: severe, chronic"). It declares its controls, the
 * parameter effects of any setting, and the textbook numbers (hallmarks) the
 * simulation must reproduce for it. The UI panel, the composer, the hallmark
 * tests and VARIABILITIES.md are all generated from these definitions.
 */
import type { HallmarkSpec } from "../sim/hallmarks";
import type { Value } from "./scenario";

export type ControlSpec =
  | {
      kind: "choice";
      label: string;
      options: readonly { value: string; label: string }[];
      default: string;
    }
  | {
      kind: "number";
      label: string;
      min: number;
      max: number;
      step: number;
      unit: string;
      default: number;
      /** Reset to these values when the named choice control changes (e.g. area follows severity). */
      follows?: { control: string; values: Record<string, number> };
    };

export type Settings = Record<string, string | number>;

/**
 * How effects on the same path combine across variabilities. Applied in this
 * order: set (last wins; disagreement is logged) → min / max → scale → add.
 */
export type Op = "set" | "min" | "max" | "scale" | "add";

export interface Effect {
  path: string;
  op: Op;
  value: Value;
}

export interface HallmarkCase {
  /** e.g. "severe · chronic" */
  name: string;
  settings: Settings;
  spec: HallmarkSpec;
}

export interface Variability {
  id: string;
  group: string;
  label: string;
  /** One sentence: what it is and what the simulation does with it. */
  summary: string;
  /** Where its value comes from: hand-set now, bound to patient features later. */
  source: "simulated" | "data-driven";
  /** full: physiology + anatomy · approximate: simplified mechanism · visual: drawn only. */
  fidelity: "full" | "approximate" | "visual";
  controls: Record<string, ControlSpec>;
  effects(s: Settings): Effect[];
  /** Short state for panel titles, e.g. "severe · chronic". */
  status(s: Settings): string;
  hallmarks: HallmarkCase[];
}

export function defaultSettings(v: Variability): Settings {
  return Object.fromEntries(Object.entries(v.controls).map(([k, c]) => [k, c.default]));
}

/**
 * Complete a partial setting: defaults first, then the given values, then any
 * number that follows a choice (e.g. valve area following severity) and was
 * not given explicitly takes the value for that choice.
 */
export function resolveSettings(v: Variability, partial: Settings = {}): Settings {
  const out: Settings = { ...defaultSettings(v), ...partial };
  for (const [key, c] of Object.entries(v.controls)) {
    if (c.kind === "number" && c.follows && !(key in partial)) {
      const leader = out[c.follows.control] as string;
      if (leader in c.follows.values) out[key] = c.follows.values[leader];
    }
  }
  return out;
}
