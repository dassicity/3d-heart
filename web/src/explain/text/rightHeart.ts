import type { Explanation } from "../types";

const WEAK = { severity: ["mild", "moderate", "severe"] } as const;
const CHRONIC_WEAK = { course: "chronic", severity: ["mild", "moderate", "severe"] } as const;
const ACUTE_WEAK = { course: "acute", severity: ["mild", "moderate", "severe"] } as const;
const FAILING = { severity: ["moderate", "severe"] } as const;
const INFERIOR = { extent: "inferior" } as const;

export const RIGHT_HEART: Record<string, Explanation> = {
  "rv-function": {
    tagline: "how hard the RV squeezes",
    site: ["rv"],
    what: "The RV, the thin-walled pump that sends blood through the lungs, squeezes more weakly than normal (after a heart attack, in a disease of the heart muscle, or worn out by high lung pressure), or, when hyperdynamic, more strongly.",
    how: [
      "How hard the RV squeezes sets how much of its blood it ejects each beat (its EF).",
      { text: "A weak RV ejects a smaller share of its blood, so it empties less.", when: WEAK },
      { text: "Less blood goes through the lungs, so the LV receives less and the output to the body falls; blood backs up into the RA and the body's veins.", when: WEAK },
      { text: "Over months the RV stretches to keep its stroke volume up, the stretched tricuspid ring stops sealing (a functional leak), and the kidneys retain salt and water: swollen ankles and a full liver.", when: CHRONIC_WEAK },
      { text: "Suddenly, the RV has no time to stretch: it simply pumps less.", when: ACUTE_WEAK },
      { text: "A hyperdynamic RV empties more completely, but changes little on its own: the RV can only pump what returns to it.", when: { severity: "hyperdynamic" } },
    ],
    affects: [
      { part: "rv", what: "empties less each beat; its EF falls", why: "the muscle squeezes weakly", when: WEAK },
      { part: "rv", what: "empties more completely", why: "the muscle squeezes harder", when: { severity: "hyperdynamic" } },
      { part: "rv", what: "enlarges", why: "it stretches to keep its stroke volume up", when: CHRONIC_WEAK },
      { part: "tricuspid", what: "leaks in systole", why: "the enlarged RV stretches the valve ring so the leaflets no longer meet", when: CHRONIC_WEAK },
      { part: "lv", what: "underfilled, so it ejects less", why: "less blood comes through the lungs", when: WEAK },
      { part: "veins", what: "hold more blood; venous pressure rises", why: "the retained fluid collects behind the weak RV", when: CHRONIC_WEAK },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water in response to the low output", when: CHRONIC_WEAK },
    ],
    watch: [
      "Volume chart: how far the RV line swings between full and empty each beat.",
      "Echo report: TAPSE (how far the tricuspid ring moves toward the apex each beat; normal is over about 17 mm).",
      { text: "A large RV, and with flow jets on, a jet into the RA during systole.", when: CHRONIC_WEAK },
    ],
  },

  "rv-geometry": {
    tagline: "RV wall thickness and size",
    site: ["rv"],
    what: "Sets the RV's wall thickness and cavity size directly: a thicker wall (hypertrophy), as after years of pumping against high lung pressure, or a bigger cavity (dilation), as from a long-standing volume load or a failing RV.",
    how: [
      "A thicker wall is stronger but stiffer: the RV squeezes harder, but needs more pressure to fill.",
      "A bigger cavity holds more blood at the same pressure, so the RV fills to a larger volume and ejects a smaller share of it.",
      "This setting changes the RV alone; the conditions that cause these changes, such as pulmonary hypertension, bring their own loads.",
    ],
    affects: [
      { part: "rv", what: "thicker wall: contracts more strongly but fills less easily", why: "more muscle adds force, and more tissue resists stretch" },
      { part: "rv", what: "larger cavity: bigger volumes and a lower EF", why: "more blood sits in it at the same filling pressure" },
    ],
    watch: [
      "The RV free wall in the short-axis cut or PSAX: its thickness and the size of the cavity.",
      "Volume chart: the RV line sits higher when the cavity is larger.",
    ],
  },

  "rv-stiffness": {
    tagline: "stiff RV fills at high pressure",
    site: ["rv"],
    what: "The RV's wall is stiff, so it resists filling in diastole (when the heart relaxes and fills). Thickened muscle, scarring and infiltrating diseases such as amyloidosis cause it: restrictive RV physiology.",
    how: [
      "Each millilitre of filling needs more pressure, so the RV's pressure late in diastole rises.",
      "The RA must push harder to fill it, so RA pressure rises, and the body's veins back up behind it.",
      "The kidneys retain salt and water, raising venous pressure enough to keep the stiff RV filled.",
    ],
    affects: [
      { part: "rv", what: "fills at higher pressure; its pressure late in diastole rises", why: "its stiff wall resists stretch" },
      { part: "ra", what: "pressure rises", why: "it must push blood into the stiff RV" },
      { part: "veins", what: "hold more blood; venous pressure rises (the neck veins fill higher: a raised JVP)", why: "the retained fluid collects behind the high-pressure RA" },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water to keep the stiff RV filled" },
    ],
    watch: [
      "Pressure colours: the RA and venae cavae run warmer than normal.",
      "Volume chart: the RV fills to a smaller volume, even at the higher pressure.",
    ],
  },

  "pulmonary-vascular-resistance": {
    tagline: "resistance of the lung vessels",
    site: ["lungVessels"],
    what: "How hard it is to push blood through the small lung arteries, measured in Wood units (normal is under 2; over 3 is pulmonary hypertension). It is the load the RV pumps against, its afterload.",
    how: [
      "Higher resistance means the RV must build more pressure to push the same flow through the lungs.",
      "Pressure rises in the pulmonary artery and RV, but not beyond the narrowed vessels in the LA: this is pre-capillary pulmonary hypertension.",
      "High RV pressure pushes the septum toward the LV; at high values the RV can no longer keep the flow up, so the LV is underfilled and output falls.",
      "This setting changes the resistance alone; the RV thickening of long-standing disease comes with pulmonary arterial hypertension.",
    ],
    affects: [
      { part: "pulmonaryArtery", what: "pressure rises", why: "blood backs up in front of the narrowed small arteries" },
      { part: "rv", what: "systolic pressure rises (a high RVSP)", why: "it pushes against the higher resistance" },
      { part: "septum", what: "flattens toward the LV", why: "RV pressure rises closer to LV pressure" },
      { part: "lv", what: "underfilled at high resistance, so it ejects less", why: "less blood gets through the lungs" },
    ],
    watch: [
      "Vitals: RVSP rises with the resistance while LA pressure stays normal or low.",
      "Echo report: the TR velocity rises (the leak jet speeds up as RV pressure rises).",
      "Short-axis cut or PSAX: at high values the septum flattens into a D-shape.",
    ],
  },

  "pa-compliance": {
    tagline: "stiff pulmonary artery",
    site: ["pulmonaryArtery"],
    what: "The pulmonary artery and its large branches are stiffer than normal, so they stretch less with each beat. It comes with age and is an early sign of disease of the lung vessels.",
    how: [
      "Normally the elastic pulmonary artery stretches to take each beat's blood and recoils to keep it flowing between beats.",
      "A stiff artery cannot stretch, so its pressure peaks higher in systole and falls lower in diastole: a wider pulse pressure in the lungs.",
      "The RV must push against that higher peak every beat, an extra load on top of the resistance of the small vessels.",
      "A value above 100 % makes the artery more elastic than normal.",
    ],
    affects: [
      { part: "pulmonaryArtery", what: "pressure swings wider: higher peaks, lower troughs", why: "its stiff wall cannot cushion each beat" },
      { part: "rv", what: "systolic pressure rises a little", why: "it ejects into a stiff artery whose pressure peaks high" },
    ],
    watch: [
      "Vitals: RVSP rises a little.",
      "Echo report: the TR velocity edges up.",
    ],
  },

  "pah": {
    tagline: "narrowed small lung arteries",
    site: ["lungVessels"],
    what: "Pulmonary arterial hypertension (PAH) is a disease of the small lung arteries themselves: their walls thicken and narrow, so pressure in the lungs rises. It is pre-capillary: the narrowing lies before the capillaries (the tiny vessels where blood picks up oxygen), so the LA keeps a normal pressure.",
    how: [
      "The narrowed, stiff arteries resist flow, so the RV must build much higher pressure to push blood through the lungs.",
      "The RV wall thickens to cope; as the disease advances, the RV also stretches.",
      "High RV pressure pushes the septum toward the LV, which looks D-shaped in cross-section and fills less, so the output to the body falls.",
      "The enlarged RV stretches the tricuspid ring, the valve leaks, and the RA enlarges.",
      { text: "As the right heart fails, the kidneys retain salt and water: swollen ankles and a full liver.", when: FAILING },
    ],
    affects: [
      { part: "pulmonaryArtery", what: "pressure rises and the artery stiffens", why: "it sits in front of the narrowed small arteries" },
      { part: "rv", what: "pressure rises; the wall thickens, then the cavity enlarges", why: "it pumps against a high resistance for years" },
      { part: "septum", what: "flattens toward the LV (D-shape)", why: "RV pressure approaches LV pressure" },
      { part: "lv", what: "underfilled, so it ejects less", why: "less blood gets through the lungs, and the septum crowds it" },
      { part: "tricuspid", what: "leaks", why: "the enlarged RV stretches the valve ring" },
      { part: "ra", what: "enlarges", why: "it receives the leak and must fill a stiff, high-pressure RV" },
      { part: "veins", what: "hold more blood; venous pressure rises", why: "the retained fluid collects behind the failing right heart", when: FAILING },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water as the output falls", when: FAILING },
    ],
    watch: [
      "Short-axis cut or PSAX: the D-shaped septum.",
      "Vitals: a high RVSP while LA pressure stays normal or low (the sign of pre-capillary disease).",
      "Pressure colours: the RV and pulmonary artery run hot.",
      "With flow jets on, a jet into the RA during systole.",
    ],
  },

  "pulmonary-embolism": {
    tagline: "clot blocks the lung arteries",
    site: ["pulmonaryArtery", "lungVessels"],
    what: "A blood clot, usually from a leg vein, travels through the right heart and lodges in the pulmonary arteries, suddenly blocking part of the lungs' blood supply.",
    how: [
      "The RV suddenly faces a much higher resistance. Its thin wall cannot raise the pressure much above 50 mmHg, so it dilates instead.",
      "Its free wall stops moving while the apex keeps squeezing (McConnell's sign).",
      "The pericardium (the sac around the heart) has no time to stretch, so the swollen RV pushes the septum into the LV; the LV fills less and output falls.",
      "Blood is diverted through the lung that is still open, faster than it can pick up oxygen, so oxygen saturation falls.",
      "The baroreflex (the body's blood-pressure reflex) speeds the heart and tightens the arteries.",
      { text: "A massive clot strains the RV further: blood pressure falls despite a racing heart.", when: { burden: "massive" } },
    ],
    affects: [
      { part: "pulmonaryArtery", what: "pressure rises", why: "the clot blocks the flow onward" },
      { part: "rv", what: "dilates; its output falls", why: "a thin wall cannot generate the pressure the blocked lungs need" },
      { part: "seg19", what: "moves weakly, or not at all with a massive clot", why: "the overstretched, overloaded free wall fails" },
      { part: "seg18", what: "moves weakly, or not at all", why: "as for the mid free wall" },
      { part: "seg20", what: "keeps contracting", why: "the apex is spared, which gives McConnell's sign" },
      { part: "pericardium", what: "becomes a tight fit", why: "it cannot stretch quickly, so the RV can only grow at the LV's expense" },
      { part: "septum", what: "pushed toward the LV", why: "the RV swells within the tight pericardium" },
      { part: "lv", what: "underfilled; output and blood pressure fall", why: "less blood crosses the lungs, and the septum crowds it" },
      { part: "lungs", what: "oxygen saturation falls", why: "blood rushes through the open parts of the lung too fast to pick up oxygen (a ventilation–perfusion mismatch)" },
      { part: "nerves", what: "heart rate rises and arteries tighten", why: "the baroreflex responds to the falling blood pressure" },
    ],
    watch: [
      "Wall motion colours: the RV free wall hypokinetic (akinetic with a massive clot) while the RV apex stays normal.",
      "Short-axis cut or PSAX: a large RV and a septum pushed toward the LV.",
      "Vitals: a fast heart rate, a lower SaO₂, and an RVSP only moderately raised.",
      { text: "Vitals: lower blood pressure and a faster heart rate.", when: { burden: "massive" } },
    ],
  },

  "cor-pulmonale": {
    tagline: "right heart strain from lung disease",
    site: ["lungVessels", "rv"],
    what: "Cor pulmonale is the RV enlarging and failing because of chronic lung disease, such as COPD (lasting lung damage, usually from smoking), rather than heart disease.",
    how: [
      "Damaged lungs let in less oxygen. Low oxygen makes the small lung arteries constrict, and destroyed lung tissue takes its vessels with it.",
      "Lung resistance rises, so the RV pumps against higher pressure: it thickens, then dilates, and the tricuspid valve leaks.",
      "The kidneys retain salt and water, and the RA and veins fill: swollen ankles and a full liver.",
      "Blood leaves the lungs short of oxygen, so the bone marrow makes extra red cells (polycythaemia) to carry more.",
    ],
    affects: [
      { part: "lungs", what: "less oxygen reaches the blood", why: "the airways and air sacs are damaged" },
      { part: "lungVessels", what: "resistance rises", why: "the small arteries constrict in low oxygen, and many are lost with the damaged lung" },
      { part: "rv", what: "thickens, stiffens and enlarges", why: "it pumps against high lung pressure for years" },
      { part: "tricuspid", what: "leaks", why: "the enlarged RV stretches the valve ring" },
      { part: "ra", what: "enlarges", why: "it receives the leak and must fill a stiff RV" },
      { part: "veins", what: "hold more blood; venous pressure rises", why: "the retained fluid collects behind the strained right heart" },
      { part: "blood", what: "volume rises, and haemoglobin (the oxygen carrier in red cells) goes up", why: "the kidneys retain salt and water, and the marrow makes more red cells in response to low oxygen" },
    ],
    watch: [
      "Vitals: a low SaO₂ and a high RVSP, with a normal LA pressure.",
      "Oxygen colours: the left heart carries blood short of oxygen.",
      "A thick, large RV in the short-axis cut; with flow jets on, a jet into the RA in systole.",
    ],
  },

  "rv-infarction": {
    tagline: "heart attack of the RV wall",
    site: (s) => (s.extent === "inferior" ? ["seg18", "seg19", "seg20", "seg3", "seg4", "seg9", "seg10", "seg15"] : ["seg18", "seg19", "seg20"]),
    what: "A blockage near the start of the right coronary artery (RCA) kills part of the RV's free wall. The same artery usually feeds the LV's inferior wall (its underside), which often dies too.",
    how: [
      "The dead RV wall stops moving, and the injured RV is weak and stiff.",
      "It cannot push enough blood through the lungs, so the LV is underfilled and blood pressure falls.",
      "Blood backs up into the RA and the neck veins while the lungs stay clear: low blood pressure, raised neck veins, clear lungs.",
      "The pericardium (the sac around the heart) cannot stretch quickly, so it holds both ventricles tight and the LV fills even less.",
      { text: "The LV's inferior wall stops moving too, and the wall beside it moves weakly.", when: INFERIOR },
    ],
    affects: [
      { part: "rv", what: "free wall akinetic; the RV is weak and stiff", why: "its muscle has died or is starved of blood" },
      { part: "ra", what: "pressure rises", why: "it must fill a stiff, failing RV" },
      { part: "lv", what: "underfilled, so output and blood pressure fall", why: "too little blood gets through the lungs" },
      { part: "seg5", what: "moves weakly (hypokinetic)", why: "it lies at the edge of the RCA's territory", when: INFERIOR },
      { part: "seg11", what: "moves weakly", why: "as for the basal inferolateral wall", when: INFERIOR },
      { part: "pericardium", what: "holds the heart tight", why: "it cannot stretch quickly, so the ventricles compete for room" },
      { part: "nerves", what: "heart rate rises and arteries tighten", why: "the baroreflex (the body's blood-pressure reflex) responds to the low pressure" },
    ],
    watch: [
      "Wall motion colours: the RV free wall akinetic.",
      { text: "Wall motion colours: the LV's inferior wall akinetic too.", when: INFERIOR },
      "Vitals: lower blood pressure and cardiac output, a low RVSP (the weak RV cannot build pressure), and a low LA pressure.",
      "Volume chart: the RV line swings little.",
    ],
  },
};
