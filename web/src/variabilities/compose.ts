/**
 * Compose active variabilities into one scenario.
 *
 * Every effect names a path and an operation. Per path, operations apply in a
 * fixed order — set → min/max → scale → add — so the result never depends on
 * the order conditions were switched on. When two conditions `set` the same
 * path to different values, the later one in the registry wins and the
 * disagreement is reported rather than silently resolved.
 */
import type { Effect, Settings, Variability } from "./types";
import { getPath, healthyScenario, setPath, type Scenario, type Value } from "./scenario";

export interface ActiveVariability {
  variability: Variability;
  settings: Settings;
}

export interface Composition {
  scenario: Scenario;
  /** Human-readable notes on conflicting settings. */
  conflicts: string[];
}

const ORDER: Effect["op"][] = ["set", "min", "max", "scale", "add"];

export function compose(active: readonly ActiveVariability[]): Composition {
  const scenario = healthyScenario();
  const byPath = new Map<string, { effect: Effect; from: string }[]>();
  for (const { variability, settings } of active) {
    for (const effect of variability.effects(settings)) {
      getPath(scenario, effect.path); // fail fast on typos
      const list = byPath.get(effect.path) ?? [];
      list.push({ effect, from: variability.label });
      byPath.set(effect.path, list);
    }
  }

  const conflicts: string[] = [];
  for (const [path, entries] of byPath) {
    let value: Value = getPath(scenario, path);
    for (const op of ORDER) {
      const ofOp = entries.filter((e) => e.effect.op === op);
      if (ofOp.length === 0) continue;
      if (op === "set") {
        const distinct = new Set(ofOp.map((e) => String(e.effect.value)));
        if (distinct.size > 1) {
          conflicts.push(`${ofOp.map((e) => e.from).join(" and ")} disagree on ${path}; using ${ofOp[ofOp.length - 1].from}`);
        }
        value = ofOp[ofOp.length - 1].effect.value;
        continue;
      }
      for (const { effect } of ofOp) {
        if (typeof effect.value !== "number" || typeof value !== "number") throw new Error(`'${op}' on ${path} needs numbers`);
        const v = effect.value;
        const cur = value as number;
        value = op === "min" ? Math.min(cur, v) : op === "max" ? Math.max(cur, v) : op === "scale" ? cur * v : cur + v;
      }
    }
    setPath(scenario, path, value);
  }

  // A valve cannot leak through a bigger hole than it opens to (mixed stenosis + regurgitation).
  for (const v of Object.values(scenario.circulation.valves)) {
    v.areaOpen = Math.max(v.areaOpen, v.areaClosed + 0.05);
  }
  return { scenario, conflicts };
}
