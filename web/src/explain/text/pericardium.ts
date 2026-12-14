import type { Explanation } from "../types";

const TAMPONADE = { kind: "tamponade" } as const;

export const PERICARDIUM: Record<string, Explanation> = {
  "pericardial-effusion": {
    tagline: "fluid in the sac around the heart",
    site: ["pericardium"],
    what: "Fluid collects in the pericardium, the thin sac around the heart. Gathered slowly, the sac stretches and copes; gathered fast, even a cupful squeezes the heart so it cannot fill (tamponade).",
    how: [
      "The sac is fairly stiff, so how fast the fluid comes matters more than how much.",
      { text: "Collected over weeks, the sac stretches to hold up to a litre at low pressure, and the heart barely notices.", when: { kind: ["large", "small"] } },
      { text: "Collected fast, 200–300 mL fills the sac; its pressure rises until it matches the pressure inside the heart in diastole (when it relaxes and fills).", when: TAMPONADE },
      { text: "The heart can only fill as far as the sac allows: the ventricles stay small, each beat ejects less, and the pressure reflex speeds the heart to hold blood pressure.", when: TAMPONADE },
      { text: "Both ventricles now share a fixed space. Breathing in draws more blood into the right heart, which pushes the septum left and squeezes the LV, so blood pressure drops with every breath in (pulsus paradoxus, over 10 mmHg).", when: TAMPONADE },
      { text: "Over hours the kidneys hold on to salt and water, raising venous pressure to push blood into the squeezed heart.", when: TAMPONADE },
    ],
    affects: [
      { part: "rv", what: "underfilled; squeezed first", why: "its filling pressure is the lowest, so the sac's pressure overcomes it first", when: TAMPONADE },
      { part: "lv", what: "underfilled, so stroke volume and cardiac output fall", why: "the tight sac leaves no room to fill", when: TAMPONADE },
      { part: "la", what: "pressure rises to match the sac's", why: "blood backs up behind the squeezed LV", when: TAMPONADE },
      { part: "lungs", what: "each breath swings the pressure around the heart (deeper breaths in tamponade)", why: "breathing in pulls blood into the right heart; in a tight sac the left heart pays for it" },
      { part: "nerves", what: "the pressure reflex (baroreflex) speeds the heart and tightens the vessels when blood pressure falls", why: "a squeezed heart pumps less each beat" },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water over the hours tamponade takes to develop", when: TAMPONADE },
      { part: "veins", what: "venous pressure rises (a full neck vein)", why: "blood backs up behind the squeezed heart, and the veins hold part of the retained fluid", when: TAMPONADE },
    ],
    watch: [
      "The fluid layer drawn between the heart and its sac.",
      { text: "Anatomical colours: the fluid shows dark red when it is blood.", when: { fluid: "blood" } },
      { text: "Vitals: pericardial pressure, pulsus paradoxus and a faster heart rate; the volume chart shows small LV and RV volumes.", when: TAMPONADE },
      "ECG strip: smaller QRS complexes; above about 400 mL they alternate in height from beat to beat.",
    ],
  },

  "constrictive-pericarditis": {
    tagline: "a stiff shell around the heart",
    site: ["pericardium"],
    what: "The pericardium has scarred into a thick, stiff shell (sometimes calcified), after infection, heart surgery or radiotherapy. The shell sets a hard limit on how full the heart can get.",
    how: [
      "Early in diastole the ventricles fill fast, until they hit the shell; then filling stops abruptly (dip-and-plateau).",
      "Because the shell fixes the total space, the diastolic pressures in all four chambers rise and come close together.",
      "The shell also keeps breathing's pressure swings away from the heart. Breathing in still lowers the pressure in the lung veins, so less blood flows into the left heart and mitral inflow falls on each breath in.",
      "The right heart cannot take up the extra blood a breath in brings, so venous pressure rises on inspiration instead of falling (Kussmaul's sign).",
      "The kidneys retain salt and water to force blood in against the shell, which swells the veins, liver and ankles.",
      { text: "A thicker, tighter shell raises every filling pressure further.", when: { severity: "severe" } },
    ],
    affects: [
      { part: "lv", what: "fills abruptly early, then stops; diastolic pressure is high", why: "the shell will not let it grow past a fixed size" },
      { part: "rv", what: "the same dip-and-plateau filling, at a pressure close to the LV's", why: "both ventricles share the shell's fixed space" },
      { part: "la", what: "pressure rises", why: "blood backs up behind the restricted LV" },
      { part: "ra", what: "pressure rises, and rises further on breathing in", why: "blood backs up behind the restricted RV" },
      { part: "lungs", what: "breathing is laboured, but its pressure swings no longer reach the heart", why: "the stiff shell insulates the heart from the chest" },
      { part: "nerves", what: "the pressure reflex speeds the heart and tightens the vessels when blood pressure falls", why: "the restricted heart pumps a smaller stroke" },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water to keep the heart filling against the shell" },
      { part: "veins", what: "venous pressure rises (a full neck vein, swollen liver and ankles)", why: "they drain into the high-pressure RA and hold much of the retained fluid" },
    ],
    watch: [
      "The thickened sac, a firm grey shell in anatomical colours.",
      "Pressure chart: in diastole the LV line dips, then rises to a high, flat plateau.",
      "Echo report: a short mitral DT (deceleration time), because early filling stops abruptly.",
      "Vitals: high LA pressure and the pericardial pressure tile.",
    ],
  },

  "pericardial-thickening": {
    tagline: "thick but not tight",
    site: ["pericardium"],
    what: "The pericardium is thicker than normal, scarred by earlier inflammation (pericarditis), heart surgery or radiotherapy, but still loose around the heart.",
    how: [
      "Scar tissue builds up in the sac and thickens it.",
      "As long as the sac stays loose, the heart fills normally: here it is drawn only, with no change to pressures or flow.",
      "If the scar shrinks and stiffens the sac, it becomes constrictive pericarditis (a separate condition here).",
    ],
    affects: [
      { part: "pericardium", what: "thicker and firmer, but still slack", why: "scar tissue laid down after inflammation, surgery or radiation" },
    ],
    watch: [
      "The thickened sac around the heart, firm grey in anatomical colours (try a short-axis cut).",
      "Vitals and charts stay normal: compare with constrictive pericarditis.",
    ],
  },

  "free-wall-rupture": {
    tagline: "torn LV wall bleeds into the sac",
    site: ["seg5", "seg6", "seg11", "seg12", "seg16", "pericardium"],
    what: "Days after a heart attack, the dead muscle of the LV's side (lateral) wall tears, and blood leaks into the pericardial sac. Most ruptures are fatal within minutes; this is the kind that seals or oozes slowly.",
    how: [
      "A heart attack (infarct: muscle dies when its artery blocks) leaves the lateral wall soft and weak for several days.",
      "Under LV pressure the soft wall tears through, and blood escapes into the sac.",
      "The sac cannot stretch quickly, so even 200–300 mL of blood raises its pressure: tamponade, squeezing the heart so it cannot fill.",
      "Blood pressure falls, the pressure reflex speeds the heart, and blood pressure drops with every breath in (pulsus paradoxus).",
    ],
    affects: [
      { part: "lv", what: "the lateral wall (segments 5, 6, 11, 12 and 16) no longer contracts, and the LV fills less", why: "the wall muscle is dead, and blood in the sac squeezes the chamber" },
      { part: "rv", what: "underfilled", why: "its low filling pressure is overcome first by the sac's pressure" },
      { part: "aorta", what: "blood pressure falls", why: "the squeezed heart ejects a smaller stroke" },
      { part: "lungs", what: "each breath swings the pressure around the heart; breaths are deeper", why: "breathing in pulls blood into the right heart, and in a tight sac the left heart pays for it" },
      { part: "nerves", what: "the pressure reflex speeds the heart and tightens the vessels", why: "to hold blood pressure as output falls" },
    ],
    watch: [
      "Wall motion colours: the lateral wall akinetic (not moving).",
      "Anatomical colours: a dark red layer of blood in the sac.",
      "Vitals: low blood pressure, a fast heart rate, pulsus paradoxus and pericardial pressure.",
    ],
  },
};
