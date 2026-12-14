import type { Explanation } from "../types";

const TYPE_A = { type: "a" } as const;
const BLEED = { type: "a", tamponade: "yes" } as const;

export const VESSELS: Record<string, Explanation> = {
  "systemic-vascular-resistance": {
    tagline: "how tightly the small arteries clamp",
    site: ["bodyArteries"],
    what: "The resistance of the body's smallest arteries (arterioles), set by how tightly their muscular walls squeeze. High resistance causes high blood pressure; low resistance (vasodilation) is seen in sepsis and with some drugs.",
    how: [
      "The heart pumps into a tree of arteries that ends in millions of arterioles; their squeeze sets how hard it is for blood to flow on into the tissues.",
      "Mean blood pressure is roughly cardiac output times this resistance: raising the resistance raises the pressure, lowering it lowers the pressure.",
      "A higher aortic pressure is a heavier load for the LV (afterload): it ejects a little less each beat and ends systole fuller.",
      "Lower resistance lets the LV empty more easily, but blood pressure falls.",
    ],
    affects: [
      { part: "aorta", what: "pressure rises with high resistance and falls with low", why: "blood drains out of it more slowly through tighter arterioles" },
      { part: "lv", what: "systolic pressure rises; it ejects a little less and ends systole fuller", why: "it must push against a higher aortic pressure (afterload)" },
    ],
    watch: [
      "Vitals: blood pressure follows the slider; cardiac output moves a little the other way.",
      "Pressure chart: the LV and aortic lines rise or fall together.",
      "PV loop: higher resistance makes it taller and narrower.",
    ],
  },

  "aortic-stiffness": {
    tagline: "stiff arteries, wide pulse pressure",
    site: ["aorta"],
    what: "The aorta and large arteries lose their stretch, with age, high blood pressure or diabetes. A stiff aorta cushions each beat less.",
    how: [
      "Normally the aorta balloons slightly with each beat, storing part of the stroke, then recoils in diastole to keep blood moving (an elastic reservoir).",
      "A stiff aorta can store little, so each stroke raises its pressure more: a higher systolic pressure.",
      "With less stored, there is less recoil in diastole, so pressure falls lower between beats: a lower diastolic pressure.",
      "The gap between them, the pulse pressure, widens, and the LV must reach a higher peak every beat.",
    ],
    affects: [
      { part: "bodyArteries", what: "stiffer too; pressure swings more with each beat", why: "the large arteries age along with the aorta" },
      { part: "lv", what: "reaches a higher systolic pressure every beat", why: "it ejects into a stiffer aorta" },
    ],
    watch: [
      "Vitals: higher systolic and lower diastolic blood pressure.",
      "Pressure chart: the aortic line peaks higher and falls lower between beats.",
      "Raise the compliance above 100 % for a young, elastic aorta.",
    ],
  },

  "wave-reflection": {
    tagline: "the pulse bounces back early",
    site: ["aorta"],
    what: "Each beat sends a pressure wave down the arteries, and part of it bounces back from branches and small arteries. When it returns matters: an early return adds to the LV's load.",
    how: [
      "The wave travels out, reflects at branch points and narrow arterioles, and returns to the heart.",
      "In young, elastic arteries it travels slowly and returns in diastole, propping up diastolic pressure.",
      "In stiff arteries it travels fast and returns in late systole, while the LV is still ejecting: it adds a late boost to systolic pressure.",
      "The LV must then push against the returning wave, which raises its pressure and work.",
      "The reflection coefficient sets how much returns (0.5 is half); the return time sets when.",
    ],
    affects: [
      { part: "bodyArteries", what: "send part of each pressure wave back", why: "branch points and narrow arterioles reflect it" },
      { part: "lv", what: "systolic pressure rises", why: "it ejects against the returning wave" },
    ],
    watch: [
      "Pressure chart: a late shoulder or second peak on the aortic line during systole.",
      "Vitals: systolic blood pressure rises.",
      "Lengthen the return time so the wave arrives after the aortic valve shuts: the systolic boost fades.",
    ],
  },

  "aortic-root-dilation": {
    tagline: "widened aortic root",
    site: ["aorticRoot"],
    what: "The first part of the aorta, the root that holds the aortic valve, is wider (or narrower) than usual. A wide root is typical of Marfan syndrome (an inherited weakness of connective tissue), a two-leaflet aortic valve, or long-standing high blood pressure.",
    how: [
      "The valve's three cusps hang from the root wall.",
      "As the root widens it pulls the cusps apart, so they no longer meet in the middle; past about 8 mm wider than normal a central leak appears, growing with the diameter.",
      "The leak is aortic regurgitation: blood falls back into the LV in diastole.",
      { text: "Marfan syndrome also makes the mitral leaflets floppy, so one bulges back into the LA (prolapse) and leaks a little.", when: { cause: "marfan" } },
    ],
    affects: [
      { part: "aortic", what: "a central leak in diastole", why: "the widened root pulls the cusps apart" },
      { part: "lv", what: "fills more, receiving the leak", why: "blood falls back from the aorta every diastole" },
      { part: "mitral", what: "a leaflet bulges into the LA and leaks a little", why: "Marfan syndrome weakens the leaflets' connective tissue", when: { cause: "marfan" } },
    ],
    watch: [
      "The wide root just above the aortic valve (try the PLAX echo view).",
      "With flow jets on, a central jet back into the LV during diastole.",
      { text: "The bulging mitral leaflet.", when: { cause: "marfan" } },
      "Set a negative change for a smaller root: no leak.",
    ],
  },

  coarctation: {
    tagline: "narrowed aorta beyond the arch",
    site: ["aorticIsthmus"],
    what: "A narrowing of the aorta just past the branch to the left arm (the isthmus), present from birth. It often comes with a two-leaflet aortic valve.",
    how: [
      "The arteries to the head and arms leave the aorta before the narrowing; those to the gut and legs leave after it.",
      "The LV must push blood through the narrowing, so pressure upstream rises: high blood pressure in the arms.",
      "Beyond the narrowing the pulse arrives weaker and later: low, delayed pressure in the legs.",
      "Over time the LV wall thickens and contracts harder against the high pressure.",
    ],
    affects: [
      { part: "aorta", what: "pressure before the narrowing rises", why: "blood must be forced through the narrow segment" },
      { part: "bodyArteries", what: "high pressure in the arms and head, low delayed pressure in the legs", why: "the narrowing sits between their branches" },
      { part: "lv", what: "walls thicken and contract harder", why: "it pumps against a long-standing high pressure" },
    ],
    watch: [
      "The narrowing drawn on the aorta beyond the arch.",
      "Vitals: high blood pressure (measured before the narrowing, as in the arm); the pressure chart shows a high aortic line.",
      "Thick LV walls (try the short-axis cut).",
    ],
  },

  "aortic-dissection": {
    tagline: "torn aortic wall, two channels",
    site: (s) => (s.type === "a" ? ["aorticRoot"] : ["aorticIsthmus"]),
    what: "A tear in the aorta's inner lining lets blood force its way into the wall and split it, making a false channel beside the true one. Type A involves the ascending aorta near the heart; type B starts beyond the arch.",
    how: [
      "Blood surges through the tear and splits the layers of the wall along the aorta, leaving a flap between the true and false channels.",
      "The split wall is stiffer, so the pulse pressure widens a little.",
      { text: "Starting near the root, it can undermine the aortic valve's support, so the valve suddenly leaks (acute aortic regurgitation).", when: TYPE_A },
      { text: "It can also bleed into the pericardial sac and squeeze the heart (tamponade); the pressure reflex speeds the heart to hold blood pressure.", when: BLEED },
      { text: "Type B usually strikes people with long-standing high blood pressure, and pain raises it further.", when: { type: "b" } },
    ],
    affects: [
      { part: "aorta", what: "a flap splits it into true and false channels; the wall stiffens", why: "blood tracks between the layers of the wall" },
      { part: "aortic", what: "leaks in diastole", why: "the tear undermines the cusps' attachment to the root", when: TYPE_A },
      { part: "lv", what: "suddenly fills more, at higher pressure", why: "it receives the leak with no time to stretch", when: TYPE_A },
      { part: "bodyArteries", what: "resistance rises; blood pressure is high", why: "high blood pressure usually underlies type B, and pain adds to it", when: { type: "b" } },
      { part: "pericardium", what: "fills with blood under pressure (tamponade)", why: "the dissection leaks into the sac around the root", when: BLEED },
      { part: "nerves", what: "the pressure reflex speeds the heart and tightens the vessels", why: "to hold blood pressure as the squeezed heart pumps less", when: BLEED },
    ],
    watch: [
      { text: "The dissection flap inside the aorta, starting just above the valve.", when: TYPE_A },
      { text: "The dissection flap inside the aorta, starting beyond the arch.", when: { type: "b" } },
      { text: "With flow jets on, a jet back into the LV during diastole; the pressure chart shows the aortic line falling steeply between beats.", when: TYPE_A },
      { text: "Anatomical colours: a dark red layer of blood in the sac; vitals: pericardial pressure.", when: BLEED },
      { text: "Vitals: high blood pressure.", when: { type: "b" } },
    ],
  },

  "venous-capacitance": {
    tagline: "how much blood the veins hold",
    site: ["veins"],
    what: "The body's veins hold about two-thirds of the blood, as a reservoir. Widening them (venodilation: nitrate drugs, heat, sepsis) lets them hold more; tightening them (venoconstriction, as after blood loss) pushes blood back to the heart.",
    how: [
      "Veins are floppy, so they hold a lot of blood at low pressure; only the blood beyond what fills them slack pushes back towards the heart.",
      "More capacity parks more blood in the veins, so less returns to the right heart and the filling pressure falls.",
      "The ventricles fill less (lower preload, the stretch before each beat), and a less-filled heart pumps less each beat: output and blood pressure fall.",
      "Less capacity does the opposite: more blood returns, and filling and output rise.",
    ],
    affects: [
      { part: "ra", what: "filling pressure falls with more capacity, rises with less", why: "less (or more) blood returns from the veins" },
      { part: "lv", what: "fills less and ejects a smaller stroke (or more and larger)", why: "a less-filled ventricle pumps a smaller stroke" },
      { part: "aorta", what: "blood pressure falls with more capacity, rises with less", why: "it follows the heart's output" },
    ],
    watch: [
      "Volume chart: smaller LV and RV volumes with more capacity.",
      "Vitals: LV EDV, stroke volume and blood pressure fall; move the slider below zero to see them rise.",
      "PV loop: shifts left and narrows.",
    ],
  },
};
