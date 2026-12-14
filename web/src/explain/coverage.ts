/**
 * Checks an explanation against its variability: the settings it should be
 * read under, and the parts the model changes that the text does not name.
 * Used by tests/explain.test.ts and scripts/explain-check.ts.
 */
import { resolveSettings, type Settings, type Variability } from "../variabilities/types";
import { modelParts } from "./modelParts";
import { covers, isPart, type PartKey } from "./parts";
import { matches, siteOf, type Explanation, type When } from "./types";

/** Settings worth checking: defaults, every hallmark case, and each choice option alone. */
export function settingCases(v: Variability): { name: string; settings: Settings }[] {
  const cases = [{ name: "defaults", settings: resolveSettings(v) }];
  for (const h of v.hallmarks) cases.push({ name: `hallmark "${h.name}"`, settings: resolveSettings(v, h.settings) });
  for (const [key, c] of Object.entries(v.controls)) {
    if (c.kind !== "choice") continue;
    for (const o of c.options) cases.push({ name: `${key} = ${o.value}`, settings: resolveSettings(v, { [key]: o.value }) });
  }
  return cases;
}

export interface CoverageProblem {
  case: string;
  message: string;
}

function checkWhen(v: Variability, when: When | undefined, where: string, out: CoverageProblem[]): void {
  if (!when) return;
  for (const [key, val] of Object.entries(when)) {
    const c = v.controls[key];
    if (!c) {
      out.push({ case: where, message: `'when' names unknown control '${key}'` });
      continue;
    }
    if (c.kind === "choice") {
      const ok = new Set<unknown>(c.options.map((o) => o.value));
      for (const x of Array.isArray(val) ? val : [val]) if (!ok.has(x)) out.push({ case: where, message: `'when' ${key} = '${String(x)}' is not an option` });
    }
  }
}

export function coverageProblems(v: Variability, e: Explanation): CoverageProblem[] {
  const out: CoverageProblem[] = [];
  for (const a of e.affects) {
    if (!isPart(a.part)) out.push({ case: "text", message: `unknown part '${a.part}'` });
    checkWhen(v, a.when, `affect ${a.part}`, out);
  }
  for (const l of [...e.how, ...e.watch]) if (typeof l !== "string") checkWhen(v, l.when, `line "${l.text.slice(0, 30)}…"`, out);
  for (const { name, settings } of settingCases(v)) {
    const site = siteOf(e, settings);
    if (site.length === 0) out.push({ case: name, message: "no site" });
    for (const p of site) if (!isPart(p)) out.push({ case: name, message: `unknown site part '${p}'` });
    const named: PartKey[] = [...site, ...e.affects.filter((a) => matches(a.when, settings)).map((a) => a.part)];
    for (const p of modelParts(v, settings)) {
      if (!covers(named, p)) out.push({ case: name, message: `the model changes '${p}', which the explanation does not name` });
    }
  }
  return out;
}
