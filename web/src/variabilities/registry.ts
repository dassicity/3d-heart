/**
 * Every variability the simulator offers, in display order. Adding a condition
 * means adding a definition here: the panel, composer, hallmark tests and
 * VARIABILITIES.md pick it up automatically.
 */
import type { Variability } from "./types";
import { CARDIOMYOPATHY_VARIABILITIES } from "./cardiomyopathy";
import { CONGENITAL_VARIABILITIES } from "./congenital";
import { MYOCARDIUM_VARIABILITIES } from "./myocardium";
import { PERICARDIAL_VARIABILITIES } from "./pericardium";
import { RHYTHM_VARIABILITIES } from "./rhythm";
import { ATRIAL_VARIABILITIES, RIGHT_HEART_VARIABILITIES } from "./rightHeart";
import { TISSUE_VARIABILITIES } from "./tissue";
import { VALVE_VARIABILITIES } from "./valves";
import { CORONARY_VARIABILITIES, VESSEL_VARIABILITIES } from "./vessels";
import { DRUG_VARIABILITIES, WHOLE_BODY_VARIABILITIES } from "./wholeBody";

export const REGISTRY: readonly Variability[] = [
  ...VALVE_VARIABILITIES,
  ...RHYTHM_VARIABILITIES,
  ...MYOCARDIUM_VARIABILITIES,
  ...CARDIOMYOPATHY_VARIABILITIES,
  ...RIGHT_HEART_VARIABILITIES,
  ...ATRIAL_VARIABILITIES,
  ...PERICARDIAL_VARIABILITIES,
  ...CONGENITAL_VARIABILITIES,
  ...VESSEL_VARIABILITIES,
  ...CORONARY_VARIABILITIES,
  ...WHOLE_BODY_VARIABILITIES,
  ...DRUG_VARIABILITIES,
  ...TISSUE_VARIABILITIES,
];

export function byId(id: string): Variability {
  const v = REGISTRY.find((x) => x.id === id);
  if (!v) throw new Error(`unknown variability '${id}'`);
  return v;
}

export const GROUPS: readonly string[] = [...new Set(REGISTRY.map((v) => v.group))];
