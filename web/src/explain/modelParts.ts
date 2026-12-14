/**
 * Which parts a condition really changes in the model: every effect's
 * parameter path (and, for named modes, its value) mapped to the parts it
 * belongs to. The highlight follows this, so it cannot drift from the
 * physiology; the explanation tests check that the text names every part
 * listed here.
 */
import type { SourceSite } from "../sim/segments";
import { getPath, healthyScenario, type Value } from "../variabilities/scenario";
import type { Settings, Variability } from "../variabilities/types";
import type { PartKey } from "./parts";

const seg = (index: number): PartKey => `seg${index + 1}`;
const site = (s: string): PartKey => `site:${s as SourceSite}`;

type Rule = [RegExp, (m: RegExpMatchArray, value: Value) => PartKey[]];

const always = (...parts: PartKey[]) => () => parts;

/** Path rules, first match wins. */
const RULES: Rule[] = [
  [/^anatomy\.shape\./, always("lv", "rv")],
  [/^circulation\.activation\.lvRelaxation$/, always("lv")],
  [/^circulation\.activation\.ventricular\./, always("lv", "rv")],
  [/^circulation\.activation\.atrial\./, always("la", "ra")],
  [/^circulation\.aorta\.coarctation$/, always("aorticIsthmus")],
  [/^circulation\.aorta\./, always("aorta", "bodyArteries")],
  [/^circulation\.aortaInertance$/, always("aorta")],
  [/^circulation\.autonomic\.hrScale$/, always("sinusNode")],
  [/^circulation\.autonomic\.avScale$/, always("avNode")],
  [/^circulation\.autonomic\.inotropy$/, always("lv", "rv")],
  [/^circulation\.autonomic\.sympathetic$/, always("nerves", "sinusNode", "avNode", "lv", "rv", "bodyArteries", "veins")],
  [/^circulation\.autonomic\.vagal$/, always("nerves", "sinusNode", "avNode", "bodyArteries")],
  [/^circulation\.autonomic\./, always("nerves")],
  [/^circulation\.bloodVolume$/, always("blood")],
  [/^circulation\.chambers\.(lv|rv|la|ra)\./, (m) => [m[1] as PartKey]],
  [/^circulation\.coronary\.(lad|lcx|rca)$/, (m) => [m[1] as PartKey]],
  [/^circulation\.coronary\.dominance$/, always("rca", "lcx")],
  [/^circulation\.coronary\./, always("lad", "lcx", "rca")],
  [/^circulation\.lvot\./, always("lvot", "mitral")],
  [/^circulation\.mechanics\./, always("lv", "rv")],
  [/^circulation\.oxygen\.(hb|vo2)$/, (m) => [m[1] === "hb" ? "blood" : "body"]],
  [/^circulation\.oxygen\./, always("lungs")],
  [/^circulation\.pericardium\./, always("pericardium")],
  [/^circulation\.resistances\.systemic$/, always("bodyArteries")],
  [/^circulation\.resistances\.aortaChar$/, always("aorta")],
  [/^circulation\.resistances\.pulmonary$/, always("lungVessels")],
  [/^circulation\.resistances\.pulVenous$/, always("pulmonaryVeins")],
  [/^circulation\.resistances\.venousReturn$/, always("veins")],
  // Rhythm: the electrical structure each setting belongs to.
  [/^circulation\.rhythm\.atrial$/, (_m, v) => (v === "sinus" ? ["sinusNode"] : ["la", "ra"])],
  [/^circulation\.rhythm\.(afRate|afIrregularity|flutterRatio|av|prFirstDegree|mobitzRatio|svtRate|junctionalRate)$/, always("avNode")],
  // The escape rhythm only beats in complete block, and its site depends on the block: the AV setting covers it.
  [/^circulation\.rhythm\.(escapeRate|escapeVentricular)$/, always()],
  [/^circulation\.rhythm\.flutterRate$/, always("la", "ra")],
  [/^circulation\.rhythm\.(pacRate|pacCoupling)$/, always("la", "ra")],
  [/^circulation\.rhythm\.(hrvSd|rsa|sinusPauses|pauseLength|tachyBrady)$/, always("sinusNode")],
  [/^circulation\.rhythm\.breathRate$/, always("lungs")],
  [/^circulation\.rhythm\.(avDelay|vvDelay|pacingRate|pacingTracking)$/, always("pacingLead")],
  [/^circulation\.rhythm\.conduction$/, (_m, v) => (v === "rbbb" ? ["rightBundle"] : v === "normal" ? [] : ["leftBundle"])],
  [/^circulation\.rhythm\.ventricular$/, (_m, v) =>
    v === "svt" || v === "junctional" ? ["avNode"] : v === "vf" ? ["lv", "rv"] : v === "paced-rv" || v === "crt" ? ["pacingLead"] : v === "vt" ? [] : []],
  [/^circulation\.rhythm\.(vtOrigin|pvcOrigin|wpwSite)$/, (_m, v) => [site(String(v))]],
  [/^circulation\.rhythm\.wpw$/, always("accessoryPathway")],
  [/^circulation\.rhythm\.(vtRate|pvcRate|pvcPattern|pvcCoupling)$/, always()], // covered by the origin
  [/^circulation\.rhythm\.(cvScale|emd|qtc)$/, always("lv", "rv")],
  [/^circulation\.rhythm\.(qrsVoltage|qrsAlternans|seed)$/, always()], // the ECG trace only
  [/^circulation\.segments\.contractility\.(\d+)$/, (m) => [seg(Number(m[1]))]],
  [/^circulation\.shunts\.(asd|pfo)$/, always("atrialSeptum")],
  [/^circulation\.shunts\.vsd$/, always("septum")],
  [/^circulation\.shunts\.pda$/, always("aorticIsthmus", "pulmonaryArtery")],
  [/^circulation\.shunts\.avFistula$/, always("body")],
  [/^circulation\.thorax\./, always("lungs")],
  [/^circulation\.valves\.(mitral|aortic|tricuspid|pulmonary)\./, (m) => [m[1] as PartKey]],
  [/^circulation\.vessels\.aorta\./, always("aorta")],
  [/^circulation\.vessels\.sysArt\./, always("bodyArteries")],
  [/^circulation\.vessels\.sysVen\./, always("veins")],
  [/^circulation\.vessels\.pulArt\./, always("pulmonaryArtery")],
  [/^circulation\.vessels\.pulVen\./, always("pulmonaryVeins")],
  [/^circulation\.heartRate$/, always("sinusNode")],
  [/^display\./, always("chest")],
  [/^looks\.(mitral|aortic|tricuspid|pulmonary)\./, (m) => [m[1] as PartKey]],
  [/^remodel\.lvThrombus$/, always("lvThrombus")],
  [/^remodel\.(lvWall|lvResize|lvSphericity|trabeculation)$/, always("lv")],
  [/^remodel\.(rvWall|rvResize)$/, always("rv")],
  [/^remodel\.(segmentWall|segmentBulge)\.(\d+)$/, (m) => [seg(Number(m[2]))]],
  [/^structures\.aorticRoot$/, always("aorticRoot")],
  [/^structures\.appendageThrombus$/, always("laThrombus")],
  [/^structures\.(asdSite|septalAneurysm)$/, always("atrialSeptum")],
  [/^structures\.dissection$/, always("aorta")],
  [/^structures\.epicardialFat$/, always("epicardialFat")],
  [/^structures\.(haemopericardium|pericardialThickness)$/, always("pericardium")],
  [/^structures\.myxoma$/, always("myxoma")],
  [/^structures\.vsdSite$/, always("septum")],
  [/^wallMotion\./, always("lv")],
];

export function partsOfPath(path: string, value: Value): PartKey[] {
  for (const [re, f] of RULES) {
    const m = path.match(re);
    if (m) return f(m, value);
  }
  throw new Error(`no part mapping for parameter '${path}'`);
}

const HEALTHY = healthyScenario();

/** The parts a variability changes with these settings (effects that change nothing are skipped). */
export function modelParts(v: Variability, s: Settings): PartKey[] {
  const out = new Set<PartKey>();
  for (const e of v.effects(s)) {
    if (e.op === "scale" && e.value === 1) continue;
    if (e.op === "add" && e.value === 0) continue;
    // A site or origin is a description of where, even when it matches the default.
    if (e.op === "set" && getPath(HEALTHY, e.path) === e.value && !/(Origin|Site)$/.test(e.path)) continue;
    // A min/max that cannot bind against the healthy value changes nothing on its own.
    if ((e.op === "min" || e.op === "max") && typeof e.value === "number") {
      const h = getPath(HEALTHY, e.path) as number;
      if ((e.op === "min" && e.value >= h) || (e.op === "max" && e.value <= h)) continue;
    }
    for (const p of partsOfPath(e.path, e.value)) out.add(p);
  }
  return [...out];
}
