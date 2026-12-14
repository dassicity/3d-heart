import type { Explanation } from "../types";

const SEPTAL_OBSTRUCTIVE = { type: "septal", obstruction: "yes" } as const;
const MID_OBSTRUCTIVE = { type: "midventricular", obstruction: "yes" } as const;
const OBSTRUCTIVE = { type: ["septal", "midventricular"], obstruction: "yes" } as const;
const LBBB = { lbbb: "yes" } as const;
const AMYLOID = { type: "amyloid" } as const;
const IDIOPATHIC = { type: "idiopathic" } as const;
const GLOBAL = { extent: "global" } as const;
const REGIONAL = { extent: "regional" } as const;
const ADVANCED = { stage: "advanced" } as const;

export const STRUCTURE: Record<string, Explanation> = {
  "population-shape": {
    tagline: "how healthy hearts differ",
    site: ["lv", "rv"],
    what: "Healthy hearts differ in size and shape. These sliders move the ten main patterns of that variation (shape modes), measured from heart MRI scans of thousands of UK Biobank volunteers.",
    how: [
      "Each slider is one pattern, set in standard deviations (SD) from the average heart: about two in three people lie within 1 SD, and 95 in 100 within 2 SD.",
      "PC1, the biggest pattern, is overall size: −2 SD is a large heart, +2 SD a small one, with the shape unchanged.",
      "The later modes change shape: how round or long the LV is (PC2, PC3, PC4, PC10), how thick its walls are (PC4, PC7, PC10), and how big the RV is (PC5, PC6, PC8, PC9).",
      "The simulator reads a bigger heart as a bigger person: chambers, vessels and blood volume grow together, and resistance to flow falls.",
      "So pressures stay normal, while volumes and flows follow the drawn size.",
    ],
    affects: [
      { part: "lv", what: "size and shape follow the sliders", why: "each mode is a pattern measured in healthy hearts" },
      { part: "rv", what: "size follows the sliders, mostly PC1, PC5, PC6 and PC9", why: "as for the LV" },
      { part: "la", what: "scales with the heart", why: "a bigger heart is read as a bigger person, so every chamber grows with it" },
      { part: "ra", what: "scales with the heart", why: "as for the LA" },
      { part: "blood", what: "volume scales with the heart", why: "a bigger person has more blood" },
      { part: "aorta", what: "holds more blood and stretches more easily in a big heart (the reverse in a small one)", why: "a bigger person has larger arteries" },
      { part: "bodyArteries", what: "resistance falls in a big heart and rises in a small one", why: "so blood pressure stays normal while flow follows the heart's size" },
      { part: "veins", what: "hold more blood in a big heart", why: "a bigger person has larger veins" },
      { part: "lungVessels", what: "hold more blood and resist flow less in a big heart", why: "as for the body's vessels, so lung pressures stay normal" },
    ],
    watch: [
      "The heart grows, shrinks or changes shape as you move each slider; PC1 changes it most.",
      "Vitals: LV EDV, stroke volume and cardiac output follow the size (at PC1 −2 SD the EDV is about 205 mL; normal is about 140), while blood pressure and EF stay normal.",
      "Volume chart: the RV curve moves apart from the LV's with PC5, PC6 and PC9.",
    ],
  },

  "lv-geometry": {
    tagline: "LV walls and cavity, set by hand",
    site: ["lv"],
    what: "Sets the LV's build directly: how thick the septum and the outer (free) wall are, how large the cavity is, and how round. It shows what shape alone does to filling and pumping.",
    how: [
      "Thicker walls are stiffer, so the LV needs more pressure to fill; they also squeeze a little harder.",
      "Thick walls around a normal cavity are concentric remodelling, as high blood pressure builds; a large cavity with normal walls is eccentric, as a leaking valve builds.",
      "A septum much thicker than the free wall is asymmetric, as in hypertrophic cardiomyopathy.",
      "A bigger cavity with the same muscle ejects about the same stroke volume from more blood, so the EF (the share ejected) falls.",
      "When the cavity is set larger, the kidneys retain salt and water to keep it filled.",
      "Sphericity makes the LV rounder, as failing hearts become, or longer and narrower.",
    ],
    affects: [
      { part: "septum", what: "thickens or thins with the septal setting", why: "muscle is added or taken away" },
      { part: "lv", what: "the free wall thickens or thins; thicker walls fill at higher pressure and contract slightly harder", why: "more muscle is stiffer and a little stronger" },
      { part: "lv", what: "the cavity grows or shrinks, and becomes rounder or longer; a larger cavity has a lower EF", why: "the same squeeze ejects a smaller share of more blood" },
      { part: "blood", what: "circulating volume rises when the cavity is set larger", why: "the kidneys retain salt and water to fill the bigger LV" },
    ],
    watch: [
      "The walls in the short-axis cut or PSAX, and IVSd, PWTd and LVIDd in the echo report.",
      "Vitals: LV EDV and EF as you change the cavity size.",
      "PV loop: it moves right as the cavity grows, and its filling side steepens as the walls thicken.",
    ],
  },

  "hypertensive-heart": {
    tagline: "thick, stiff LV from high pressure",
    site: ["lv"],
    what: "Years of high blood pressure make the LV pump against a heavy load. Its wall thickens and stiffens, while its squeeze stays normal.",
    how: [
      "The body's small arteries narrow and the large ones, the aorta included, stiffen, so blood pressure runs high.",
      "The LV must build that pressure every beat; over years its wall thickens (concentric hypertrophy) to cope.",
      "The thick wall relaxes slowly and stiffly, so less blood enters early in diastole (when the heart relaxes and fills), and the LA pushes harder at the end (a bigger atrial kick).",
      "Filling pressures rise and the LA gradually enlarges.",
      { text: "The kidneys retain salt and water, which adds to the load.", when: { severity: ["moderate", "severe"] } },
      "The EF stays normal: the trouble is filling, not pumping (diastolic dysfunction).",
    ],
    affects: [
      { part: "bodyArteries", what: "resistance rises and the arteries stiffen", why: "small arteries narrow and thicken after years of high pressure" },
      { part: "aorta", what: "stiffens, so systolic pressure peaks higher and the pulse pressure widens", why: "a stiff aorta cushions each beat less" },
      { part: "lv", what: "walls thicken, relax slowly and fill only at a higher pressure; EF stays normal", why: "muscle grows against a long-standing pressure load, and thick muscle is stiff" },
      { part: "la", what: "contracts harder, its pressure rises and it enlarges", why: "it must push blood into a stiff LV" },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water", when: { severity: ["moderate", "severe"] } },
    ],
    watch: [
      "Vitals: high blood pressure (about 150/100 at moderate).",
      "Thick LV walls in the short-axis cut, and IVSd and PWTd in the echo report.",
      "Vitals: mitral E/A falls as the atrial (A) wave grows; E/e′ in the echo report rises.",
      { text: "Vitals: LA pressure above the normal 5–12 mmHg.", when: { severity: "severe" } },
    ],
  },

  hcm: {
    tagline: "thick, stiff, overactive muscle",
    site: (s) =>
      s.type === "apical"
        ? ["seg13", "seg14", "seg15", "seg16", "seg17"]
        : s.type === "midventricular"
          ? ["seg7", "seg8", "seg9", "seg10", "seg11", "seg12"]
          : ["septum"],
    what: "An inherited disease of the heart muscle: the LV wall grows thick without an outside cause such as high blood pressure. The thick muscle is stiff, but it squeezes harder than normal.",
    how: [
      "A fault in a gene for one of the proteins that make muscle contract makes the wall thicken, often unevenly (over 15 mm; normal is under 12 mm).",
      { text: "Here the thickening is mostly in the septum, the wall between the ventricles.", when: { type: "septal" } },
      { text: "Here the thickening is at the apex (the tip), leaving a narrow, spade-shaped cavity.", when: { type: "apical" } },
      { text: "Here the thickening is in the middle of the LV.", when: { type: "midventricular" } },
      "The thick muscle relaxes slowly and stiffly, so the LV fills poorly; the LA must push harder, its pressure rises and it enlarges.",
      "The LV contracts hard and empties almost completely, so the EF is high.",
      { text: "As the LV empties, fast flow past the bulging septum drags the front mitral leaflet into the outflow tract (systolic anterior motion, SAM) and blocks it mid-beat. The pulled leaflet also leaks into the LA.", when: SEPTAL_OBSTRUCTIVE },
      { text: "As the LV empties, the thick mid-wall pinches the cavity shut, so a pressure gradient builds between the apex and the outflow.", when: MID_OBSTRUCTIVE },
      { text: "The blockage worsens whenever the LV is smaller or squeezes harder: standing up, dehydration, or drugs that strengthen contraction.", when: OBSTRUCTIVE },
      "The thick muscle outgrows its small blood vessels, so it can run short of blood even with normal coronary arteries.",
    ],
    affects: [
      { part: "lv", what: "walls thick and stiff; relaxes slowly, fills at higher pressure and ejects strongly from a small cavity", why: "inherited overgrowth of the muscle" },
      { part: "la", what: "pressure rises; it contracts harder and enlarges", why: "it must push blood into a stiff LV" },
      { part: "lad", what: "less spare blood flow for the heart muscle (all three coronary territories)", why: "the thick wall outgrows its small vessels, so exertion can cause angina (chest pain from short supply)" },
      { part: "lcx", what: "less spare blood flow", why: "as for the LAD territory" },
      { part: "rca", what: "less spare blood flow", why: "as for the LAD territory" },
      { part: "lvot", what: "narrows during ejection; a pressure gradient builds across it", why: "the bulging septum and the leaflet drawn into it close it off", when: SEPTAL_OBSTRUCTIVE },
      { part: "mitral", what: "the front leaflet swings into the outflow tract, and the valve leaks back into the LA late in systole", why: "fast flow drags the leaflet forwards, so it no longer meets the back leaflet", when: SEPTAL_OBSTRUCTIVE },
      { part: "lvot", what: "receives blood through a pinched mid-cavity, with a gradient below it", why: "the thick mid-wall closes off the cavity late in ejection", when: MID_OBSTRUCTIVE },
      { part: "mitral", what: "its papillary muscles (the muscle stalks that anchor its leaflets) thicken and help narrow the mid-cavity; the valve still seals", why: "they grow from the same thickened mid-wall", when: MID_OBSTRUCTIVE },
    ],
    watch: [
      "The thick wall: try PLAX and the short-axis cut for the septum, A4C for the apex.",
      "Vitals: a high LV EF and a small LV ESV.",
      "PV loop: shifted left (small volumes), with a steep filling side.",
      { text: "The front mitral leaflet swinging into the outflow tract in systole (PLAX or A3C), and with flow jets on, a jet back into the LA.", when: SEPTAL_OBSTRUCTIVE },
      { text: "Echo report: the aortic peak gradient, which here measures the blockage, above 30 mmHg; on the pressure chart the LV line rises above the aortic line.", when: OBSTRUCTIVE },
    ],
  },

  dcm: {
    tagline: "large, thin, weak LV",
    site: ["lv"],
    what: "The LV muscle itself is weak, so the LV stretches into a large, round, thin-walled chamber that pumps poorly. Causes include inherited faults, viruses, alcohol and some cancer drugs; often none is found.",
    how: [
      "Weak muscle ejects only a small share of its blood each beat (a low EF).",
      "The LV stretches to hold more, so even an EF of a third still delivers a near-normal stroke volume.",
      "The kidneys, sensing a weak output, retain salt and water; stress hormones (adrenaline, angiotensin) tighten the arteries to hold blood pressure up.",
      "The rounder LV widens the mitral ring and pulls the leaflets apart, so the valve leaks (functional mitral regurgitation: the leaflets themselves are normal).",
      "A faster heart rate makes the weak muscle weaker still, where a healthy heart would contract harder.",
      { text: "The left bundle branch (the wiring that carries the impulse to the LV) is blocked, so the LV is activated late and out of step: the septum moves first and the outer wall last, wasting effort.", when: LBBB },
    ],
    affects: [
      { part: "lv", what: "enlarges, rounds out and thins; pumps weakly and relaxes a little slowly", why: "the muscle itself is weak" },
      { part: "rv", what: "pumps more weakly and enlarges", why: "the muscle disease often reaches it too" },
      { part: "mitral", what: "leaks back into the LA in systole", why: "the stretched LV pulls the ring wide and the leaflets apart" },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water to keep the weak heart filled" },
      { part: "bodyArteries", what: "resistance rises", why: "stress hormones tighten the arteries to hold blood pressure up" },
      { part: "leftBundle", what: "blocked", why: "the disease often reaches the conduction wiring; the out-of-step beat lowers the EF further", when: LBBB },
    ],
    watch: [
      "A large, round LV with thin walls; the PV loop moves far to the right.",
      "Vitals: a low LV EF (about a third at moderate), large LV EDV and ESV, and a high LA pressure.",
      "With flow jets on, a jet into the LA during systole.",
      { text: "ECG strip: a wide QRS; activation colours: the wave reaches the LV's outer wall last.", when: LBBB },
    ],
  },

  "restrictive-cardiomyopathy": {
    tagline: "stiff walls that stop filling short",
    site: ["lv", "rv"],
    what: "The ventricle walls become very stiff, so they fill fast, then stop short. In amyloidosis, misfolded protein (amyloid) builds up in the heart wall; idiopathic restrictive disease stiffens the muscle with no known cause.",
    how: [
      "Stiff walls let the ventricles take in only a little blood before their pressure shoots up.",
      "Most filling happens in a rush early in diastole and then stops abruptly: a tall E wave that falls fast (a short deceleration time).",
      "Filling pressures rise on both sides, so blood backs up into the lungs and the body's veins.",
      "The atria stretch and enlarge; their own muscle is often diseased too, so the atrial kick (the A wave) fades or vanishes.",
      "The kidneys retain salt and water to keep the stiff ventricles filled.",
      { text: "Amyloid deposits thicken every wall without real muscle growth. The base (near the valves) stops moving first, while the apex keeps moving (apical sparing).", when: AMYLOID },
      { text: "In the idiopathic type the walls stay normal in thickness but are even stiffer.", when: IDIOPATHIC },
    ],
    affects: [
      { part: "lv", what: "a small, stiff cavity that fills only at high pressure and ejects a small stroke volume", why: "stiff walls stop it expanding" },
      { part: "lv", what: "walls thicken; the base moves weakly while the apex is spared, and long-axis shortening falls", why: "amyloid infiltrates the wall, most at the base", when: AMYLOID },
      { part: "rv", what: "stiff, filling only at high pressure; its wall thickens in amyloid", why: "the disease stiffens both ventricles" },
      { part: "la", what: "pressure rises; it enlarges and contracts weakly", why: "it fills a stiff LV, and its own muscle is diseased" },
      { part: "ra", what: "pressure rises and it enlarges; the body's veins back up", why: "it fills a stiff RV" },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water" },
    ],
    watch: [
      "Big atria beside small ventricles (A4C).",
      "Vitals: a high LA pressure, and a small or missing atrial (A) wave in mitral E/A.",
      "Echo report: a short deceleration time and a high E/e′.",
      "Vitals: low blood pressure and cardiac output, as the stiff ventricles take in so little.",
      { text: "Thick walls, and in wall motion colours a hypokinetic base with a normally moving apex; MAPSE falls.", when: AMYLOID },
    ],
  },

  arvc: {
    tagline: "RV muscle replaced by fat and scar",
    site: ["seg18", "seg20", "seg21"],
    what: "An inherited disease in which RV muscle is gradually replaced by fat and scar (fibro-fatty tissue). The RV becomes large, weak and patchily thin, and the scar can set off dangerous rhythms (hence arrhythmogenic).",
    how: [
      "A fault in the proteins that rivet heart cells together (desmosomes) lets RV cells come apart under strain; they die, and fat and scar fill in.",
      "This happens most in three places: the inflow below the tricuspid valve, the apex and the outflow tract (the 'triangle of dysplasia').",
      "Those thin patches move weakly, or bulge outwards while the rest contracts (dyskinesis).",
      "The RV weakens and stretches; its widened ring lets the tricuspid valve leak.",
      "The kidneys retain salt and water to keep the weak RV filled.",
      "The scar can also trigger fast rhythms from the RV (ventricular tachycardia); this setting changes the RV's structure and pumping only.",
    ],
    affects: [
      { part: "rv", what: "enlarges and pumps weakly; its free wall thins", why: "fat and scar replace muscle" },
      { part: "rv", what: "the inflow, apex and outflow patches move weakly or bulge outwards in systole", why: "thin fibro-fatty patches give way to the pressure inside" },
      { part: "tricuspid", what: "leaks back into the RA in systole", why: "the stretched RV widens its ring" },
      { part: "ra", what: "pressure rises", why: "it receives the leak and fills a weak RV" },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water" },
    ],
    watch: [
      "A large RV beside a normal LV (A4C or PSAX).",
      "Wall motion colours: the RV inflow, apex and outflow patches turn from hypokinetic to dyskinetic as severity rises, with small aneurysm bulges.",
      "With flow jets on, a jet into the RA during systole.",
      "Echo report: a low TAPSE (how far the tricuspid ring moves each beat).",
    ],
  },

  myocarditis: {
    tagline: "inflamed, swollen heart muscle",
    site: (s) => (s.extent === "regional" ? ["seg4", "seg5", "seg10", "seg11"] : ["lv"]),
    what: "Inflammation of the heart muscle, usually from a virus, sometimes from an immune reaction or a drug. The swollen muscle is stiffer and contracts poorly.",
    how: [
      "Immune cells attack the infected muscle, and fluid leaks into the wall (oedema, swelling), which thickens it.",
      "Swollen muscle is stiffer and relaxes more slowly, so filling pressures rise.",
      { text: "When the whole heart is inflamed, both ventricles pump weakly and the EF falls.", when: GLOBAL },
      { text: "Often only patches are inflamed, typically the inferolateral wall (the lower back wall), starting from the outer layer. Those segments swell and move weakly while the rest pumps normally.", when: REGIONAL },
      "Most people recover over weeks; a few are left with scar or an enlarged, weak heart.",
    ],
    affects: [
      { part: "lv", what: "stiffer and slower to relax; fills at a higher pressure", why: "swelling and inflammation in the wall" },
      { part: "lv", what: "pumps weakly, with slightly thicker walls", why: "inflammation throughout the muscle", when: GLOBAL },
      { part: "rv", what: "pumps somewhat more weakly", why: "the inflammation reaches it too", when: GLOBAL },
      { part: "lv", what: "the inferolateral segments swell and move weakly; the lateral and apical segments next to them move a little less", why: "patchy inflammation, worst in the lower back wall", when: REGIONAL },
    ],
    watch: [
      "Vitals: the LV EF falls (to about 47 % at moderate global; normal is 55–70 %).",
      "Echo report: MAPSE falls and E/e′ rises.",
      { text: "Wall motion colours: a hypokinetic patch on the lower back wall.", when: REGIONAL },
    ],
  },

  "lv-non-compaction": {
    tagline: "spongy inner layer of the LV wall",
    site: ["seg13", "seg14", "seg15", "seg16", "seg17", "seg11", "seg12"],
    what: "The inner layer of the LV wall stays spongy, a mesh of deep muscle ridges (trabeculations) and gaps, over a thin solid outer layer. It sits mostly at the apex and the side wall.",
    how: [
      "Before birth, the heart wall starts as a spongy mesh that gradually firms up (compacts) into solid muscle; here part of that process stops early.",
      "The spongy layer is deep and the compact layer beneath it thin, mostly at the apex and the lateral (side) wall.",
      "Many people with it pump normally; in others the muscle is weak and the LV fails.",
      "The contractility setting sets that pumping strength: at 100 % the heart pumps normally.",
    ],
    affects: [
      { part: "lv", what: "the compact wall at the apex and side thins under deep trabeculations", why: "the wall never fully compacted" },
      { part: "lv", what: "pumps more weakly when contractility is turned down", why: "in some people the muscle itself is weak" },
    ],
    watch: [
      "The ridged inner layer at the apex and side wall (lower the wall opacity, or try A4C and the apical PSAX level).",
      "Vitals: the LV EF stays normal until you turn contractility down.",
    ],
  },

  "peripartum-cardiomyopathy": {
    tagline: "weak LV around childbirth",
    site: ["lv"],
    what: "Heart failure that starts in the last month of pregnancy or the months after delivery: the LV weakens and enlarges in a woman with no heart disease before.",
    how: [
      "Pregnancy already loads the heart: blood volume rises by up to half, and the arteries relax so the heart can pump more.",
      "Then the LV muscle weakens; the causes are not fully known, but a breakdown product of a pregnancy hormone and inherited factors both play a part.",
      "The weak LV stretches and rounds, and its widened ring lets the mitral valve leak.",
      "With the extra blood volume, filling pressures rise high and fluid backs up into the lungs (breathlessness).",
      "Many women recover within months.",
    ],
    affects: [
      { part: "lv", what: "enlarges, rounds out and pumps weakly", why: "the muscle weakens" },
      { part: "mitral", what: "leaks back into the LA in systole", why: "the stretched LV pulls the ring wide and the leaflets apart" },
      { part: "la", what: "pressure rises high", why: "it fills a weak, overfull LV, and the leak adds to it" },
      { part: "blood", what: "circulating volume is well above normal (500–700 mL extra)", why: "pregnancy hormones make the kidneys retain salt and water, and the failing heart adds to it" },
      { part: "bodyArteries", what: "resistance falls", why: "pregnancy hormones relax the arteries" },
    ],
    watch: [
      "A large, round LV; vitals: a low LV EF and a large LV EDV.",
      "Vitals: a high LA pressure and RVSP, as the pressure backs up through the lungs.",
      "With flow jets on, a jet into the LA during systole.",
    ],
  },

  "chagas-cardiomyopathy": {
    tagline: "parasite-scarred apex and wiring",
    site: ["seg17", "seg13", "seg14", "seg15", "seg16", "seg4", "seg5"],
    what: "Heart disease from Trypanosoma cruzi, a parasite spread by 'kissing bugs' in Latin America. Decades after infection, slow inflammation scars the heart muscle and its wiring.",
    how: [
      "The parasite causes a low-grade inflammation that lasts for years and leaves patches of scar.",
      "The scars favour the apex, where the thinned wall balloons into a narrow-necked aneurysm (a pouch that bulges outwards in systole), and the base of the inferior and inferolateral wall (the bottom and lower back), which moves weakly.",
      "The right bundle branch is often scarred early, so the RV is activated late (right bundle branch block).",
      { text: "Over years the damage spreads: both ventricles weaken, the LV enlarges, and the kidneys retain salt and water.", when: ADVANCED },
    ],
    affects: [
      { part: "seg17", what: "thins and bulges outwards in systole", why: "scar replaces muscle, so the pressure inside pushes it out" },
      { part: "lv", what: "the apical ring around the aneurysm and the base of the inferior and inferolateral wall move weakly", why: "patchy scarring" },
      { part: "rightBundle", what: "blocked", why: "scarring of the conduction wiring" },
      { part: "lv", what: "enlarges and pumps weakly", why: "the scarring spreads through the muscle", when: ADVANCED },
      { part: "rv", what: "pumps more weakly", why: "the disease reaches both ventricles", when: ADVANCED },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water to keep the weak heart filled", when: ADVANCED },
    ],
    watch: [
      "The aneurysm bulge at the apex; wall motion colours: a dyskinetic apex and a hypokinetic base of the lower back wall.",
      "ECG strip: a wide QRS; activation colours: the RV is reached late.",
      { text: "Vitals: a low LV EF and a large LV EDV.", when: ADVANCED },
    ],
  },

  "diffuse-fibrosis": {
    tagline: "collagen stiffens the whole wall",
    site: ["lv"],
    what: "Fine strands of collagen (scar-like fibre) build up between the muscle cells throughout the LV wall, from ageing, high blood pressure, diabetes or storage diseases.",
    how: [
      "The collagen mesh stiffens the wall, so the LV needs a higher pressure to fill.",
      "It also slows relaxation, so less blood enters early in diastole.",
      "With fewer working muscle cells, the squeeze is somewhat weaker.",
      "Filling pressures rise, and the kidneys retain salt and water to keep the stiff LV filled.",
    ],
    affects: [
      { part: "lv", what: "stiffer, slower to relax and somewhat weaker; fills at a higher pressure", why: "collagen between the muscle cells" },
      { part: "la", what: "pressure rises", why: "it must push blood into a stiff LV" },
      { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water" },
    ],
    watch: [
      "Vitals: LA pressure rises; E/e′ in the echo report rises.",
      "PV loop: the filling side steepens.",
      "Vitals: the LV EF falls a little (about 54 % at half extent).",
    ],
  },
};
