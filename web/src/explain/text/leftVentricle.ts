import { territory, type Artery, type Dominance, type Site } from "../../sim/coronary";
import type { Settings } from "../../variabilities/types";
import type { PartKey } from "../parts";
import type { Explanation } from "../types";

const segs = (ns: readonly number[]): PartKey[] => ns.map((n) => `seg${n}` as PartKey);
/** The artery and the segments it supplies beyond the chosen site (core, then watershed edges). */
const territoryParts = (s: Settings): PartKey[] => {
  const t = territory(s.artery as Artery, s.site as Site, s.dominance as Dominance);
  return [s.artery as PartKey, ...segs(t.core), ...segs(t.border)];
};

const BASAL = [1, 2, 3, 4, 5, 6];
const MID = [7, 8, 9, 10, 11, 12];
const APICAL = [13, 14, 15, 16, 17];
const ANEURYSM: Record<string, Record<string, number[]>> = {
  apical: { large: APICAL, small: [17, 13, 15] },
  anterior: { large: [7, 13, 14, 17, 1, 8], small: [13, 17, 7] },
  inferobasal: { large: [4, 10, 3], small: [4, 10] },
};

const REDUCED = { severity: ["mild", "moderate", "severe"] } as const;
const CHRONIC_WEAK = { course: "chronic", severity: ["mild", "moderate", "severe"] } as const;
const ACUTE_WEAK = { course: "acute", severity: ["mild", "moderate", "severe"] } as const;
const STIFF = { grade: ["ii", "iii"] } as const;
const RV_BRANCHES = { artery: "rca", site: "proximal" } as const;
const ACUTE_MI = { age: "acute" } as const;
const HEALED = { age: "healed" } as const;
const LVOT = { lvot: "yes" } as const;

