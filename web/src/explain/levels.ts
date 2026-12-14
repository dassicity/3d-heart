/**
 * Which parts glow, and how strongly, for what is being explained:
 *   2    the condition's site (pulses)
 *   1    parts it affects: named in its explanation or changed by the model
 *   0.5  knock-on parts: their numbers moved noticeably in this simulation
 *        (drawn half-faded, so a condition that reaches the whole heart still
 *        shows where it acts and what it acts on)
 * With several conditions explained together, each site pulses.
 */
import { byId } from "../variabilities/registry";
import type { Settings } from "../variabilities/types";
import { explanationOf } from "./index";
import { modelParts } from "./modelParts";
import type { PartKey } from "./parts";
import { resolveExplanation } from "./types";

export const KNOCK_ON = 0.5;

export function explainLevels(
  ids: readonly string[],
  settingsOf: (id: string) => Settings,
  knockOn: readonly PartKey[] = [],
): Map<PartKey, number> {
  const levels = new Map<PartKey, number>();
  const raise = (p: PartKey, l: number) => levels.set(p, Math.max(levels.get(p) ?? 0, l));
  for (const id of ids) {
    const s = settingsOf(id);
    const r = resolveExplanation(explanationOf(id), s);
    for (const p of r.affects) raise(p.part, 1);
    for (const p of modelParts(byId(id), s)) raise(p, 1);
  }
  for (const p of knockOn) raise(p, KNOCK_ON);
  // Sites last, so a site is never demoted by another condition's affected list.
  for (const id of ids) for (const p of resolveExplanation(explanationOf(id), settingsOf(id)).site) raise(p, 2);
  return levels;
}
