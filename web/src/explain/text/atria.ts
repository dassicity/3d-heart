import type { Explanation } from "../types";
import type { PartKey } from "../parts";
import type { Settings } from "../../variabilities/types";

const LEFT = { atrium: ["la", "both"] } as const;
const RIGHT = { atrium: ["ra", "both"] } as const;
const which = (s: Settings): PartKey[] => (s.atrium === "both" ? ["la", "ra"] : s.atrium === "ra" ? ["ra"] : ["la"]);

export const ATRIA: Record<string, Explanation> = {
  "atrial-size": {
    tagline: "a bigger (or smaller) atrium",
    site: which,
    what: "Sets an atrium's size directly. A large atrium is the mark of years of high pressure or extra volume (mitral valve disease, a stiff LV, atrial fibrillation); the LA is normally under about 40 mm across.",
    how: [
      "A larger atrium holds more blood at the same pressure, like a bigger balloon.",
      "It grows over months to years, and the kidneys retain the fluid that fills it, so the rest of the circulation keeps its blood.",
      "In life a stretched atrium is prone to atrial fibrillation; this setting changes the size alone.",
      "A negative change makes the atrium smaller.",
    ],
    affects: [
      { part: "la", what: "holds more blood at the same pressure", why: "its resting (unstretched) volume is larger", when: LEFT },
      { part: "ra", what: "holds more blood at the same pressure", why: "its resting (unstretched) volume is larger", when: RIGHT },
      { part: "blood", what: "circulating volume increases by the same amount", why: "the kidneys retain salt and water over the months the atrium grows, filling the extra space" },
    ],
    watch: [
      "Side colours or the A4C view: the size of the atrium.",
      { text: "Echo report: a larger LA diameter, while LA pressure stays about the same.", when: LEFT },
      { text: "Volume chart: the LA line sits higher.", when: LEFT },
    ],
  },

  "atrial-contractility": {
    tagline: "strength of the atrial kick",
    site: which,
    what: "How hard the atria squeeze at the end of diastole: the atrial kick, which tops up the ventricles just before they contract. Scarring, a stretched atrium or recent atrial fibrillation weaken it; a stiff ventricle that needs extra filling makes it work harder.",
    how: [
      "Most filling happens passively, early in diastole; the atrial kick adds the last part (about a fifth at rest).",
      "A weak atrium adds less, so the ventricle starts its beat slightly emptier and ejects a little less.",
      "On Doppler the late filling wave (A) shrinks while the early wave (E) does not, so the E/A ratio rises.",
      "Above 100 %, the atrium squeezes harder and the A wave grows.",
    ],
    affects: [
      { part: "la", what: "contracts more weakly (or strongly) than normal", why: "its muscle strength is set here", when: LEFT },
      { part: "lv", what: "gets a smaller top-up at the end of diastole", why: "the LA pushes less blood in before the beat", when: LEFT },
      { part: "ra", what: "contracts more weakly (or strongly) than normal", why: "its muscle strength is set here", when: RIGHT },
      { part: "rv", what: "gets a smaller top-up at the end of diastole", why: "the RA pushes less blood in before the beat", when: RIGHT },
    ],
    watch: [
      { text: "Vitals: mitral E/A rises as the A wave shrinks.", when: LEFT },
      { text: "Echo report: the mitral A velocity falls.", when: LEFT },
      { text: "Volume chart: the late rise in LV volume just before each beat flattens.", when: LEFT },
      { text: "Volume chart: the late rise in RV volume just before each beat flattens.", when: { atrium: "ra" } },
    ],
  },

  "atrial-compliance": {
    tagline: "stiff atrium, high pressure",
    site: which,
    what: "The atrial wall is stiff (non-compliant), so the atrium resists stretching as it fills. Scarring, ageing, or extensive ablation for atrial fibrillation (burning tissue to stop the arrhythmia) cause it.",
    how: [
      "The atrium fills mostly in systole, while the closed valve below it holds the blood in.",
      "A stiff wall stretches little, so pressure climbs steeply as it fills: a tall v-wave (the pressure peak just before the valve opens).",
      "It holds less blood at any given pressure; the cost is pressure, which backs up into the veins behind it.",
      "A value below 1 makes the atrium more stretchy than normal.",
    ],
    affects: [
      { part: "la", what: "pressure rises, with a tall peak each beat", why: "its stiff wall resists the filling in systole", when: LEFT },
      { part: "pulmonaryVeins", what: "pressure rises", why: "they drain into the stiff LA, so the lungs can become congested", when: LEFT },
      { part: "ra", what: "pressure rises, with a tall peak each beat", why: "its stiff wall resists the filling in systole", when: RIGHT },
      { part: "cavae", what: "venous pressure rises", why: "they drain into the stiff RA", when: RIGHT },
    ],
    watch: [
      { text: "Pressure chart: tall peaks in the LA line late in systole.", when: LEFT },
      { text: "Vitals: LA pressure rises, although the LA is not enlarged.", when: LEFT },
      { text: "Pressure colours: the RA runs warmer than normal.", when: { atrium: "ra" } },
    ],
  },

  "atrial-fibrosis": {
    tagline: "scarred, stiff, weak atria",
    site: ["la", "ra"],
    what: "Fibrosis (scar tissue) replaces healthy muscle in both atria: a disease of the atrial muscle (atrial myopathy) that comes with age, high blood pressure and long-standing valve disease. It is the ground in which atrial fibrillation takes root.",
    how: [
      "Scarred atria stretch less, so they fill at higher pressure.",
      "They also squeeze weakly, so the atrial kick that tops up the ventricles shrinks.",
      "Scar breaks up the electrical wave, which favours atrial fibrillation; this setting changes the mechanics only, so add atrial fibrillation to see the rhythm.",
    ],
    affects: [
      { part: "la", what: "stiffer and weaker: pressure rises and the kick shrinks", why: "scar resists stretch and cannot contract" },
      { part: "ra", what: "stiffer and weaker", why: "as for the LA" },
      { part: "lv", what: "gets a smaller top-up at the end of diastole", why: "the weak LA pushes less blood in" },
    ],
    watch: [
      "Vitals: mitral E/A rises as the A wave shrinks.",
      "Echo report: a smaller mitral A velocity.",
    ],
  },

  "cardioversion-stunning": {
    tagline: "beats electrically, barely squeezes",
    site: ["la", "ra"],
    what: "After cardioversion (an electric shock or a drug that restores normal rhythm from atrial fibrillation), the atria are back in sinus rhythm electrically but barely contract for days to weeks.",
    how: [
      "Each beat starts normally in the sinus node and spreads over the atria, so the ECG shows P waves again.",
      "But the atrial muscle, worn by the fibrillation, hardly squeezes: there is almost no atrial kick.",
      "Blood still moves slowly in the near-still atria, so clots can form; this is why blood thinners continue for weeks after cardioversion.",
      "The atria recover over days to weeks; the longer the fibrillation lasted, the slower.",
    ],
    affects: [
      { part: "la", what: "contracts at about a tenth of normal strength", why: "its muscle is stunned after the fibrillation" },
      { part: "ra", what: "contracts at about a tenth of normal strength", why: "as for the LA" },
      { part: "lv", what: "gets almost no top-up at the end of diastole", why: "the LA barely pushes" },
      { part: "laAppendage", what: "blood pools and can clot", why: "the stunned atrium barely squeezes it empty" },
    ],
    watch: [
      "ECG strip: a P wave before every QRS (sinus rhythm).",
      "Activation colours: the atria flash with each beat, yet barely move.",
      "Vitals: mitral E/A very high, or showing no A wave at all.",
    ],
  },

  "la-appendage-thrombus": {
    tagline: "clot in the LA appendage",
    site: ["laThrombus"],
    what: "A blood clot in the LA appendage, a small blind pouch off the LA where blood moves slowest, especially in atrial fibrillation or mitral stenosis.",
    how: [
      "When the atrium quivers or stretches instead of squeezing, blood in the appendage barely moves.",
      "Still blood clots, and the clot grows on the appendage wall.",
      "A piece can break off, travel out through the LV and aorta, and block an artery; in the brain, that is a stroke. Blood thinners prevent this.",
      "In the simulator the clot is drawn only: it does not change pressures or flow.",
    ],
    affects: [
      { part: "laAppendage", what: "holds the clot", why: "blood pools in it when the atrium does not empty it" },
      { part: "bodyArteries", what: "at risk of blockage by a loose piece (a stroke, or a cold limb)", why: "fragments of the clot travel out with the blood" },
    ],
    watch: [
      "Lower the wall opacity, or use the A2C view, to see the clot in the appendage.",
      "Vitals stay normal: the clot is drawn only.",
    ],
  },

  "la-myxoma": {
    tagline: "tumour plugs the mitral valve",
    site: ["myxoma"],
    what: "A myxoma is a soft, jelly-like tumour, almost always benign (not cancer), on a stalk from the wall between the atria. It is the commonest tumour that starts in the heart, and it usually sits in the LA.",
    how: [
      "In systole the tumour swings back into the LA; in diastole it drops into the mitral valve opening.",
      "There it partly blocks the LV's filling, much like mitral stenosis: LA pressure rises to push blood around it.",
      "The bigger the tumour, the more it blocks; a fast heart leaves less time to fill and raises the gradient across the valve.",
      "Symptoms can come and go with posture, as the tumour shifts.",
    ],
    affects: [
      { part: "mitral", what: "its opening is partly blocked in diastole", why: "the tumour drops into it" },
      { part: "la", what: "pressure rises", why: "it must push blood past the tumour" },
      { part: "lv", what: "fills less", why: "the tumour obstructs the inflow" },
      { part: "pulmonaryVeins", what: "pressure rises", why: "they drain into the high-pressure LA" },
    ],
    watch: [
      "The tumour swinging into the mitral valve in diastole (try the A4C view).",
      "Pressure chart: LA pressure stays above LV pressure through diastole.",
      "Echo report: a mitral mean gradient, as in mitral stenosis.",
      "Raise the heart rate: LA pressure climbs.",
    ],
  },

  "interatrial-septal-aneurysm": {
    tagline: "floppy wall between the atria",
    site: ["atrialSeptum"],
    what: "The thin part of the wall between the atria (the atrial septum) is loose and baggy, so it billows from side to side. It often comes with a PFO (patent foramen ovale), a flap-like opening between the atria left over from before birth.",
    how: [
      "The septum bulges toward whichever atrium has the lower pressure, and swings as that difference shifts.",
      "On its own it changes nothing in the blood flow and causes no symptoms.",
      "Its folds, and a PFO beside it, can let small clots reach the left heart and the brain, so it is looked for after an unexplained stroke.",
      "In the simulator it is drawn only.",
    ],
    affects: [
      { part: "atrialSeptum", what: "bulges and swings between the atria", why: "its loose tissue moves with the pressure difference across it" },
    ],
    watch: [
      "Lower the wall opacity, or use the A4C view, to see the septum bulge between the atria.",
      "Raise the RA pressure (for example with pulmonary hypertension) and it swings toward the LA.",
    ],
  },
};
