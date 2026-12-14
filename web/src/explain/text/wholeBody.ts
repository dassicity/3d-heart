import type { Explanation } from "../types";

const HAEMORRHAGE = { state: "haemorrhage" } as const;
const OVERLOAD = { state: "overload" } as const;
const UPRIGHT = { position: ["standing", "sitting"] } as const;
const TIPPED = { position: ["legs", "headDown"] } as const;
const CAVAL = { trimester: "third", supine: "supine" } as const;

export const WHOLE_BODY: Record<string, Explanation> = {
  breathing: {
    tagline: "chest pressure swings with each breath",
    site: ["lungs"],
    what: "Ordinary breathing. As you breathe in, the chest expands and the pressure around the heart and lungs (pleural pressure) falls a few mmHg; as you breathe out, it returns.",
    how: [
      "Breathing in, the falling chest pressure draws blood from the body's veins into the RA and RV; the diaphragm also presses on the belly and squeezes blood up from its veins.",
      "The RV fills more and pumps more into the lungs.",
      "The expanding lungs hold more blood in their vessels, so for a few beats slightly less reaches the LA and LV: LV output and systolic pressure dip a little.",
      "In quiet breathing the dip is under 10 mmHg. Laboured breathing (asthma, a blocked airway) swings the chest pressure much further and the dip grows: pulsus paradoxus (an exaggerated fall in pressure on breathing in).",
    ],
    affects: [
      { part: "veins", what: "empty towards the chest on breathing in", why: "chest pressure falls and the diaphragm squeezes the belly veins" },
      { part: "ra", what: "pressure falls on breathing in", why: "the falling chest pressure surrounds it and draws blood in" },
      { part: "rv", what: "fills more and pumps more on breathing in", why: "more blood returns from the body" },
      { part: "lungVessels", what: "hold more blood on breathing in", why: "the expanding lungs stretch them open" },
      { part: "lv", what: "fills a little less on breathing in, so its stroke volume dips", why: "blood lingers in the lungs instead of reaching the LA" },
      { part: "aorta", what: "systolic pressure dips with each breath in (under 10 mmHg normally)", why: "the LV's beats are briefly smaller" },
    ],
    watch: [
      "Volume chart: on each breath in the RV swells a little while the LV shrinks slightly.",
      "Pressure chart: the aortic line drifts down on each breath in.",
      "Raise the pleural pressure swing to 16 mmHg and the rate to 24/min: a pulsus paradoxus tile appears (a fall of 10 mmHg or more).",
    ],
  },

  "mechanical-ventilation": {
    tagline: "air pushed in raises chest pressure",
    site: ["lungs"],
    what: "A ventilator blows air into the lungs instead of the chest muscles drawing it in. That reverses normal breathing: chest pressure rises on each breath in, and stays a little raised between breaths (PEEP, positive end-expiratory pressure, which keeps the lungs open).",
    how: [
      "Part of the airway pressure reaches the space around the heart, raising the pressure in the RA.",
      "Blood returning from the body's veins now meets a higher pressure, so less of it gets back to the heart (lower venous return).",
      "The inflated lungs also squeeze their own vessels.",
      "Both ventricles fill less, so output falls, and falls further as PEEP rises.",
      "With each breath the stroke volume and pulse pressure swing. The swing is small in a well-filled patient and large in an underfilled one: doctors use it to judge whether fluid would help.",
    ],
    affects: [
      { part: "veins", what: "return of blood to the heart slows", why: "it has to flow into a higher-pressure chest" },
      { part: "ra", what: "pressure rises", why: "the raised chest pressure surrounds it" },
      { part: "lungVessels", what: "squeezed with each breath", why: "the inflated lungs press on them" },
      { part: "rv", what: "fills less", why: "less blood returns from the body" },
      { part: "lv", what: "fills less; stroke volume and output fall", why: "less blood comes through the right heart and lungs" },
      { part: "aorta", what: "pulse pressure swings with each breath", why: "stroke volume rises and falls with the ventilator cycle, most in an underfilled patient" },
    ],
    watch: [
      "Vitals: cardiac output and LV EDV fall as you raise PEEP.",
      "Pressure chart: the aortic pulse swells and shrinks with each breath; add a haemorrhage (Blood volume) and the swing grows.",
    ],
  },

  "autonomic-tone": {
    tagline: "nerves speed or slow heart and vessels",
    site: ["nerves"],
    what: "The steady background signal of the autonomic nervous system, which runs the body without conscious thought. It has two branches: sympathetic ('fight or flight') and vagal ('rest and digest').",
    how: [
      "Sympathetic nerves (and adrenaline) speed the sinus node, quicken conduction through the AV node, and make the ventricles contract harder.",
      "They also tighten the small arteries, raising resistance and blood pressure, and squeeze the veins, pushing stored blood towards the heart.",
      "The vagus nerve does the opposite at the heart: it slows the sinus node and delays conduction through the AV node, lengthening the PR interval (the pause between atria and ventricles on the ECG).",
      "The heart rate at any moment is the balance of the two.",
    ],
    affects: [
      { part: "sinusNode", what: "fires faster with sympathetic tone, slower with vagal tone", why: "both nerves reach it and set its pacemaker rate" },
      { part: "avNode", what: "conducts faster with sympathetic tone; slower with vagal tone (a longer PR)", why: "both nerves reach it too" },
      { part: "lv", what: "contracts harder with sympathetic tone", why: "sympathetic stimulation strengthens each beat" },
      { part: "rv", what: "contracts harder with sympathetic tone", why: "as for the LV" },
      { part: "bodyArteries", what: "tighten with sympathetic tone, so pressure rises; relax a little with vagal tone", why: "sympathetic nerves constrict their muscular walls" },
      { part: "veins", what: "tighten, pushing stored blood to the heart", why: "sympathetic nerves constrict them" },
    ],
    watch: [
      "Vitals: heart rate, blood pressure and cardiac output rise with sympathetic tone.",
      "Set sympathetic to 0 and vagal to 0.6: the heart slows and QRS · PR shows a longer PR.",
      "ECG strip: the beats spread out or crowd together as the balance shifts.",
    ],
  },

  baroreflex: {
    tagline: "the body's blood-pressure thermostat",
    site: ["nerves"],
    what: "The reflex that holds blood pressure steady. Stretch sensors (baroreceptors) in the aorta and the neck arteries report the pressure to the brainstem, which adjusts the heart and vessels within seconds to keep the mean pressure near a set point.",
    how: [
      "When mean pressure falls below the set point, the sensors stretch less and fire less.",
      "The brainstem answers with more sympathetic drive: a faster, stronger heart, tighter arteries, and squeezed veins that push stored blood back to the heart.",
      "When pressure rises above the set point, it answers with vagal slowing instead.",
      "It is off by default in this simulator, so each condition shows its raw effect; switch it on to see the body compensate. A higher set point holds the pressure higher, as in long-standing high blood pressure.",
    ],
    affects: [
      { part: "aorta", what: "pressure held near the set point", why: "its wall carries the pressure sensors that drive the reflex" },
      { part: "sinusNode", what: "speeds up when pressure falls, slows when it rises", why: "sympathetic and vagal nerves adjust its rate" },
      { part: "lv", what: "contracts harder when pressure falls", why: "sympathetic drive strengthens each beat" },
      { part: "bodyArteries", what: "tighten when pressure falls, relax when it rises", why: "the reflex adjusts their muscular walls to change resistance" },
      { part: "veins", what: "push stored blood back to the heart when pressure falls", why: "sympathetic nerves constrict them" },
    ],
    watch: [
      "On its own little changes: a healthy circulation already sits at the set point.",
      "Raise the set point to 110 mmHg: blood pressure and heart rate climb.",
      "Try the Vasodilator (nitrate) drug with and without the reflex: with it, the heart speeds up and the pressure falls less.",
    ],
  },

  exercise: {
    tagline: "working muscles demand more blood",
    site: ["body"],
    what: "Dynamic exercise such as walking, jogging or running. Working muscles need several times more oxygen, and the heart, vessels and lungs all change to deliver it.",
    how: [
      "The brain raises sympathetic drive: the heart beats faster and harder, and relaxes faster, so it still fills in the shorter time between beats.",
      "Working muscles open their small arteries, so resistance falls steeply and blood pours through them.",
      "Contracting muscles squeeze their veins and pump blood back to the heart (the muscle pump), and the veins tighten too, so the heart fills well despite the speed.",
      "Breathing deepens and quickens.",
      "Output can more than double while pressure changes much less, because resistance falls as output rises. The muscles take more oxygen from each litre, so blood returns to the heart darker (less saturated).",
    ],
    affects: [
      { part: "body", what: "oxygen use rises several-fold (up to six-fold near maximum)", why: "working muscles burn fuel" },
      { part: "nerves", what: "sympathetic drive rises", why: "the brain prepares the circulation for effort" },
      { part: "sinusNode", what: "fires faster", why: "sympathetic drive" },
      { part: "avNode", what: "conducts faster; the PR interval shortens", why: "sympathetic drive speeds the relay as well as the pacemaker" },
      { part: "lv", what: "contracts harder and relaxes faster; EF rises", why: "sympathetic stimulation" },
      { part: "rv", what: "pumps more into the lungs, at higher pressure", why: "more blood returns, and sympathetic drive strengthens it" },
      { part: "bodyArteries", what: "open widely in the muscles; resistance falls", why: "working muscle releases substances that relax its small arteries" },
      { part: "veins", what: "push more blood back to the heart", why: "the muscle pump and tightened veins" },
      { part: "lungs", what: "breathing deepens and quickens", why: "to load more oxygen and clear carbon dioxide" },
    ],
    watch: [
      "Vitals: heart rate and cardiac output climb with each level; output roughly doubles at moderate.",
      "Vitals: LV EF rises.",
      "Oxygen colours: blood returning to the right heart is much darker.",
    ],
  },

  posture: {
    tagline: "gravity shifts blood to or from legs",
    site: (s) => (s.position === "legs" || s.position === "headDown" ? ["veins", "cavae"] : ["veins"]),
    what: "Changing body position. Gravity pulls blood down into the veins of the legs and belly when you stand or sit, and lets it run back to the chest when you lie flat, tip head-down or have your legs raised.",
    how: [
      "Veins are stretchy and hold most of the body's blood; gravity decides how much of it sits low in the body instead of returning to the heart.",
      { text: "Standing, about half a litre pools in the leg and belly veins (sitting, about half that), so less returns to the heart.", when: UPRIGHT },
      { text: "The heart fills less, its stroke volume falls, and blood pressure dips.", when: UPRIGHT },
      { text: "The baroreflex (the body's blood-pressure thermostat) answers within seconds: a faster heart and tighter arteries bring the pressure back.", when: UPRIGHT },
      { text: "Raising the legs or tipping head-down drains a few hundred mL from the leg veins back to the chest, like a quick transfusion of the person's own blood.", when: TIPPED },
      { text: "The heart fills more and pumps a larger stroke volume, and the reflex slows it a little. Doctors raise the legs to test whether giving fluid would help.", when: TIPPED },
      { text: "Lying flat is the reference: nothing pools, so the heart fills normally and the reflex has nothing to correct.", when: { position: "supine" } },
    ],
    affects: [
      { part: "veins", what: "hold more blood in the legs and belly", why: "gravity pulls it down", when: UPRIGHT },
      { part: "veins", what: "give blood back towards the chest", why: "gravity now drains them towards the heart", when: TIPPED },
      { part: "nerves", what: "the baroreflex adjusts heart rate and vessel tone", why: "pressure sensors in the aorta and neck detect each change in pressure" },
      { part: "lv", what: "fills less; stroke volume falls", why: "less blood returns from the veins", when: UPRIGHT },
      { part: "lv", what: "fills more; stroke volume rises", why: "extra blood returns from the legs", when: TIPPED },
      { part: "sinusNode", what: "fires faster", why: "the reflex responds to the fall in pressure", when: UPRIGHT },
      { part: "sinusNode", what: "slows slightly", why: "the reflex responds to the rise in pressure", when: TIPPED },
      { part: "bodyArteries", what: "tighten", why: "the reflex raises resistance to hold the pressure", when: UPRIGHT },
    ],
    watch: [
      { text: "Vitals: LV EDV and stroke volume smaller, heart rate higher than lying flat.", when: UPRIGHT },
      { text: "Vitals: LV EDV and stroke volume larger; cardiac output rises.", when: TIPPED },
      "Switch between positions and watch the heart rate settle as the reflex responds.",
    ],
  },

  "blood-volume": {
    tagline: "blood lost or fluid added",
    site: ["blood"],
    what: "Blood lost (haemorrhage, bleeding) or extra fluid added (too much drip fluid, or kidneys that cannot clear salt and water).",
    how: [
      { text: "Less blood fills the veins, so less returns to the heart and each beat pumps less.", when: HAEMORRHAGE },
      { text: "The veins tighten and give up some of their stored blood, and the baroreflex speeds the heart and tightens the arteries to hold the pressure.", when: HAEMORRHAGE },
      { text: "Up to about 15 % of the blood (750 mL in an adult) little changes but the pulse; by 30 % (1.5 L) the pressure falls; beyond 40 % compensation fails (shock).", when: HAEMORRHAGE },
      { text: "The extra volume fills the veins and returns to the heart, raising filling pressures on both sides.", when: OVERLOAD },
      { text: "The LV fills more and pumps a larger stroke volume (Frank–Starling: stretched muscle contracts harder), but LA pressure rises and backs up into the lungs.", when: OVERLOAD },
      { text: "The reflex slows the heart a little as pressure rises.", when: OVERLOAD },
    ],
    affects: [
      { part: "blood", what: "circulating volume falls", why: "blood is lost from the vessels", when: HAEMORRHAGE },
      { part: "blood", what: "circulating volume rises", why: "fluid arrives faster than the kidneys can clear it", when: OVERLOAD },
      { part: "veins", what: "tighten and give up stored blood", why: "they are the circulation's reservoir, holding most of the blood", when: HAEMORRHAGE },
      { part: "veins", what: "stretch to hold much of the extra fluid", why: "they are the circulation's reservoir", when: OVERLOAD },
      { part: "nerves", what: "the baroreflex works to hold the pressure", why: "pressure sensors in the aorta and neck detect the change" },
      { part: "sinusNode", what: "fires much faster", why: "the reflex responds to falling pressure", when: HAEMORRHAGE },
      { part: "sinusNode", what: "slows a little", why: "the reflex responds to rising pressure", when: OVERLOAD },
      { part: "lv", what: "underfilled: small volumes and a small stroke volume", why: "too little blood returns", when: HAEMORRHAGE },
      { part: "lv", what: "fills more and pumps more", why: "more blood returns", when: OVERLOAD },
      { part: "bodyArteries", what: "tighten", why: "the reflex raises resistance to hold the pressure", when: HAEMORRHAGE },
      { part: "la", what: "pressure rises", why: "the LV fills to a higher pressure", when: OVERLOAD },
      { part: "lungVessels", what: "pressure rises, risking fluid in the lungs", why: "they drain into a high-pressure LA", when: OVERLOAD },
    ],
    watch: [
      { text: "Vitals: heart rate climbs and blood pressure falls as you raise the volume; the gap between systolic and diastolic narrows.", when: HAEMORRHAGE },
      { text: "PV loop: small and shifted to low volumes. Oxygen colours: darker blood returning to the right heart.", when: HAEMORRHAGE },
      { text: "Vitals: LA pressure, LV EDV and RVSP rise.", when: OVERLOAD },
      { text: "PV loop: wider and shifted to larger volumes.", when: OVERLOAD },
    ],
  },

  anaemia: {
    tagline: "less haemoglobin to carry oxygen",
    site: ["blood"],
    what: "Too little haemoglobin, the oxygen-carrying protein in red blood cells, so each litre of blood carries less oxygen. Normal is about 13–17 g/dL; the default here is 7.",
    how: [
      "Each litre of blood delivers less oxygen, so the tissues take a larger share of what arrives, and blood returns to the heart less saturated.",
      "Short of oxygen, the small arteries open up, and the thinner blood flows more easily: resistance falls.",
      "Sympathetic nerves speed and strengthen the heart, and output rises: a high-output state.",
      "Over weeks the kidneys retain salt and water, expanding the blood volume.",
      "SaO₂ (arterial oxygen saturation) stays normal: every haemoglobin is still fully loaded; there is just less of it.",
    ],
    affects: [
      { part: "blood", what: "carries less oxygen per litre", why: "there is less haemoglobin" },
      { part: "blood", what: "circulating volume rises a little", why: "the kidneys retain salt and water" },
      { part: "body", what: "takes more oxygen from each litre; venous blood returns darker", why: "the tissues must still meet their oxygen needs" },
      { part: "bodyArteries", what: "relax; resistance falls", why: "oxygen-starved tissues open their vessels, and thinner blood flows more easily" },
      { part: "nerves", what: "sympathetic drive rises", why: "the body responds to the falling resistance and oxygen shortfall" },
      { part: "sinusNode", what: "fires faster", why: "sympathetic drive" },
      { part: "avNode", what: "conducts a little faster", why: "sympathetic drive" },
      { part: "lv", what: "pumps a larger stroke volume with a higher EF; output rises", why: "lower resistance and sympathetic drive" },
      { part: "rv", what: "contracts a little harder and pumps more", why: "sympathetic drive, and more blood returning to it" },
      { part: "veins", what: "tighten slightly, pushing blood back toward the heart", why: "sympathetic drive narrows the veins as well as speeding the heart" },
    ],
    watch: [
      "Vitals: cardiac output and heart rate rise; SaO₂ stays normal.",
      "Oxygen colours: darker blood than usual in the right heart.",
      "Lower the haemoglobin further: output climbs more.",
    ],
  },

  pregnancy: {
    tagline: "more blood, faster heart, open vessels",
    site: (s) => (s.trimester === "third" && s.supine === "supine" ? ["body", "blood", "cavae"] : ["body", "blood"]),
    what: "Pregnancy reshapes the circulation to supply the womb (uterus) and the placenta: more blood, a faster heart, relaxed vessels and a higher output, building up through the trimesters.",
    how: [
      "Hormones relax the arteries and veins, and the placenta adds a wide, low-resistance path: resistance falls by up to a third.",
      "The kidneys retain salt and water: blood volume rises by up to half (about 1.5 L by the third trimester), held at low pressure in the relaxed veins.",
      "The heart beats 10–20 bpm faster, enlarges slightly and pumps 30–50 % more.",
      "Mother and baby together use more oxygen.",
      { text: "Lying on her back late in pregnancy, the heavy uterus presses on the inferior vena cava (the large vein from the legs and belly), choking off return to the heart: output and pressure fall. Turning onto the left side relieves it.", when: CAVAL },
    ],
    affects: [
      { part: "blood", what: "volume rises by up to half", why: "hormones make the kidneys retain salt and water" },
      { part: "veins", what: "relax and hold the extra blood at low pressure", why: "pregnancy hormones relax their walls" },
      { part: "cavae", what: "squeezed, so less blood returns to the heart", why: "the uterus presses on the inferior vena cava", when: CAVAL },
      { part: "bodyArteries", what: "relax; resistance falls", why: "hormones, and the low-resistance placenta" },
      { part: "sinusNode", what: "fires 10–20 bpm faster", why: "hormonal changes and the larger demand" },
      { part: "lv", what: "enlarges slightly; stroke volume and output rise", why: "more blood returns to it against a lower resistance" },
      { part: "body", what: "uses more oxygen", why: "the baby, the placenta and the mother's own extra work" },
    ],
    watch: [
      "Vitals: cardiac output and heart rate rise, while blood pressure stays near normal.",
      "Vitals: a larger LV EDV.",
      { text: "Switch Position to supine: cardiac output and blood pressure fall.", when: { trimester: "third" } },
    ],
  },

  thyrotoxicosis: {
    tagline: "excess thyroid hormone revs the body",
    site: ["body"],
    what: "Too much thyroid hormone, usually from an overactive thyroid gland (as in Graves' disease). The hormone speeds up the body's metabolism, and the circulation runs fast to keep up.",
    how: [
      "The hormone acts on the heart directly: the sinus node fires faster and the muscle contracts harder.",
      "The tissues burn more fuel and make more heat; their small arteries open to bring oxygen and shed heat, so resistance falls.",
      "The kidneys retain salt and water, so blood volume rises.",
      "The result is a hyperdynamic circulation: fast, forceful and high-output.",
      { text: "In a thyroid storm everything is pushed further: the rate passes 120 and output nears double normal.", when: { severity: "severe" } },
    ],
    affects: [
      { part: "body", what: "oxygen use rises by half or more", why: "the hormone speeds up metabolism in every tissue" },
      { part: "sinusNode", what: "fires faster", why: "thyroid hormone acts on its pacemaker cells" },
      { part: "lv", what: "contracts harder; EF rises", why: "the hormone strengthens heart muscle" },
      { part: "rv", what: "contracts harder", why: "as for the LV" },
      { part: "bodyArteries", what: "relax; resistance falls", why: "busy tissues need more oxygen and must lose heat" },
      { part: "blood", what: "volume rises", why: "the kidneys retain salt and water" },
      { part: "veins", what: "hold the extra volume", why: "they are the circulation's reservoir" },
    ],
    watch: [
      "Vitals: heart rate and cardiac output well above normal; LV EF at the high end of normal.",
      "ECG strip: a fast but regular sinus rhythm.",
    ],
  },

  sepsis: {
    tagline: "infection opens up the blood vessels",
    site: ["bodyArteries", "veins"],
    what: "The body's overwhelming response to an infection. Inflammatory substances in the blood open up (dilate) the arteries and veins, make the smallest vessels (capillaries) leak, and weaken the heart muscle.",
    how: [
      "The arteries dilate, so resistance falls steeply; the veins dilate and pool blood.",
      "Fluid leaks out of the capillaries into the tissues, so circulating volume falls.",
      "Less blood returns to the heart, and the heart muscle itself is a little weaker (septic myocardial depression).",
      "Fever and the baroreflex speed the heart. Early on, output is high and the skin is warm ('warm' sepsis).",
      { text: "In septic shock the vessels dilate further and mean pressure falls below 65 mmHg despite a racing heart.", when: { severity: "shock" } },
    ],
    affects: [
      { part: "bodyArteries", what: "dilate; resistance falls by about half", why: "inflammatory substances relax their walls" },
      { part: "veins", what: "dilate and pool blood", why: "the same inflammation" },
      { part: "blood", what: "circulating volume falls", why: "fluid leaks out of the capillaries into the tissues" },
      { part: "lv", what: "underfilled and slightly weaker", why: "less blood returns, and inflammation depresses the muscle" },
      { part: "rv", what: "slightly weaker", why: "as for the LV" },
      { part: "sinusNode", what: "fires much faster", why: "fever, and the reflex responding to low pressure" },
      { part: "nerves", what: "the baroreflex drives the heart and tightens what vessels it can", why: "pressure sensors detect the falling pressure" },
      { part: "body", what: "uses more oxygen", why: "fever and inflammation raise metabolism" },
    ],
    watch: [
      "Vitals: heart rate high, blood pressure low, cardiac output normal or high.",
      "Vitals: a small LV EDV, because the heart is underfilled.",
      { text: "Vitals: blood pressure near 70/45 despite a heart rate over 150.", when: { severity: "shock" } },
    ],
  },

  "av-fistula": {
    tagline: "artery drains straight into a vein",
    site: ["bodyArteries", "veins"],
    what: "A direct connection between an artery and a vein, made on purpose in the arm for kidney dialysis or caused by an injury. Blood takes the short cut and skips the tissues.",
    how: [
      "Arterial blood pours straight into a vein, bypassing the tiny vessels of the tissues.",
      "The tissues still need their own supply, so the heart must pump the fistula flow on top of its normal output.",
      "More blood returns to the right heart, and the kidneys retain salt and water, so blood volume rises.",
      "Over months both ventricles enlarge to handle the extra volume; a very large fistula can cause heart failure (high-output failure).",
      "Fistula blood keeps its oxygen, so blood returning to the heart is redder than usual.",
    ],
    affects: [
      { part: "body", what: "fistula flow bypasses the tissues, whose own supply must be kept up", why: "the short cut offers far less resistance than their small vessels" },
      { part: "blood", what: "volume rises", why: "the kidneys retain salt and water to keep the pressure up" },
      { part: "veins", what: "carry extra flow back, rich in oxygen", why: "fistula blood has skipped the tissues" },
      { part: "lv", what: "enlarges and pumps a larger stroke volume", why: "it supplies the fistula flow on top of normal output" },
      { part: "rv", what: "fills more and pumps more", why: "the extra flow returns through the right heart and lungs" },
      { part: "nerves", what: "the baroreflex holds the pressure", why: "the fistula drains the arteries" },
    ],
    watch: [
      "Vitals: cardiac output and LV stroke volume rise; LV EDV is large.",
      "Oxygen colours: blood returning to the right heart is redder than usual.",
      "Raise the fistula flow: the heart enlarges further.",
    ],
  },

  fever: {
    tagline: "heat speeds the heart",
    site: ["body"],
    what: "A raised body temperature, set by the brain in response to infection or inflammation. Normal is about 37 °C.",
    how: [
      "Heat speeds the sinus node: each degree adds about 10 beats per minute.",
      "Warmer tissues burn more fuel: oxygen use rises about 10 % per degree.",
      "Skin vessels open to shed heat, so resistance falls a little.",
      "The faster heart has less time to fill, so each beat is a little smaller, but output rises.",
    ],
    affects: [
      { part: "body", what: "oxygen use rises about 10 % per degree", why: "warmer tissues burn more fuel" },
      { part: "sinusNode", what: "fires faster, about 10 bpm per degree", why: "heat speeds its pacemaker cells" },
      { part: "bodyArteries", what: "skin vessels widen; resistance falls slightly", why: "the body sheds heat through the skin" },
      { part: "lv", what: "fills a little less per beat; output rises", why: "less time between beats to fill" },
    ],
    watch: [
      "Vitals: heart rate rises with temperature.",
      "Vitals: LV stroke volume falls slightly while cardiac output rises.",
    ],
  },

  age: {
    tagline: "stiffer arteries, slower-relaxing heart",
    site: ["aorta", "lv"],
    what: "Normal ageing of the heart and arteries, from a young-adult (30-year-old) baseline. The arteries stiffen, and the LV thickens a little and relaxes more slowly.",
    how: [
      "The aorta and large arteries lose their elastic stretch. Each beat meets a stiffer pipe, so systolic pressure rises and diastolic falls: the pulse pressure widens.",
      "The pressure wave reflected back from the body returns sooner, lands during systole, and pushes systolic pressure up further.",
      "The LV relaxes more slowly and its wall (especially the septum) thickens a little, so less blood rushes in early in diastole.",
      "The LA contracts harder to top it up: the late (A) filling wave grows and the early (E) wave shrinks, so E/A falls (about 2 at 30, near 1 by 75).",
    ],
    affects: [
      { part: "aorta", what: "stiffens; pulse pressure widens and the reflected wave returns early", why: "elastic fibres wear out and stiffer tissue replaces them" },
      { part: "bodyArteries", what: "stiffen and narrow slightly; resistance rises a little", why: "the same wear in their walls" },
      { part: "lv", what: "relaxes more slowly and is a little stiffer; filling pressure rises", why: "ageing muscle, pumping into stiffer arteries" },
      { part: "septum", what: "thickens", why: "slow muscle growth with age, most marked in the septum" },
      { part: "la", what: "contracts harder; its pressure rises a little", why: "it must push in more of the LV's filling" },
    ],
    watch: [
      "Vitals: higher systolic and lower diastolic pressure (a wide gap); mitral E/A falls towards 1.",
      "Pressure chart: the aortic line peaks higher and falls lower between beats.",
      "Echo report: a thicker septum (IVSd).",
    ],
  },

  "body-size": {
    tagline: "heart and vessels scale with the body",
    site: ["body"],
    what: "Height, weight and sex. Together they set the body surface area (BSA), and the heart, vessels and blood volume scale with it: a bigger body has a bigger heart and more blood.",
    how: [
      "Chambers, vessels and blood volume are sized in proportion to the body surface area (about 1.9 m² for an average man).",
      "Volumes and output follow the body: a small woman's LV holds about 100 mL, an average man's about 140 mL.",
      "Pressures stay normal, because bigger vessels also resist flow less.",
      { text: "Women's hearts are about 10 % smaller for the same body size, and their haemoglobin is a little lower.", when: { sex: "female" } },
    ],
    affects: [
      { part: "body", what: "oxygen use scales with body size", why: "more tissue to supply" },
      { part: "lv", what: "volumes and stroke volume scale with body size", why: "the heart grows to match the body it supplies" },
      { part: "rv", what: "scales with body size", why: "as for the LV" },
      { part: "la", what: "scales with body size", why: "as for the LV" },
      { part: "ra", what: "scales with body size", why: "as for the LV" },
      { part: "aorta", what: "larger or smaller in proportion", why: "vessels grow with the body" },
      { part: "bodyArteries", what: "hold more and resist less in a larger body", why: "more and wider vessels" },
      { part: "veins", what: "hold more blood in a larger body", why: "as for the arteries" },
      { part: "lungVessels", what: "scale with body size", why: "as for the arteries" },
      { part: "blood", what: "volume scales with body size", why: "a bigger body needs more blood to fill its vessels" },
      { part: "blood", what: "haemoglobin a little lower", why: "male hormones drive more red-cell production", when: { sex: "female" } },
    ],
    watch: [
      "Vitals: LV EDV, stroke volume and cardiac output follow body size; blood pressure stays normal.",
      "Try a small woman (158 cm, 52 kg): a smaller heart pumping about 4 L/min.",
    ],
  },

  athlete: {
    tagline: "big, slow, efficient heart",
    site: ["lv", "rv", "la", "ra"],
    what: "The healthy heart of a trained endurance athlete (a runner, cyclist or rower). Years of training enlarge all four chambers in proportion and slow the resting heart, while function stays normal.",
    how: [
      "Training repeatedly demands a high output; the heart responds by enlarging all four chambers, and the LV wall thickens a little.",
      "Training also expands the blood volume, keeping the larger heart filled.",
      "Strong vagal tone slows the resting heart, to 40–55 bpm in elite athletes; a long PR interval (a slow AV node) is common and harmless.",
      "A big stroke volume at a slow rate gives a normal resting output.",
      "The arteries are more elastic too, so the big beats don't push blood pressure up.",
    ],
    affects: [
      { part: "lv", what: "enlarges, walls slightly thicker; large stroke volume with normal EF", why: "adapts to years of high-output training" },
      { part: "rv", what: "enlarges in proportion", why: "as for the LV" },
      { part: "la", what: "enlarges in proportion", why: "as for the LV" },
      { part: "ra", what: "enlarges in proportion", why: "as for the LV" },
      { part: "nerves", what: "strong vagal tone", why: "an adaptation to training" },
      { part: "sinusNode", what: "fires slowly at rest", why: "vagal tone" },
      { part: "avNode", what: "conducts more slowly (a longer PR)", why: "vagal tone" },
      { part: "blood", what: "volume rises", why: "training expands the plasma and red cells; the kidneys retain more salt and water" },
      { part: "veins", what: "hold the extra blood", why: "they are the circulation's reservoir" },
      { part: "aorta", what: "more elastic", why: "trained arteries stay compliant, so big beats don't spike the pressure" },
      { part: "bodyArteries", what: "more elastic", why: "as for the aorta" },
    ],
    watch: [
      "Vitals: slow heart rate, large LV stroke volume and LV EDV, normal EF.",
      "QRS · PR: a long PR.",
      "A large heart in every chamber (try the A4C view); echo report: large LVIDd with slightly thick walls (IVSd, PWTd).",
    ],
  },

  valsalva: {
    tagline: "straining against a closed throat",
    site: ["lungs"],
    what: "Breathing out hard against a closed throat, as when lifting something heavy. Doctors use it as a bedside test. Here the strain is held for 15 s in every 45 s.",
    how: [
      "Phase I: chest pressure rises suddenly and squeezes the aorta, so blood pressure jumps for a few beats.",
      "Phase II: the high chest pressure blocks blood returning from the veins; the heart fills less, stroke volume and pulse pressure fall, and the baroreflex speeds the heart.",
      "Phase III: on release, the chest pressure comes off the aorta and blood pressure dips briefly.",
      "Phase IV: the dammed-up blood rushes back into a heart and arteries the reflex has tightened: blood pressure overshoots and the reflex slows the heart.",
      "The strain is also a provocation: it worsens the outflow obstruction of hypertrophic cardiomyopathy (HCM) by shrinking the LV, and on release it pushes blood right to left through a patent foramen ovale (PFO, a flap between the atria).",
    ],
    affects: [
      { part: "veins", what: "return to the heart is blocked during the strain, then rushes back", why: "venous blood cannot enter a high-pressure chest" },
      { part: "rv", what: "fills less during the strain", why: "less blood returns from the body" },
      { part: "lv", what: "fills less during the strain; stroke volume falls", why: "less blood reaches it through the lungs" },
      { part: "aorta", what: "pressure jumps, falls, dips and overshoots across the four phases", why: "chest pressure squeezes it directly, and its filling follows the veins" },
      { part: "nerves", what: "the baroreflex fights each change", why: "pressure sensors in the aorta and neck follow the swings" },
      { part: "sinusNode", what: "speeds up during the strain, slows after release", why: "the reflex responds to falling, then overshooting, pressure" },
    ],
    watch: [
      "Pressure chart through a cycle: the jump, the fall, the dip and the overshoot.",
      "Vitals: heart rate climbs during the strain and drops after release.",
      "Volume chart: the LV and RV shrink during the strain.",
      "Combine with PFO or HCM to see the provocation.",
    ],
  },
};
