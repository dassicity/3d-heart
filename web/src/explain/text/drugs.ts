import type { Explanation } from "../types";

const HIGH = { dose: "high" } as const;

export const DRUGS: Record<string, Explanation> = {
  "beta-blocker": {
    tagline: "slows and calms the heart",
    site: ["sinusNode", "avNode", "lv", "rv"],
    what: "A β-blocker (such as bisoprolol or metoprolol) blocks the heart's β₁ receptors, the switches through which adrenaline and the 'fight or flight' (sympathetic) nerves make the heart beat faster and harder.",
    how: [
      "The sinus node, the heart's pacemaker, fires more slowly, so the heart rate falls.",
      "The AV node passes each signal on more slowly: the PR interval lengthens, and in atrial fibrillation fewer impulses get through (rate control).",
      "The heart muscle contracts a little less forcefully and uses less oxygen. Each slower beat has longer to fill, so stroke volume holds up; cardiac output and blood pressure fall with the rate.",
      "Stress and exercise can no longer push the rate and force up as much. The blood vessels keep responding: only the heart's receptors are blocked.",
      { text: "A high dose slows the rate further, and the PR can pass 200 ms (first-degree AV block: every signal is delayed, none is dropped).", when: HIGH },
    ],
    affects: [
      { part: "sinusNode", what: "fires more slowly; the heart rate falls", why: "its β₁ receptors no longer feel the background push of adrenaline" },
      { part: "avNode", what: "conducts more slowly; the PR interval lengthens", why: "the same β₁ block slows the signal through the node" },
      { part: "lv", what: "contracts a little less forcefully", why: "less β₁ stimulation lets less calcium into the muscle each beat" },
      { part: "rv", what: "contracts a little less forcefully", why: "as for the LV" },
      { part: "nerves", what: "sympathetic signals have much less effect on the heart", why: "the receptors they act through are blocked" },
    ],
    watch: [
      "Vitals: the heart rate falls and the PR in the QRS · PR tile lengthens.",
      "ECG strip: beats further apart, with a longer gap between each P wave and its QRS.",
      "Add Exercise: the heart rate climbs far less than without the drug.",
      "With atrial fibrillation on, the irregular rate slows.",
    ],
  },

  inotrope: {
    tagline: "makes the heart pump harder",
    site: ["lv", "rv"],
    what: "Dobutamine, given by drip in hospital, stimulates the heart's β₁ receptors, the switches adrenaline uses to make the heart beat harder. It supports a failing heart, or stresses a heart during a test.",
    how: [
      "Both ventricles contract more forcefully and empty further each beat: the ESV (the volume left at the end of the beat) falls, and EF and stroke volume rise.",
      "The sinus node also speeds up a little, so the heart rate rises somewhat.",
      "It relaxes the body's small arteries slightly (through β₂ receptors), so the LV pumps against a little less resistance.",
      "More blood per beat at a faster rate: cardiac output rises. Blood pressure rises less, because the arteries have widened.",
      { text: "A high dose drives the rate and force higher, and makes the heart use more oxygen.", when: HIGH },
    ],
    affects: [
      { part: "lv", what: "contracts harder and empties further; EF rises", why: "β₁ stimulation lets more calcium into the muscle each beat" },
      { part: "rv", what: "contracts harder", why: "the same β₁ effect" },
      { part: "sinusNode", what: "fires a little faster", why: "it has β₁ receptors too" },
      { part: "bodyArteries", what: "widen slightly; resistance falls", why: "a small β₂ effect relaxes the muscle in their walls" },
    ],
    watch: [
      "Vitals: LV EF, stroke volume and cardiac output rise; the heart rate rises a little.",
      "Volume chart: the LV empties further each beat.",
      "PV loop: wider, with its left edge (end-systole) moved to smaller volumes.",
    ],
  },

  vasodilator: {
    tagline: "widens veins, unloads the heart",
    site: ["veins", "bodyArteries"],
    what: "A nitrate (such as glyceryl trinitrate, GTN) releases nitric oxide, which relaxes the muscle in blood-vessel walls. It widens the veins most and the arteries less.",
    how: [
      "Wider veins hold more blood, so less returns to the heart: preload (the filling before each beat) falls.",
      "The heart fills less, so it is smaller and its filling pressures fall. This eases congestion in the lungs.",
      "The body's arteries widen a little, so resistance and blood pressure fall; the lung vessels relax too.",
      "A smaller heart pumping against lower pressure needs less oxygen: this is why GTN relieves angina (chest pain from short blood supply).",
    ],
    affects: [
      { part: "veins", what: "widen and hold more blood", why: "nitric oxide relaxes their walls; they are the drug's main target" },
      { part: "bodyArteries", what: "widen; resistance and blood pressure fall", why: "the same relaxation, weaker in arteries" },
      { part: "lungVessels", what: "resistance and pressure fall a little", why: "their walls relax too, and less blood backs up from the LA" },
      { part: "lv", what: "fills less and is smaller; end-diastolic pressure falls", why: "less blood returns from the veins" },
      { part: "la", what: "pressure falls", why: "it empties into an LV that fills at lower pressure" },
    ],
    watch: [
      "Vitals: LV EDV and LA pressure fall, and so does blood pressure.",
      "Volume chart: smaller LV and RV.",
      "PV loop: moves left, to smaller volumes, and lower.",
      "Pressure colours: the chambers and pulmonary artery run cooler.",
    ],
  },

  vasopressor: {
    tagline: "tightens vessels, raises pressure",
    site: ["bodyArteries", "veins"],
    what: "Noradrenaline, given by drip in intensive care, stimulates α₁ receptors in blood-vessel walls, which squeeze the vessels narrower; it has a mild β₁ effect on the heart too. It raises a dangerously low blood pressure, as in septic shock.",
    how: [
      "The body's small arteries narrow, so resistance rises and blood pressure climbs.",
      "The veins tighten too, pushing stored blood back towards the heart: preload rises and the heart fills more.",
      "The ventricles contract a little harder (the β₁ effect).",
      "The LV must eject against the higher pressure (afterload), so it empties less fully: the gain is in pressure, while cardiac output changes little.",
      "In the model the heart rate stays put unless the Baroreflex is on; then the high pressure slows it.",
    ],
    affects: [
      { part: "bodyArteries", what: "narrow; resistance and blood pressure rise", why: "α₁ stimulation contracts the muscle in their walls" },
      { part: "veins", what: "tighten and give up stored blood", why: "the same α₁ effect on the vein walls" },
      { part: "lv", what: "fills more and pumps against higher pressure; contracts a little harder", why: "more blood returns, the narrowed arteries raise the pressure beyond it, and a mild β₁ effect" },
      { part: "rv", what: "contracts a little harder", why: "the same β₁ effect" },
    ],
    watch: [
      "Vitals: blood pressure rises; cardiac output barely changes.",
      "Pressure chart: the LV and aortic peaks climb.",
      "PV loop: taller, and shifted to larger volumes.",
      "Pressure colours: the LV and aorta run hot.",
    ],
  },

  diuretic: {
    tagline: "removes salt and water",
    site: ["blood"],
    what: "A diuretic (such as furosemide) makes the kidneys pass more salt, and water follows it into the urine. Blood volume falls, so a congested heart and lungs are relieved.",
    how: [
      "The kidneys pass extra salt and water, and the circulating blood volume falls.",
      "The veins tighten and give up some of their stored blood, so filling falls by less than the volume lost.",
      "Less blood returns to the heart, so it fills less: preload and filling pressures fall.",
      "Lower LA pressure means less fluid backs up into the lungs: this is why diuretics ease breathlessness and swollen ankles in heart failure.",
      "A healthy heart is not overfilled, so here stroke volume, cardiac output and blood pressure fall too.",
    ],
    affects: [
      { part: "blood", what: "circulating volume falls", why: "the kidneys pass the extra salt and water as urine" },
      { part: "veins", what: "tighten and give up some stored blood", why: "they hold the body's reserve of blood and release it when volume falls" },
      { part: "lv", what: "fills less; end-diastolic volume and pressure fall", why: "less blood returns to the heart" },
      { part: "la", what: "pressure falls", why: "it empties into an LV that fills at lower pressure" },
      { part: "lungVessels", what: "less congested", why: "less pressure backs up from the LA" },
    ],
    watch: [
      "Vitals: LV EDV and LA pressure fall.",
      "Volume chart: smaller LV and RV.",
      "PV loop: shifts left, to smaller volumes.",
      "Combine it with a condition that congests the lungs (mitral stenosis, a weak LV): LA pressure comes down.",
    ],
  },

  "calcium-channel-blocker": {
    tagline: "slows the nodes, relaxes arteries",
    site: ["sinusNode", "avNode"],
    what: "Verapamil blocks the channels that let calcium into heart and artery muscle cells. The sinus and AV nodes need that calcium to fire and conduct, so they slow down most.",
    how: [
      "The sinus node fires more slowly, so the heart rate falls.",
      "The AV node passes signals more slowly: the PR interval lengthens, and in atrial fibrillation fewer impulses get through (rate control).",
      "Less calcium enters the heart muscle each beat, so it contracts less forcefully; the slower rate gives it longer to fill, so stroke volume holds up.",
      "Less calcium enters the muscle of the artery walls, so they relax: resistance and blood pressure fall.",
      { text: "A high dose pushes the PR well past 200 ms (first-degree AV block: every signal delayed, none dropped).", when: HIGH },
    ],
    affects: [
      { part: "sinusNode", what: "fires more slowly; the heart rate falls", why: "its firing depends on calcium flowing in" },
      { part: "avNode", what: "conducts more slowly; the PR interval lengthens", why: "the signal crosses it on calcium currents, which the drug blocks" },
      { part: "lv", what: "contracts less forcefully", why: "less calcium enters the muscle to trigger contraction" },
      { part: "rv", what: "contracts less forcefully", why: "as for the LV" },
      { part: "bodyArteries", what: "widen; resistance falls", why: "their muscle also needs calcium to contract" },
    ],
    watch: [
      "Vitals: the heart rate falls, the PR lengthens and blood pressure drops.",
      "ECG strip: a longer gap between each P wave and its QRS.",
      "With atrial fibrillation on, the irregular rate slows.",
    ],
  },

  digoxin: {
    tagline: "slows the AV node, adds a little force",
    site: ["avNode"],
    what: "Digoxin, first taken from the foxglove plant, slows conduction through the AV node and gives a small boost to contraction. It is used mainly to slow the heart in atrial fibrillation.",
    how: [
      "It blocks the sodium pump in heart muscle cells. Sodium builds up inside, which keeps more calcium in the cell, so each beat is a little stronger.",
      "It also strengthens the vagus nerve's effect (the 'rest' nerve), which slows the AV node and, a little, the sinus node.",
      "Signals cross the AV node more slowly: the PR interval lengthens, and in atrial fibrillation fewer impulses reach the ventricles.",
      { text: "A high dose slows the AV node further. In life too much digoxin also causes dangerous rhythms, which the model does not produce.", when: HIGH },
    ],
    affects: [
      { part: "avNode", what: "conducts more slowly; the PR interval lengthens", why: "the drug's direct effect plus the extra vagal tone" },
      { part: "nerves", what: "vagal ('rest') tone rises", why: "digoxin heightens the vagus nerve's effect on the heart" },
      { part: "lv", what: "contracts slightly harder", why: "the blocked sodium pump leaves more calcium in each muscle cell" },
      { part: "rv", what: "contracts slightly harder", why: "as for the LV" },
      { part: "sinusNode", what: "fires slightly more slowly", why: "the extra vagal tone reaches it too" },
      { part: "bodyArteries", what: "relax very slightly", why: "vagal tone eases vessel tone a little; the effect is small" },
    ],
    watch: [
      "Vitals: the PR lengthens and the heart rate falls slightly.",
      "ECG strip: a longer gap between each P wave and its QRS.",
      "With atrial fibrillation on, the irregular rate slows.",
    ],
  },
};
