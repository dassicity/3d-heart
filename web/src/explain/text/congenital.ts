import type { PartKey } from "../parts";
import type { Explanation } from "../types";

/** The septal segments where each drawn VSD sits. */
const VSD_SITE: Record<string, PartKey[]> = {
  perimembranous: ["seg2"],
  muscular: ["seg8", "seg9"],
  inferoseptal: ["seg3"],
  apical: ["seg14"],
};

export const CONGENITAL: Record<string, Explanation> = {
  asd: {
    tagline: "a hole between the atria",
    site: (s) => (s.type === "primum" ? ["atrialSeptum", "mitral"] : s.type === "sinus-venosus" ? ["atrialSeptum", "cavae"] : ["atrialSeptum"]),
    what: "A hole, present from birth, in the wall between the two atria (the atrial septum). It is often missed until adulthood.",
    how: [
      "The RV fills more easily than the LV, so in diastole blood crosses the hole from the LA into the RA and on into the RV (left to right).",
      "That blood goes round the lungs again: the lungs carry more flow than the body (Qp:Qs above 1).",
      "The RA and RV stretch to hold the extra volume; a stretched RV fills even more easily, which draws more blood across. The kidneys retain fluid to keep the body's own flow up.",
      { text: "A secundum defect, the commonest, sits in the middle of the septum.", when: { type: "secundum" } },
      { text: "A primum defect sits low, next to the valves, and comes with a split (cleft) mitral leaflet that leaks.", when: { type: "primum" } },
      { text: "A sinus venosus defect sits high, where the upper vena cava enters the RA.", when: { type: "sinus-venosus" } },
    ],
    affects: [
      { part: "ra", what: "enlarges", why: "it receives the shunted blood on top of the body's return" },
      { part: "rv", what: "enlarges, fills more and pumps a larger volume; in diastole the septum flattens", why: "the shunted blood passes through it every beat" },
      { part: "lungVessels", what: "carry extra flow, at only slightly higher pressure", why: "the shunted blood goes round the lungs again" },
      { part: "mitral", what: "leaks in systole", why: "the cleft splits the front leaflet", when: { type: "primum" } },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water to keep the body's flow up" },
      { part: "veins", what: "fuller, with a little higher pressure", why: "they hold part of the retained fluid" },
    ],
    watch: [
      "With flow jets on, a jet across the atrial septum from the LA into the RA; its height shows the type (low for primum, high for sinus venosus).",
      "Vitals: Qp:Qs above 1. Oxygen colours: the RV and pulmonary artery are better oxygenated than the veins that feed them (a step-up).",
      "Volume chart: a large RV.",
      { text: "Short-axis cut: the septum flattens into a D-shape in diastole.", when: { size: "large" } },
    ],
  },

  pfo: {
    tagline: "a flap that opens under strain",
    site: ["atrialSeptum"],
    what: "A small flap-valve between the atria, left over from before birth, that never sealed. About one adult in four has one.",
    how: [
      "Before birth, blood crossed from the RA to the LA through this opening (the foramen ovale) to bypass the unused lungs.",
      "After birth LA pressure is higher, which presses the flap shut; in a PFO it is shut but not sealed.",
      "Whenever RA pressure rises above LA pressure (straining, coughing, a pulmonary embolism, RV failure), the flap opens and blood crosses right to left.",
      "That blood skips the lungs, so it lowers the oxygen in the arteries; a clot from the veins can take the same route to the brain (paradoxical embolism, a cause of stroke).",
    ],
    affects: [
      { part: "la", what: "receives oxygen-poor blood while the flap is open", why: "RA pressure has risen above LA pressure" },
      { part: "blood", what: "arterial oxygen saturation dips while the flap is open", why: "venous blood reaches the body without passing the lungs" },
    ],
    watch: [
      "At rest nothing crosses: no jet, a normal SaO₂ and no Qp:Qs tile.",
      "Add the Valsalva manoeuvre or an acute pulmonary embolism: with flow jets on, a jet from the RA into the LA when RA pressure rises (after a Valsalva strain is released), and SaO₂ dips.",
    ],
  },

  vsd: {
    tagline: "a hole between the ventricles",
    site: (s) => VSD_SITE[s.site as string] ?? ["septum"],
    what: "A hole in the wall between the two ventricles (the ventricular septum), the commonest heart defect present at birth. Small ones are loud but harmless; large ones flood the lungs.",
    how: [
      "In systole LV pressure is about five times RV pressure, so blood jets left to right through the hole.",
      "The RV passes it straight on into the lungs, which carry extra flow (Qp:Qs above 1); it returns through the LA and LV.",
      "So it is the LA and LV, not the RV, that stretch to hold the extra volume; the kidneys retain fluid to keep the body's flow up.",
      "The high flow also raises lung pressure, and the small lung arteries thicken; once their resistance exceeds the body's, the shunt reverses (Eisenmenger syndrome).",
      { text: "A small hole limits the flow: the jet is fast and loud but carries little.", when: { size: "small" } },
      { text: "A large hole lets RV and lung pressures climb towards the LV's, and the body's output and blood pressure fall.", when: { size: "large" } },
      { text: "A perimembranous hole sits high, just below the aortic valve.", when: { site: "perimembranous" } },
      { text: "A muscular hole lies in the middle of the muscular septum.", when: { site: "muscular" } },
      { text: "An inlet hole sits low at the back, beneath the tricuspid and mitral valves.", when: { site: "inferoseptal" } },
      { text: "An apical muscular hole lies near the tip of the heart.", when: { site: "apical" } },
    ],
    affects: [
      { part: "septum", what: "a hole lets blood cross from the LV to the RV in systole", why: "LV pressure is far higher than RV pressure" },
      { part: "lungVessels", what: "carry extra flow; pressure rises and the small arteries thicken, more with larger holes", why: "the shunted blood goes straight into the lungs" },
      { part: "la", what: "enlarges; pressure rises", why: "the extra lung flow returns into it" },
      { part: "lv", what: "enlarges and pumps a larger stroke volume", why: "it pumps the body's blood plus the shunt every beat" },
      { part: "rv", what: "pressure rises towards LV pressure", why: "a large hole links the two ventricles", when: { size: "large" } },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water to keep the body's flow up" },
      { part: "veins", what: "fuller, with a little higher pressure", why: "they hold part of the retained fluid" },
    ],
    watch: [
      "With flow jets on, a jet through the septum from the LV into the RV in systole, starting at the chosen site.",
      "Vitals: Qp:Qs above 1 and a high LA pressure; the volume chart shows a large LV.",
      { text: "Vitals: RVSP climbs and blood pressure falls.", when: { size: "large" } },
      "Add severe pulmonary arterial hypertension to see the shunt reverse: SaO₂ falls and Qp:Qs drops below 1.",
    ],
  },

  pda: {
    tagline: "aorta-to-lung channel left open",
    site: ["aorticIsthmus", "pulmonaryArtery"],
    what: "Before birth a short vessel, the ductus arteriosus, links the aorta to the pulmonary artery so blood can bypass the unused lungs. It normally closes within days of birth; here it stays open.",
    how: [
      "Aortic pressure is higher than pulmonary pressure all through the beat, so blood runs from the aorta into the lungs in both systole and diastole.",
      "Draining the aorta in diastole lowers its diastolic pressure: a wide pulse pressure (a bounding pulse).",
      "The extra lung flow returns to the LA and LV, which stretch to carry it; the LV pumps far more than the body receives.",
      "The kidneys retain fluid to keep the body's share of the flow up.",
    ],
    affects: [
      { part: "aorta", what: "diastolic pressure falls; pulse pressure widens", why: "blood runs off into the lungs between beats" },
      { part: "lungVessels", what: "carry extra flow (Qp:Qs above 1)", why: "the duct adds aortic blood beyond the pulmonary valve" },
      { part: "la", what: "enlarges; pressure rises", why: "the extra lung flow returns into it" },
      { part: "lv", what: "enlarges and pumps a larger stroke volume", why: "it pumps the body's blood plus the blood that loops through the duct" },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water to keep the body's flow up" },
      { part: "veins", what: "fuller, with a little higher pressure", why: "they hold part of the retained fluid" },
    ],
    watch: [
      "With flow jets on, a jet from the aortic isthmus into the pulmonary artery, running through the whole beat.",
      "Pressure chart: the aortic line falls low between beats.",
      "Vitals: a wide gap between systolic and diastolic pressure, Qp:Qs above 1 and a high cardiac output; the volume chart shows a large LV.",
    ],
  },

  "tetralogy-of-fallot": {
    tagline: "four defects; blue blood to the body",
    site: ["seg2", "rvot", "pulmonary"],
    what: "A defect present from birth with four parts: a large VSD, a narrowed exit from the RV to the lungs, an aorta sitting astride the hole (overriding), and a thickened RV. It is the commonest cause of a 'blue baby'.",
    how: [
      "The narrowed exit makes it hard for the RV to send blood to the lungs.",
      "The large hole lets the RV and LV share one pressure, so RV pressure rises to the body's level and its wall thickens.",
      "Blocked from the lungs, part of the RV's oxygen-poor blood goes through the hole into the aorta instead (a right-to-left shunt).",
      "Mixed blood reaches the body, so arterial oxygen falls (cyanosis, a blue tinge), and less blood than normal passes the lungs (Qp:Qs below 1).",
      "Short of oxygen, the body makes more red blood cells, so haemoglobin rises.",
      { text: "The tighter the exit, the more blood bypasses the lungs and the lower the oxygen.", when: { obstruction: "severe" } },
    ],
    affects: [
      { part: "septum", what: "a large hole; blood crosses mainly right to left", why: "the narrowed exit raises RV pressure to the LV's" },
      { part: "rv", what: "pressure equals the LV's; the wall thickens and stiffens", why: "it pumps against the narrowed exit, and the hole links it to the LV" },
      { part: "lungVessels", what: "receive less blood than the body", why: "the narrowed exit diverts RV blood into the aorta" },
      { part: "aorta", what: "carries a mix of oxygen-rich and oxygen-poor blood", why: "it receives blood from both ventricles through the hole" },
      { part: "blood", what: "haemoglobin rises (more red blood cells)", why: "the kidneys sense the low oxygen and signal the bone marrow to make more" },
    ],
    watch: [
      "With flow jets on, a jet through the septum and a fast jet through the narrowed pulmonary valve.",
      "Vitals: a low SaO₂, RVSP close to systolic blood pressure, and Qp:Qs below 1. Oxygen colours: lower saturation in the LV and aorta.",
      "A thick RV wall (try the short-axis cut). The overriding aorta is not drawn.",
    ],
  },

  ebstein: {
    tagline: "low, leaky tricuspid valve",
    site: ["tricuspid"],
    what: "A rare defect present from birth: the tricuspid valve sits too far down inside the RV, with malformed leaflets stuck to the wall. Part of the RV ends up acting as atrium.",
    how: [
      "The part of the RV above the low valve joins the RA ('atrialised'), leaving a small, weak pumping chamber.",
      "The deformed valve leaks badly, so each beat sends much of the RV's blood back into the RA.",
      "The RA becomes huge and its pressure rises; the kidneys retain fluid, which fills the body's veins.",
      { text: "Most patients also have an opening between the atria. With RA pressure above LA pressure, blood crosses right to left, so oxygen-poor blood reaches the body (cyanosis).", when: { shunt: "pfo" } },
      { text: "The lower the valve, the smaller and weaker the RV and the less blood reaches the lungs.", when: { severity: "severe" } },
    ],
    affects: [
      { part: "ra", what: "enlarges hugely; pressure rises", why: "it takes the leak and the atrialised part of the RV" },
      { part: "rv", what: "small and weak; pumps less to the lungs", why: "part of it lies above the valve, and its muscle is thin" },
      { part: "atrialSeptum", what: "blood crosses right to left through the opening; arterial oxygen falls", why: "RA pressure climbs above LA pressure", when: { shunt: "pfo" } },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water" },
      { part: "veins", what: "venous pressure rises", why: "they drain into the high-pressure RA and hold part of the retained fluid" },
    ],
    watch: [
      "With flow jets on, a large jet back into the RA in systole.",
      "A large RA, running high in pressure colours.",
      { text: "A jet from the RA into the LA and a low SaO₂; oxygen colours show lower saturation in the left heart.", when: { shunt: "pfo" } },
      "The low valve position is not drawn: the leaflets sit at the usual level.",
    ],
  },

  dextrocardia: {
    tagline: "a mirror-image heart",
    site: ["chest"],
    what: "The heart lies in the right side of the chest, a mirror image of the usual heart. Sometimes all the organs are mirrored too (situs inversus).",
    how: [
      "Early in the embryo, the tube that becomes the heart loops the opposite way.",
      "The chambers, valves and vessels are all present and connected normally, just mirrored, so the heart pumps normally.",
    ],
    affects: [
      { part: "chest", what: "the heart lies in the right chest, its tip pointing right", why: "the embryonic heart tube looped the other way" },
    ],
    watch: [
      "The whole heart drawn as a mirror image.",
      "Vitals and charts stay normal: only the position changes.",
    ],
  },
};
