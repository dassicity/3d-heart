/**
 * Every variability's explanation, by id. The text lives in ./text/, one file
 * per panel group; tests/explain.test.ts checks every variability has one and
 * that it names every part the model changes.
 */
import { VALVES } from "./text/valves";
import { RHYTHM } from "./text/rhythm";
import { LEFT_VENTRICLE } from "./text/leftVentricle";
import { STRUCTURE } from "./text/structure";
import { RIGHT_HEART } from "./text/rightHeart";
import { ATRIA } from "./text/atria";
import { PERICARDIUM } from "./text/pericardium";
import { CONGENITAL } from "./text/congenital";
import { VESSELS } from "./text/vessels";
import { CORONARY } from "./text/coronary";
import { WHOLE_BODY } from "./text/wholeBody";
import { DRUGS } from "./text/drugs";
import { TISSUE } from "./text/tissue";
import type { Explanation } from "./types";

export const EXPLANATIONS: Readonly<Record<string, Explanation>> = {
  ...VALVES,
  ...RHYTHM,
  ...LEFT_VENTRICLE,
  ...STRUCTURE,
  ...RIGHT_HEART,
  ...ATRIA,
  ...PERICARDIUM,
  ...CONGENITAL,
  ...VESSELS,
  ...CORONARY,
  ...WHOLE_BODY,
  ...DRUGS,
  ...TISSUE,
};

export function explanationOf(id: string): Explanation {
  const e = EXPLANATIONS[id];
  if (!e) throw new Error(`no explanation for '${id}'`);
  return e;
}
