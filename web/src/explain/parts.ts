/**
 * The named parts a condition can act on: what glows on the heart when it is
 * explained, and what the Explain card lists.
 *
 * Three kinds:
 *   heart       drawn on the heart mesh (chambers, septum, wall segments,
 *               valves, vessels, pericardium, masses, coronary territories)
 *   conduction  the electrical system, drawn as markers only while explained
 *   outside     beyond the drawn heart (the body's arteries and veins, the
 *               lungs, blood, nerves): listed on the card, never drawn
 *
 * A part can contain others (the LV contains its 17 wall segments), so an
 * explanation that names the LV covers a change to one of its segments.
 */
import type { EchoView } from "../geometry/echoViews";
import { SEPTAL_SEGMENTS, SOURCE_LABEL, type SourceSite } from "../sim/segments";

export type SegmentPart = `seg${number}`;
export type SitePart = `site:${SourceSite}`;

export type PartKey =
  | "lv" | "rv" | "la" | "ra"
  | "septum" | "atrialSeptum" | "lvot" | "rvot"
  | "mitral" | "aortic" | "tricuspid" | "pulmonary"
  | "aorta" | "aorticRoot" | "aorticIsthmus" | "pulmonaryArtery" | "pulmonaryVeins" | "cavae"
  | "laAppendage" | "pericardium" | "epicardialFat"
  | "lvThrombus" | "laThrombus" | "myxoma"
  | "lad" | "lcx" | "rca"
  | "sinusNode" | "avNode" | "hisBundle" | "leftBundle" | "rightBundle" | "accessoryPathway" | "pacingLead"
  | "bodyArteries" | "veins" | "lungVessels" | "lungs" | "blood" | "nerves" | "body" | "chest"
  | SegmentPart
  | SitePart;

export type PartKind = "heart" | "conduction" | "outside";

export interface PartInfo {
  label: string;
  kind: PartKind;
  /** Parts this one contains (for coverage: naming the LV covers its segments). */
  contains?: readonly PartKey[];
}

/** AHA 17 LV segments plus the 4 RV segments of this model (sim/segments.ts). */
export const SEGMENT_NAMES: readonly string[] = [
  "basal anterior", "basal anteroseptal", "basal inferoseptal", "basal inferior", "basal inferolateral", "basal anterolateral",
  "mid anterior", "mid anteroseptal", "mid inferoseptal", "mid inferior", "mid inferolateral", "mid anterolateral",
  "apical anterior", "apical septal", "apical inferior", "apical lateral", "apex",
  "RV basal free wall", "RV mid free wall", "RV apical free wall", "RV outflow tract",
];

const seg = (n: number): SegmentPart => `seg${n}`;
const LV_SEGMENTS = Array.from({ length: 17 }, (_, i) => seg(i + 1));
const RV_SEGMENTS = [18, 19, 20, 21].map(seg);