export const LEFT_VENTRICLE: Record<string, Explanation> = {
  "lv-systolic-function": {
    tagline: "how hard the LV squeezes",
    site: ["lv"],
    what: "How strongly the LV muscle squeezes (its contractility), from stronger than normal (hyperdynamic) to severely weakened, as after large infarcts or in a dilated cardiomyopathy (a disease of the heart muscle).",
    how: [
      { text: "A stronger squeeze empties the LV almost completely, so EF is high (adrenaline, fever, anaemia or a leaking valve do this).", when: { severity: "hyperdynamic" } },
      { text: "The LV ends each beat smaller than normal, and blood pressure rises a little.", when: { severity: "hyperdynamic" } },
      { text: "Weaker muscle ejects less each beat, so EF and stroke volume fall and more blood stays behind in the LV.", when: REDUCED },
      { text: "The left-over blood raises the LV's filling pressure, which backs up through the LA into the lungs.", when: REDUCED },
      { text: "Over months the LV stretches, grows rounder and its wall thins (it dilates). A bigger LV can eject a near-normal stroke volume from a low EF.", when: CHRONIC_WEAK },
      { text: "The kidneys retain salt and water, and stress hormones narrow the arteries to hold blood pressure up: heart failure with reduced EF (HFrEF).", when: CHRONIC_WEAK },
      { text: "Failing muscle also relaxes slowly and no longer beats harder when the heart rate rises.", when: CHRONIC_WEAK },
      { text: "Suddenly (for example in myocarditis, an inflamed heart muscle), the LV has no time to enlarge, so stroke volume and blood pressure fall.", when: ACUTE_WEAK },
    ],
    affects: [
      { part: "lv", what: "empties more fully; EF rises", why: "stronger muscle squeezes harder against the same pressure", when: { severity: "hyperdynamic" } },
      { part: "lv", what: "ejects less; more blood is left behind and filling pressure rises", why: "weaker muscle cannot push as much blood out against aortic pressure", when: REDUCED },
      { part: "lv", what: "enlarges, rounds out and its wall thins; it relaxes more slowly", why: "the muscle stretches to keep stroke volume up (remodelling)", when: CHRONIC_WEAK },
      { part: "la", what: "pressure rises", why: "it empties into an LV with raised filling pressure", when: REDUCED },
      { part: "rv", what: "works against higher lung pressure and loses its rate boost", why: "LA pressure backs up through the lungs, and failing hearts stop strengthening with heart rate", when: CHRONIC_WEAK },
      { part: "bodyArteries", what: "narrow, raising resistance", why: "stress hormones tighten them to hold blood pressure up", when: CHRONIC_WEAK },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water to keep the weak LV filled", when: CHRONIC_WEAK },
    ],
    watch: [
      "Vitals: LV EF and stroke volume.",
      "PV loop: a weaker LV draws a narrower loop that sits further right (larger volumes); a stronger one, a wider loop further left.",
      { text: "A large, round LV (try the long-axis cut) and high LV EDV and ESV.", when: CHRONIC_WEAK },
      { text: "Pressure chart: lower peaks in LV and aortic pressure.", when: ACUTE_WEAK },
    ],
  },

  "diastolic-dysfunction": {
    tagline: "relaxes slowly, fills stiffly",
    site: ["lv"],
    what: "The LV still squeezes normally, but it relaxes slowly and grows stiff, so it fills poorly in diastole (when the heart relaxes and fills). It is common with age, high blood pressure and a thickened LV.",
    how: [
      "After each beat the muscle must actively let go (relaxation). When that is slow, early filling is delayed and weakened.",
      "A stiffer chamber needs more pressure to take in the same volume.",
      { text: "Grade I: only relaxation is slow. The LA contracts harder at the end of diastole (the atrial kick) to push the missing blood in, and filling pressure stays near normal.", when: { grade: "i" } },
      { text: "Grade II: the LV is also stiffer, and the kidneys retain fluid. Higher LA pressure pushes blood in early again, so the filling pattern looks normal (pseudonormal) while pressures are raised.", when: { grade: "ii" } },
      { text: "Grade III: a very stiff, overfilled LV. High LA pressure fills it in a sudden early rush that stops abruptly (restrictive), and the tired LA adds little.", when: { grade: "iii" } },
      { text: "Raised filling pressure backs up into the lungs: breathlessness, worst on exertion (heart failure with preserved EF).", when: STIFF },
    ],
    affects: [
      { part: "lv", what: "relaxes slowly, so early filling is delayed", why: "the muscle takes longer to let go after each beat" },
      { part: "lv", what: "stiffer; needs a higher pressure to fill", why: "the chamber wall resists stretching", when: STIFF },
      { part: "la", what: "contracts harder to top up the LV", why: "blood that could not enter early must be pushed in late", when: { grade: "i" } },
      { part: "la", what: "pressure rises and it enlarges; its extra squeeze fades", why: "it must push blood into a stiff LV, and tires", when: STIFF },
      { part: "lungVessels", what: "pressure rises", why: "they drain into the high-pressure LA", when: STIFF },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water, keeping the stiff LV filled at a higher pressure", when: STIFF },
    ],
    watch: [
      "Vitals: LV EF stays normal.",
      { text: "Vitals: mitral E/A falls to about 1 or below (a large atrial wave).", when: { grade: "i" } },
      { text: "Vitals: mitral E/A looks normal (1 to 2) while LA pressure is high.", when: { grade: "ii" } },
      { text: "Vitals: mitral E/A above 2 and high LA pressure; echo report: a short DT (early filling stops quickly).", when: { grade: "iii" } },
      { text: "Echo report: E/e′ (an estimate of filling pressure) and LA size rise; PV loop: the bottom (filling) edge curves up steeply.", when: STIFF },
    ],
  },

  "myocardial-mechanics": {
    tagline: "strength adjusts beat by beat",
    site: ["lv", "rv"],
    what: "Heart muscle tunes its own strength from beat to beat, without any nerve signal. Four built-in rules set how much: to its filling, to the heart rate, to pauses and to the pressure it pumps against.",
    how: [
      "Frank–Starling: a fuller ventricle is stretched more and contracts harder, so the heart pumps out what comes in.",
      "Force–frequency (the Bowditch staircase): in a healthy heart each beat strengthens as the rate rises; a failing heart loses this, or even weakens (a negative setting).",
      "Post-pause potentiation: after a long pause, such as the gap after an early beat, the next beat is stronger.",
      "Anrep effect: when the pressure the LV pumps against rises, its strength creeps up over the following beats.",
      "The RV follows the filling, rate and pause rules too; the Anrep effect acts on the LV only.",
    ],
    affects: [
      { part: "lv", what: "contracts harder or weaker from beat to beat", why: "its strength follows its filling, the heart rate, pauses and the aortic pressure" },
      { part: "rv", what: "strength follows filling, rate and pauses the same way", why: "the same muscle rules apply to both ventricles" },
    ],
    watch: [
      "Pressure chart: after an early beat and its pause, the next beat peaks higher.",
      "Raise the heart rate: with a positive force–frequency setting LV EF rises a little; with a negative one it falls.",
      "PV loop: loops of different heights from beat to beat when the rhythm is irregular.",
    ],
  },

  "wall-mechanics": {
    tagline: "how the walls move to eject",
    site: ["lv"],
    what: "The LV can eject the same volume by moving its walls in different ways: shortening from base to apex, thickening inwards, and wringing like a towel (twist). This setting changes that mix on the drawn heart only.",
    how: [
      "Each beat the base of the LV, with the mitral valve ring, moves down towards the nearly still apex: long-axis shortening.",
      "At the same time the walls thicken and move inwards: short-axis shortening.",
      "The muscle fibres run in spirals, so the apex turns one way and the base the other: twist.",
      "Disease often reduces long-axis shortening first, while extra thickening keeps EF normal.",
      "Only the drawn motion changes here: the volumes, and so EF, stay as the circulation sets them.",
    ],
    affects: [
      { part: "lv", what: "walls move with more base descent or more thickening, and more or less twist", why: "the same ejected volume is shared differently between the directions of motion" },
    ],
    watch: [
      "The base moving down towards the apex in a long-axis cut or the A4C view.",
      "Echo report: MAPSE (how far the mitral valve ring travels) rises with a larger long-axis share.",
      "The apex rotating against the base in the PSAX views.",
    ],
  },

  "regional-wall-motion": {
    tagline: "each wall segment's motion",
    site: (s) => {
      const abnormal = Array.from({ length: 21 }, (_, i) => i + 1).filter((n) => s[`s${n}`] !== undefined && s[`s${n}`] !== "normal");
      return abnormal.length ? segs(abnormal) : ["lv", "rv"];
    },
    what: "Sets how each wall segment moves, one by one: the 17 standard LV segments that echo reports use, and 4 segments of the RV free wall. Doctors describe a weak region of wall this way.",
    how: [
      "Normal: the segment thickens and moves inwards in systole (when the heart contracts).",
      "Hypokinetic: it moves less (about half). Akinetic: it does not move. Dyskinetic: it bulges outwards while the rest squeezes in. Hyperkinetic: it moves more than normal.",
      "Each segment carries a share of its ventricle's squeeze, so weak segments lower stroke volume and EF; a dyskinetic one subtracts, because part of each beat goes into pushing it out.",
      "The healthy segments move more on screen to eject what the circulation pumps.",
      "A weak region that matches one coronary artery's territory points to a blocked artery; one that crosses territories points elsewhere.",
    ],
    affects: [
      { part: "lv", what: "pumps less for each LV segment (1–17) that moves less, a little more for a hyperkinetic one", why: "each segment carries a share of the LV's contraction" },
      { part: "rv", what: "pumps less for each abnormal free-wall segment (18–21)", why: "they carry the RV's share the same way" },
    ],
    watch: [
      "Wall motion colours: each segment shows the motion set for it.",
      "The PSAX views (four levels) and the A4C, A2C and A3C slices: the views echo uses to judge each segment.",
      "Vitals: LV EF and stroke volume.",
    ],
  },

  ischaemia: {
    tagline: "short of blood, weak for now",
    site: territoryParts,
    what: "Part of the heart muscle gets less blood than it needs, because its coronary artery (one of the arteries on the heart's surface that feed the muscle) is narrowed or in spasm. The muscle is weakened but alive, and recovers when the flow returns.",
    how: [
      "Short of oxygen, the territory the artery feeds contracts weakly (hypokinetic) or, when severe, not at all (akinetic). Its edges, shared with a neighbouring artery, are only partly affected.",
      "The starved muscle also relaxes slowly and stiffens, so the LV needs a higher pressure to fill.",
      "The healthy wall moves more to make up, but EF and stroke volume fall.",
      "The LAD feeds the front wall, the front of the septum and the apex; the circumflex the side wall; the RCA the inferior (bottom) wall and the RV.",
      "Dominance decides which artery feeds the inferior wall: the RCA in most people (right-dominant), the circumflex in left-dominant hearts.",
      { text: "The further down the artery the blockage, the smaller the territory.", when: { site: ["mid", "distal"] } },
      { text: "Blocked before its RV branches, the RCA starves part of the RV free wall too.", when: RV_BRANCHES },
    ],
    affects: [
      { part: "lv", what: "the territory weakens; EF and stroke volume fall, and filling pressure rises", why: "muscle short of oxygen can neither contract nor relax fully" },
      { part: "rv", what: "its free wall weakens", why: "the RCA's early branches feed it", when: RV_BRANCHES },
    ],
    watch: [
      "Wall motion colours: the territory turns hypokinetic or akinetic, its edges less so.",
      "The short-axis cut or the PSAX views: one part of the ring barely moves while the rest squeezes.",
      "Vitals: LV EF falls.",
      { text: "With left dominance the RCA feeds almost no LV wall, so little changes colour on the LV.", when: { artery: "rca", dominance: "left" } },
    ],
  },

  "myocardial-infarction": {
    tagline: "muscle dead in one territory",
    site: territoryParts,
    what: "A heart attack (myocardial infarction, MI): a coronary artery is blocked, usually by a clot on a cracked fatty plaque, for long enough that the muscle it feeds dies. Dead muscle never contracts again.",
    how: [
      "The territory beyond the blockage stops contracting; its edges, shared with a neighbouring artery, are partly weakened.",
      { text: "Here only the inner layer (the subendocardium, furthest from the arteries on the surface) dies; the outer wall keeps working, so the territory still moves a little.", when: { transmurality: "subendocardial" } },
      { text: "In the first days the injured muscle relaxes slowly and stiffens, so the LV needs a higher pressure to fill; EF and blood pressure fall.", when: ACUTE_MI },
      { text: "Over weeks the dead muscle becomes thin scar. A full-thickness scar can bulge outwards in systole (dyskinesis).", when: HEALED },
      { text: "The rest of the LV stretches and enlarges to keep stroke volume up (post-infarct remodelling), and the kidneys retain salt and water.", when: HEALED },
      { text: "Blocked before its RV branches, the RCA kills part of the RV free wall too.", when: RV_BRANCHES },
    ],
    affects: [
      { part: "lv", what: "the territory stops contracting; EF and stroke volume fall", why: "dead muscle cannot contract" },
      { part: "lv", what: "relaxes slowly and stiffens; filling pressure rises", why: "freshly injured muscle is swollen and slow to let go", when: ACUTE_MI },
      { part: "lv", what: "enlarges and rounds out; the scarred wall thins", why: "the surviving muscle stretches to keep stroke volume up", when: HEALED },
      { part: "rv", what: "its free wall stops contracting, so the RV pumps less", why: "the RCA's early branches feed it", when: RV_BRANCHES },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water to keep the enlarged LV filled", when: HEALED },
    ],
    watch: [
      { text: "Wall motion colours: the territory akinetic, its edges hypokinetic.", when: { transmurality: "transmural", age: "acute" } },
      { text: "Wall motion colours: the scar dyskinetic, bulging outwards in systole.", when: { transmurality: "transmural", age: "healed" } },
      { text: "Wall motion colours: the territory hypokinetic rather than still.", when: { transmurality: "subendocardial" } },
      "Vitals: LV EF falls.",
      { text: "A thinned wall in the short-axis cut, a large LV (high LV EDV) and a PV loop shifted right.", when: HEALED },
    ],
  },

  "lv-aneurysm": {
    tagline: "thin scar bulges out in systole",
    site: (s) => segs(ANEURYSM[s.site as string]?.[s.size as string] ?? APICAL),
    what: "A thin, scarred patch of LV wall, usually left by a large old infarct, that bulges outwards and moves the wrong way: out while the rest of the LV squeezes in.",
    how: [
      "A full-thickness infarct heals as thin scar with no muscle in it.",
      "In systole, rising LV pressure pushes the scar outwards (dyskinesis, or paradoxical motion).",
      "Part of each beat goes into inflating the bulge instead of out through the aortic valve, so stroke volume and EF fall.",
      "The rest of the LV stretches and enlarges to make up, and the kidneys retain salt and water.",
      "Blood pools in the still pouch, where a clot can form (see LV thrombus).",
      { text: "The apex and front wall are the usual site, after a blocked LAD.", when: { site: ["apical", "anterior"] } },
      { text: "An inferobasal aneurysm, near the base of the bottom wall, follows an RCA or circumflex infarct.", when: { site: "inferobasal" } },
    ],
    affects: [
      { part: "lv", what: "enlarges; EF and forward stroke volume fall", why: "part of every beat is lost into the bulge, and the healthy wall stretches to make up" },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water to keep the enlarged LV filled" },
    ],
    watch: [
      "The bulge in the LV wall, swelling outwards in systole (try the long-axis cut).",
      "Wall motion colours: the aneurysm dyskinetic.",
      "Vitals: low LV EF and high LV EDV; PV loop: shifted right.",
    ],
  },

  "lv-thrombus": {
    tagline: "clot over a still apex",
    site: ["lvThrombus"],
    what: "A blood clot stuck in layers to the inside of the LV apex. It forms where the wall has stopped moving (after an anterior infarct, in an aneurysm or in Takotsubo), so blood pools there.",
    how: [
      "Blood that stops moving tends to clot, especially over damaged inner lining.",
      "A still or bulging apex leaves a quiet pocket where the clot grows layer by layer.",
      "The danger is a piece breaking off and travelling out through the aorta (an embolus), most feared in the brain, where it causes a stroke.",
      "Here the clot is drawn only, and does not change the pumping: pair it with an akinetic apex.",
    ],
    affects: [
      { part: "lvThrombus", what: "a layered clot on the apex wall", why: "blood stagnates over an apex that no longer moves" },
      { part: "seg17", what: "usually akinetic or bulging beneath the clot", why: "a still apex is where clots form; set one with an infarct, aneurysm or Takotsubo" },
      { part: "bodyArteries", what: "at risk of a fragment lodging downstream (embolism)", why: "loose clot can be carried out through the aorta; the model does not simulate this" },
    ],
    watch: [
      "The clot in the LV apex: lower the wall opacity, or try the A4C or A2C view.",
      "Vitals: unchanged, as the clot is drawn only.",
    ],
  },

  takotsubo: {
    tagline: "stress stuns a band of the LV",
    site: (s) => segs(s.pattern === "midventricular" ? MID : s.pattern === "basal" ? BASAL : APICAL),
    what: "Stress cardiomyopathy (a disease of the heart muscle): a sudden shock or illness stuns a band of the LV so it stops contracting, although the coronary arteries are open. It mostly affects older women and recovers over days to weeks.",
    how: [
      "A surge of stress hormones (such as adrenaline) stuns the muscle; why one band is hit is not fully understood.",
      "The stunned band crosses the territories of several arteries, which tells it apart from an infarct.",
      { text: "Typically the apex balloons out while the base contracts hard: in systole the LV looks like a Japanese octopus pot (takotsubo), narrow-necked with a round bottom.", when: { pattern: "apical" } },
      { text: "Here the middle ring stops and bulges while the apex and base contract hard.", when: { pattern: "midventricular" } },
      { text: "Here the pattern is inverted: the base stops while the apex contracts hard.", when: { pattern: "basal" } },
      "EF falls, and the LV relaxes slowly.",
      { text: "The hard-squeezing base narrows the outflow and pulls the front mitral leaflet into it late in systole (systolic anterior motion, SAM), blocking ejection and letting the mitral valve leak.", when: LVOT },
    ],
    affects: [
      { part: "lv", what: "one band stops contracting or bulges while the rest contracts hard; EF falls and relaxation slows", why: "stress hormones stun the muscle" },
      { part: "nerves", what: "a surge of stress hormones and nerve signals", why: "the trigger: sudden emotional or physical stress" },
      { part: "lvot", what: "narrows late in systole, so a pressure gradient builds", why: "the hard-contracting base and the leaflet drawn forward block the outflow", when: LVOT },
      { part: "mitral", what: "leaks in mid to late systole", why: "the leaflet pulled into the outflow no longer meets its partner", when: LVOT },
    ],
    watch: [
      { text: "The apex ballooning in a long-axis cut or the A4C view, with a hard-squeezing base.", when: { pattern: "apical" } },
      "Wall motion colours: an akinetic or dyskinetic band that crosses coronary territories, with the rest hyperkinetic.",
      "Vitals: LV EF falls.",
      { text: "Pressure chart: LV pressure climbs above aortic late in systole; echo report: the outflow gradient.", when: LVOT },
    ],
  },

  "papillary-muscle": {
    tagline: "torn mitral anchor, sudden leak",
    site: (s) => ["mitral", ...segs(s.muscle === "anterolateral" ? [6, 12, 5] : [4, 10, 5])],
    what: "One of the two papillary muscles (finger-like muscles on the LV wall that hold the mitral leaflets shut through thin cords) is starved of blood in an infarct. It weakens (dysfunction) or tears (rupture), and the mitral valve suddenly leaks.",
    how: [
      "The papillary muscles and their cords hold the leaflets like guy ropes on a tent, so they cannot blow back into the LA in systole.",
      { text: "A weak muscle lets the leaflet edges it holds sag back into the LA: a moderate leak.", when: { severity: "dysfunction" } },
      { text: "A torn muscle lets those leaflet parts flail freely into the LA: a sudden, severe leak, usually a few days after an MI.", when: { severity: ["partial", "complete"] } },
      "The LA is still small and stiff, so the leaked blood drives its pressure up sharply and floods the lungs (pulmonary oedema).",
      "The LV empties in two directions and looks vigorous (a high EF), while the forward output to the body falls.",
      { text: "The posteromedial muscle, fed by one artery (usually the RCA), fails far more often than the anterolateral, which has two (the LAD and circumflex).", when: { muscle: "posteromedial" } },
      "The wall the muscle arises from, hit by the same infarct, moves less.",
    ],
    affects: [
      { part: "mitral", what: "leaks in systole; the leaflet parts sag or flail into the LA", why: "the muscle anchoring them is weak or torn" },
      { part: "la", what: "pressure peaks sharply each beat", why: "a small, unprepared LA receives the leaked blood" },
      { part: "lungVessels", what: "pressure rises, and fluid floods the lungs", why: "they drain into the high-pressure LA" },
      { part: "lv", what: "EF looks high while forward output falls; the wall beneath the muscle is hypokinetic", why: "part of each beat goes back into the LA, and the infarct that hit the muscle hit its wall too" },
    ],
    watch: [
      "The sagging or flailing leaflet segment.",
      "With flow jets on, a jet into the LA during systole.",
      "Pressure chart: tall waves in the LA pressure line.",
      "Vitals: a high LV EF but a low cardiac output.",
    ],
  },

  "post-mi-vsd": {
    tagline: "hole torn through dead septum",
    site: (s) => ["septum", ...segs((s.location === "basal" ? territory("rca", "mid", "right") : territory("lad", "mid", "right")).core)],
    what: "A few days after a large infarct, the dead septum (the wall between the ventricles) softens and tears, leaving a hole. Blood shunts from the high-pressure LV into the RV and floods the lungs.",
    how: [
      "In systole LV pressure is far higher than RV pressure, so blood rushes left to right through the hole.",
      "That blood goes round the lungs a second time: lung flow exceeds body flow (Qp:Qs above 1, the ratio of lung to body flow).",
      "Part of each LV beat goes backwards into the RV, so forward output to the body falls, while the RV, lungs and LA are flooded.",
      "The infarct around the hole has stopped contracting, which weakens the LV further. The bigger the hole, the bigger the shunt.",
      { text: "An anterior infarct (a blocked LAD) tears the septum near the apex.", when: { location: "apical" } },
      { text: "An inferior infarct (a blocked RCA) tears the basal septum, which is harder to repair.", when: { location: "basal" } },
    ],
    affects: [
      { part: "septum", what: "torn through", why: "dead muscle softens a few days after the infarct" },
      { part: "rv", what: "receives extra blood in systole; its pressure rises", why: "the shunt drives LV blood into it" },
      { part: "lungVessels", what: "carry far more flow; pulmonary artery pressure rises", why: "shunted blood passes through the lungs on top of the normal flow" },
      { part: "la", what: "receives the extra lung flow; its pressure rises", why: "everything that crosses the lungs returns to the LA" },
      { part: "lv", what: "the infarct territory does not contract; forward output falls", why: "the muscle is dead, and part of each beat leaks into the RV" },
    ],
    watch: [
      "With flow jets on, a jet across the septum from LV to RV in systole.",
      "Vitals: Qp:Qs above 1, and a low cardiac output.",
      "Oxygen colours: oxygen-rich blood brightens the RV and pulmonary artery.",
      "Wall motion colours: the infarcted territory akinetic.",
    ],
  },
};
