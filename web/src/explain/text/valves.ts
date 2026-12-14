import type { Explanation } from "../types";

const CHRONIC = { course: "chronic" } as const;
const ACUTE = { course: "acute" } as const;

export const VALVES: Record<string, Explanation> = {
  "aortic-stenosis": {
    tagline: "won't open fully",
    site: (s) => (s.level === "supravalvular" ? ["aortic", "aorticRoot"] : s.level === "subvalvular" ? ["aortic", "lvot"] : ["aortic"]),
    what: "The aortic valve, the LV's exit door to the body, is stiff and narrowed (usually calcium in older people, or a valve born with two leaflets instead of three), so it won't open fully.",
    how: [
      "Every beat, the LV must push its blood out through a small hole.",
      "To force the same flow through a smaller opening, the LV has to build far more pressure than the aorta beyond it: the difference is the gradient across the valve.",
      "Blood squeezes through as a narrow, fast jet (over 4 m/s when severe; normal is about 1 m/s).",
      { text: "Over years the LV muscle thickens to generate that pressure (concentric hypertrophy, like a weightlifter's arm). Thick muscle is stiff, so the LV fills less easily, and it outgrows its blood supply.", when: CHRONIC },
      { text: "A narrowing below the valve (a membrane) or above it (a narrowed aorta) obstructs the same way.", when: { level: ["subvalvular", "supravalvular"] } },
    ],
    affects: [
      { part: "lv", what: "pressure inside rises far above aortic pressure", why: "it must push blood through the narrowed valve" },
      { part: "lv", what: "walls thicken and stiffen; filling needs higher pressure", why: "muscle grows against a long-standing pressure load", when: CHRONIC },
      { part: "aorta", what: "the pulse rises slowly and peaks late", why: "blood trickles through the narrow valve instead of rushing out" },
      { part: "lad", what: "less spare blood flow for the heart muscle (all three coronary territories)", why: "thickened muscle outgrows its small vessels, so exercise can cause angina (chest pain from short supply)", when: CHRONIC },
      { part: "lcx", what: "less spare blood flow", why: "as for the LAD territory", when: CHRONIC },
      { part: "rca", what: "less spare blood flow", why: "as for the LAD territory", when: CHRONIC },
    ],
    watch: [
      "The thin, fast jet into the aorta with flow jets on.",
      "Pressure chart: the LV line rises well above the aortic line during ejection.",
      "PV loop: tall and narrow.",
      { text: "Thick LV walls (try the short-axis cut).", when: CHRONIC },
    ],
  },

  "aortic-regurgitation": {
    tagline: "leaks back in diastole",
    site: ["aortic"],
    what: "The aortic valve doesn't close fully, so while the heart relaxes (diastole), blood leaks from the aorta back into the LV.",
    how: [
      "During diastole the LV fills from two directions: normally from the LA through the mitral valve, and backwards from the aorta through the leak.",
      "Next beat the LV must pump out its normal stroke volume plus everything that leaked back.",
      "The aorta loses blood backwards all through diastole, so its pressure falls low before the next beat; the bigger beat then pushes systolic pressure up. Result: a wide pulse pressure (a bounding pulse).",
      { text: "Over years the LV stretches to hold the extra volume (eccentric hypertrophy), and the kidneys retain fluid; a big LV keeps the forward flow to the body near normal.", when: CHRONIC },
      { text: "Suddenly (torn leaflet, infection), the LV has no time to stretch: its pressure shoots up in diastole and the forward output falls.", when: ACUTE },
    ],
    affects: [
      { part: "lv", what: "fills more and ejects a larger stroke volume", why: "it receives the leaked blood on top of its normal filling" },
      { part: "lv", what: "enlarges, with slightly thicker walls", why: "a long-standing volume load stretches the muscle", when: CHRONIC },
      { part: "lv", what: "pressure late in diastole rises steeply", why: "a normal-sized, stiff LV suddenly holds much more blood", when: ACUTE },
      { part: "aorta", what: "diastolic pressure falls; pulse pressure widens", why: "blood drains back into the LV between beats" },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water to keep the enlarged heart filled", when: CHRONIC },
    ],
    watch: [
      "With flow jets on, a jet back into the LV during diastole.",
      "Pressure chart: the aortic line falls steeply between beats.",
      "Vitals: a wide gap between systolic and diastolic pressure.",
      { text: "A large LV and a wide PV loop.", when: CHRONIC },
    ],
  },

  "mitral-stenosis": {
    tagline: "narrowed inflow to the LV",
    site: ["mitral"],
    what: "The mitral valve, between the LA and LV, is scarred and narrowed, almost always by rheumatic fever years earlier. Its leaflets thicken and dome like a sail instead of opening wide.",
    how: [
      "In diastole the LV can only fill through a small hole, so blood backs up in the LA.",
      "LA pressure rises until it can push enough blood through: the difference across the valve is the gradient (normally almost zero).",
      "The gradient climbs steeply with heart rate: a faster heart leaves less time in diastole to fill.",
      { text: "Over years the LA stretches and enlarges, which often leads to atrial fibrillation.", when: CHRONIC },
      { text: "High LA pressure backs up into the lungs; the lung arteries then also narrow in response (reactive pulmonary hypertension), so the RV works harder and thickens.", when: CHRONIC },
    ],
    affects: [
      { part: "la", what: "pressure rises", why: "it must force blood through the narrowed valve" },
      { part: "la", what: "stretches, enlarges and becomes floppier", why: "years of high pressure", when: CHRONIC },
      { part: "lv", what: "underfilled, so it ejects less", why: "blood cannot get in fast enough" },
      { part: "lungVessels", what: "lung pressure rises and the small lung arteries narrow", why: "high LA pressure backs up through the lungs; the arteries constrict in response", when: CHRONIC },
      { part: "pulmonaryArtery", what: "pressure rises (pulmonary hypertension)", why: "it sits behind the high LA pressure and the narrowed lung arteries" },
      { part: "rv", what: "pumps against high pressure and thickens", why: "it must push blood through the high-pressure lungs", when: CHRONIC },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain fluid, which sustains flow across the narrow valve", when: CHRONIC },
    ],
    watch: [
      "Domed, thickened mitral leaflets that open only a little.",
      "Pressure chart: LA pressure stays well above LV pressure through diastole (the gradient).",
      "Raise the heart rate: the gradient and LA pressure climb.",
      { text: "A large LA, and in pressure colours the RV and pulmonary artery running hot.", when: CHRONIC },
    ],
  },

  "mitral-regurgitation": {
    tagline: "leaks back into the LA",
    site: ["mitral"],
    what: "The mitral valve doesn't seal when the LV contracts, so part of each beat leaks backwards into the LA instead of going out to the body.",
    how: [
      "In systole the LV ejects in two directions: forwards through the aortic valve and backwards through the leak.",
      "The LA receives the leaked blood on top of its normal filling from the lungs, so its pressure peaks sharply (a large v-wave).",
      "In diastole the leaked blood returns to the LV, which therefore fills more.",
      { text: "A floppy (prolapsing) or torn (flail) leaflet segment bulges into the LA; the jet shoots away from the diseased leaflet.", when: { mechanism: ["prolapse", "flail"] } },
      { text: "Rheumatic scarring shortens and stiffens the leaflets so they can't meet; the jet runs toward the restricted back leaflet.", when: { mechanism: "rheumatic" } },
      { text: "In secondary (functional) MR the leaflets are normal, but an enlarged LV pulls them apart.", when: { mechanism: "secondary" } },
      { text: "Over years the LA and LV both enlarge to hold the extra volume.", when: CHRONIC },
    ],
    affects: [
      { part: "la", what: "a large pressure wave each beat", why: "the leak pumps LV blood into it in systole" },
      { part: "la", what: "enlarges", why: "a long-standing volume load", when: CHRONIC },
      { part: "lv", what: "fills more; EF looks high while forward output falls", why: "part of every beat goes backwards into the low-pressure LA" },
      { part: "lv", what: "enlarges", why: "the leaked blood returns to it every diastole", when: CHRONIC },
      { part: "pulmonaryVeins", what: "pressure rises", why: "they drain into the high-pressure LA" },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain fluid to keep forward output up", when: CHRONIC },
    ],
    watch: [
      "With flow jets on, a jet into the LA during systole.",
      "Pressure chart: tall waves in the LA pressure line.",
      { text: "The bulging leaflet segment.", when: { mechanism: ["prolapse", "flail"] } },
      { text: "A large LA and LV.", when: CHRONIC },
    ],
  },

  "tricuspid-stenosis": {
    tagline: "narrowed inflow to the RV",
    site: ["tricuspid"],
    what: "The tricuspid valve, between the RA and RV, is narrowed (rare, almost always rheumatic and alongside mitral disease).",
    how: [
      "In diastole the RV can only fill through a small hole, so blood backs up in the RA.",
      "RA pressure rises until it can drive enough blood through, and the body's veins back up behind it.",
      { text: "Over years the RA enlarges and the kidneys retain fluid: swollen ankles and a full liver.", when: CHRONIC },
    ],
    affects: [
      { part: "ra", what: "pressure rises", why: "it must force blood through the narrowed valve" },
      { part: "ra", what: "enlarges", why: "years of high pressure", when: CHRONIC },
      { part: "rv", what: "underfilled", why: "blood cannot get in fast enough" },
      { part: "cavae", what: "venous pressure rises (a raised JVP in the neck)", why: "the veins drain into the high-pressure RA" },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain fluid", when: CHRONIC },
    ],
    watch: [
      "Thickened, domed tricuspid leaflets.",
      "In pressure colours, the RA and venae cavae run hot.",
    ],
  },

  "tricuspid-regurgitation": {
    tagline: "leaks back into the RA",
    site: ["tricuspid"],
    what: "The tricuspid valve doesn't seal when the RV contracts, so blood leaks back into the RA and the body's veins.",
    how: [
      "In systole the RV ejects forwards into the lungs and backwards into the RA.",
      "The RA and the veins behind it receive a pressure wave every beat (felt as a pulsing neck vein and liver).",
      "The leaked blood returns to the RV in diastole, so the RV handles extra volume.",
      { text: "Over years the RA and RV enlarge, which can stretch the valve ring and make the leak worse.", when: CHRONIC },
    ],
    affects: [
      { part: "ra", what: "a large pressure wave each beat", why: "the leak pumps RV blood into it" },
      { part: "ra", what: "enlarges", why: "a long-standing volume load", when: CHRONIC },
      { part: "rv", what: "fills more", why: "the leaked blood returns every diastole" },
      { part: "rv", what: "enlarges", why: "a long-standing volume load", when: CHRONIC },
      { part: "cavae", what: "venous pressure pulses with each beat", why: "the backward jet reaches the veins" },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain fluid", when: CHRONIC },
    ],
    watch: [
      "With flow jets on, a jet into the RA during systole.",
      { text: "A large RA and RV.", when: CHRONIC },
    ],
  },

  "pulmonary-stenosis": {
    tagline: "won't open fully",
    site: ["pulmonary"],
    what: "The pulmonary valve, the RV's exit to the lungs, is narrowed, usually a domed valve present from birth.",
    how: [
      "The RV must build high pressure to force its blood through the small opening into the lungs.",
      "Blood leaves as a fast, narrow jet; the pressure beyond the valve stays normal.",
      { text: "Over years the RV wall thickens to generate that pressure.", when: CHRONIC },
    ],
    affects: [
      { part: "rv", what: "pressure rises far above pulmonary artery pressure", why: "it pushes through the narrowed valve" },
      { part: "rv", what: "walls thicken and stiffen", why: "muscle grows against a long-standing pressure load", when: CHRONIC },
      { part: "pulmonaryArtery", what: "a fast jet hits it, and it can widen after the valve", why: "blood leaves the narrow valve at high speed" },
    ],
    watch: [
      "The fast jet into the pulmonary artery with flow jets on.",
      "Vitals: high RVSP (RV systolic pressure).",
    ],
  },

  "pulmonary-regurgitation": {
    tagline: "leaks back in diastole",
    site: ["pulmonary"],
    what: "The pulmonary valve doesn't close fully, so in diastole blood leaks from the pulmonary artery back into the RV (common after childhood repair of tetralogy of Fallot).",
    how: [
      "During diastole the RV fills from the RA and backwards from the pulmonary artery.",
      "It must then pump the leaked blood out again.",
      { text: "Over years the RV stretches and enlarges.", when: CHRONIC },
    ],
    affects: [
      { part: "rv", what: "fills more and pumps a larger volume", why: "the leaked blood returns every diastole" },
      { part: "rv", what: "enlarges", why: "a long-standing volume load", when: CHRONIC },
      { part: "pulmonaryArtery", what: "pressure falls quickly in diastole", why: "blood drains back into the RV" },
    ],
    watch: [
      "With flow jets on, a jet back into the RV during diastole.",
      { text: "A large RV.", when: CHRONIC },
    ],
  },
};