const BASE: Record<string, PartInfo> = {
  lv: { label: "Left ventricle", kind: "heart", contains: [...LV_SEGMENTS, "septum", "lvot", "lvThrombus"] },
  rv: { label: "Right ventricle", kind: "heart", contains: [...RV_SEGMENTS, "rvot"] },
  la: { label: "Left atrium", kind: "heart", contains: ["laAppendage", "laThrombus", "myxoma"] },
  ra: { label: "Right atrium", kind: "heart" },
  septum: { label: "Ventricular septum", kind: "heart", contains: SEPTAL_SEGMENTS.map(seg) },
  atrialSeptum: { label: "Atrial septum", kind: "heart" },
  lvot: { label: "LV outflow tract", kind: "heart" },
  rvot: { label: "RV outflow tract", kind: "heart", contains: [seg(21)] },
  mitral: { label: "Mitral valve", kind: "heart" },
  aortic: { label: "Aortic valve", kind: "heart" },
  tricuspid: { label: "Tricuspid valve", kind: "heart" },
  pulmonary: { label: "Pulmonary valve", kind: "heart" },
  aorta: { label: "Aorta", kind: "heart", contains: ["aorticRoot", "aorticIsthmus"] },
  aorticRoot: { label: "Aortic root", kind: "heart" },
  aorticIsthmus: { label: "Aortic isthmus", kind: "heart" },
  pulmonaryArtery: { label: "Pulmonary artery", kind: "heart" },
  pulmonaryVeins: { label: "Pulmonary veins", kind: "heart" },
  cavae: { label: "Venae cavae", kind: "heart" },
  laAppendage: { label: "LA appendage", kind: "heart", contains: ["laThrombus"] },
  pericardium: { label: "Pericardium", kind: "heart" },
  epicardialFat: { label: "Epicardial fat", kind: "heart" },
  lvThrombus: { label: "LV thrombus", kind: "heart" },
  laThrombus: { label: "Appendage thrombus", kind: "heart" },
  myxoma: { label: "Myxoma", kind: "heart" },
  lad: { label: "LAD territory", kind: "heart" },
  lcx: { label: "Circumflex territory", kind: "heart" },
  rca: { label: "RCA territory", kind: "heart" },
  sinusNode: { label: "Sinus node", kind: "conduction" },
  avNode: { label: "AV node", kind: "conduction" },
  hisBundle: { label: "His bundle", kind: "conduction" },
  leftBundle: { label: "Left bundle branch", kind: "conduction" },
  rightBundle: { label: "Right bundle branch", kind: "conduction" },
  accessoryPathway: { label: "Accessory pathway", kind: "conduction" },
  pacingLead: { label: "Pacing lead", kind: "conduction" },
  bodyArteries: { label: "The body's arteries", kind: "outside" },
  veins: { label: "The body's veins", kind: "outside" },
  lungVessels: { label: "Lung blood vessels", kind: "outside", contains: ["pulmonaryArtery", "pulmonaryVeins"] },
  lungs: { label: "Lungs and chest", kind: "outside" },
  blood: { label: "Blood volume and content", kind: "outside" },
  nerves: { label: "Nervous system", kind: "outside" },
  body: { label: "The body's tissues", kind: "outside" },
  chest: { label: "Heart's position in the chest", kind: "outside" },
};

export function partInfo(key: PartKey): PartInfo {
  if (key.startsWith("seg")) {
    const n = Number(key.slice(3));
    if (!(n >= 1 && n <= 21)) throw new Error(`unknown segment part '${key}'`);
    return { label: `Segment ${n}: ${SEGMENT_NAMES[n - 1]}`, kind: "heart" };
  }
  if (key.startsWith("site:")) {
    const site = key.slice(5) as SourceSite;
    if (!(site in SOURCE_LABEL)) throw new Error(`unknown source site '${site}'`);
    return { label: `${site.startsWith("ap-") ? "" : "Start: "}${SOURCE_LABEL[site]}`, kind: "conduction" };
  }
  const info = BASE[key];
  if (!info) throw new Error(`unknown part '${key}'`);
  return info;
}

export function isPart(key: string): key is PartKey {
  try {
    partInfo(key as PartKey);
    return true;
  } catch {
    return false;
  }
}

/** Every named (non-parametric) part key. */
export const BASE_PARTS = Object.keys(BASE) as PartKey[];

/** A part and everything it contains, transitively. */
export function expand(key: PartKey): Set<PartKey> {
  const out = new Set<PartKey>([key]);
  const stack = [key];
  while (stack.length) {
    const k = stack.pop()!;
    for (const c of partInfo(k).contains ?? []) {
      if (!out.has(c)) {
        out.add(c);
        stack.push(c);
      }
    }
  }
  return out;
}

/** Whether any of `named` is, or contains, `part`. */
export function covers(named: Iterable<PartKey>, part: PartKey): boolean {
  for (const n of named) if (expand(n).has(part)) return true;
  return false;
}

/**
 * The echo view that shows an inner part best (as a sonographer would choose
 * it), for "Show me"; parts on the outside are turned toward the camera instead.
 */
export function bestEchoView(part: PartKey): EchoView | null {
  if (part.startsWith("seg")) {
    const n = Number(part.slice(3));
    return n <= 6 ? "psaxMv" : n <= 12 ? "psaxPm" : n <= 17 ? "psaxApex" : n === 21 ? "psaxAv" : "a4c";
  }
  const views: Partial<Record<PartKey, EchoView>> = {
    mitral: "a4c",
    aortic: "plax",
    tricuspid: "a4c",
    pulmonary: "psaxAv",
    lvot: "a3c",
    rvot: "psaxAv",
    septum: "psaxPm",
    atrialSeptum: "a4c",
    lvThrombus: "a4c",
    myxoma: "a4c",
    lad: "psaxPm",
    lcx: "psaxPm",
    rca: "psaxPm",
    pericardium: "psaxPm",
  };
  return views[part] ?? null;
}
