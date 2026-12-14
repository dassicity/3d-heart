/**
 * The explanation of one variability: where it acts, what happens and why,
 * which parts it affects, and what to watch on screen. Written for a reader
 * without medical training (the style of PRIMER.md): terms are explained the
 * first time they appear.
 *
 * Lines and affected parts can apply only to some settings (`when`), e.g. the
 * dilation that only the chronic course brings.
 */
import type { Settings } from "../variabilities/types";
import type { PartKey } from "./parts";

/** Settings a line applies to: each key must match (a value, or one of several). */
export type When = Readonly<Record<string, string | number | boolean | readonly (string | number | boolean)[]>>;

export type Line = string | { text: string; when: When };

export interface Affect {
  part: PartKey;
  /** What happens to the part. */
  what: string;
  /** Why it happens. */
  why: string;
  when?: When;
}

export interface Explanation {
  /** A few words for the label on the heart, e.g. "leaks back in diastole". */
  tagline: string;
  /** Where the condition is: these parts pulse. A function where the site follows a setting. */
  site: readonly PartKey[] | ((s: Settings) => PartKey[]);
  /** One or two sentences: what it is, in plain words. */
  what: string;
  /** The chain of events, step by step. */
  how: readonly Line[];
  /** Each part it affects: what happens to it, and why. */
  affects: readonly Affect[];
  /** What to look at on screen. */
  watch: readonly Line[];
}

export function matches(when: When | undefined, s: Settings): boolean {
  if (!when) return true;
  return Object.entries(when).every(([k, v]) => (Array.isArray(v) ? (v as readonly unknown[]).includes(s[k]) : s[k] === v));
}

export const lineText = (l: Line): string => (typeof l === "string" ? l : l.text);
export const lineApplies = (l: Line, s: Settings): boolean => typeof l === "string" || matches(l.when, s);

export function siteOf(e: Explanation, s: Settings): PartKey[] {
  return typeof e.site === "function" ? e.site(s) : [...e.site];
}

/** The explanation as it applies to these settings. */
export function resolveExplanation(e: Explanation, s: Settings) {
  return {
    tagline: e.tagline,
    site: siteOf(e, s),
    what: e.what,
    how: e.how.filter((l) => lineApplies(l, s)).map(lineText),
    affects: e.affects.filter((a) => matches(a.when, s)),
    watch: e.watch.filter((l) => lineApplies(l, s)).map(lineText),
  };
}

export type ResolvedExplanation = ReturnType<typeof resolveExplanation>;
