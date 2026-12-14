import type { Explanation } from "../types";

export const TISSUE: Record<string, Explanation> = {
  "calcium-handling": {
    tagline: "the calcium pulse behind each beat",
    site: ["lv", "rv"],
    what: "Each beat, a brief surge of calcium inside every heart muscle cell (the calcium transient) switches contraction on. How big the surge is sets how hard the cell squeezes; how long it lasts sets how long the squeeze lasts.",
    how: [
      "The electrical signal opens calcium channels, and the cell's own store releases a burst of calcium.",
      "Calcium lets the muscle proteins grip and pull; when it is pumped away again, the muscle relaxes.",
      "Amplitude (the size of the surge) becomes the ventricles' contractility. Below 100 % both squeeze more weakly (the default 70 % gives a mildly weak heart); above 100 % they squeeze harder.",
      "Duration becomes how long contraction lasts: longer means a longer ejection, later relaxation and less time to fill.",
      "A weak heart from other causes turns the same contractility setting, and a long action potential the same duration setting, so the model cannot tell a calcium fault from those.",
    ],
    affects: [
      { part: "lv", what: "contracts more weakly or more strongly; EF and stroke volume follow", why: "contractility follows the size of the calcium surge" },
      { part: "lv", what: "contraction lasts longer or shorter; relaxation starts later or earlier", why: "the muscle stays switched on while calcium stays high" },
      { part: "rv", what: "contracts more weakly or strongly, for longer or shorter", why: "the same cells, the same calcium signal" },
    ],
    watch: [
      "Vitals: lower the amplitude and LV EF, stroke volume and blood pressure fall.",
      "PV loop: narrower at low amplitude, its left (end-systolic) edge moving to larger volumes.",
      "Pressure chart: a longer duration stretches out the LV pressure peak.",
    ],
  },

  "length-tension": {
    tagline: "stretch makes muscle pull harder",
    site: ["lv", "rv"],
    what: "Heart muscle pulls harder when it is stretched further before a beat: the Frank–Starling law, which lets a fuller heart pump out more. This sets how steeply force rises with stretch, a property of the sarcomeres (the tiny contracting units in each muscle cell).",
    how: [
      "A fuller ventricle stretches its sarcomeres; at greater length the muscle proteins respond more strongly to the same calcium.",
      "So the more blood comes in, the more goes out: the heart matches its output to its filling, beat by beat.",
      "At 0 the model keeps only the stretch response built into its chamber model. Above 0, each beat's force also follows how full the LV was (1 is the normal extra response); below 0, a fuller heart beats weaker, as in a badly failing heart.",
      "At normal filling it changes almost nothing: it shows when the filling changes.",
    ],
    affects: [
      { part: "lv", what: "beat strength follows how full it was before the beat", why: "force rises with sarcomere stretch, more steeply at a higher setting" },
      { part: "rv", what: "beat strength follows the same signal", why: "in the model both ventricles take their stretch factor from the LV's filling" },
    ],
    watch: [
      "Change the filling (Blood volume, Posture or a diuretic) and watch the stroke volume: it follows the filling more steeply at a higher setting.",
      "PV loop: with extra filling, the loop widens more at a higher setting.",
    ],
  },

  "titin-collagen-stiffness": {
    tagline: "how stiff the relaxed muscle is",
    site: ["lv", "rv"],
    what: "Even relaxed, heart muscle resists being stretched. The giant spring protein titin inside each cell and the collagen mesh between cells set this passive stiffness, which decides how easily the ventricles fill.",
    how: [
      "In diastole (when the heart relaxes and fills) the incoming blood must stretch the ventricle walls.",
      "Stiffer walls need more pressure to take in the same volume, so the ventricles fill less and at higher pressure.",
      "The atria must push harder and their pressures rise; the LV holds less, so stroke volume, output and blood pressure fall (at the default 1.6× the LV holds about a quarter less).",
      "Contraction itself is untouched: this is diastolic dysfunction, a heart that squeezes well but fills poorly.",
      "Scarring, a stiffer form of titin and other causes of a stiff heart all turn this one stiffness setting, so the model cannot tell them apart.",
    ],
    affects: [
      { part: "lv", what: "needs more pressure to fill and holds less", why: "stiffer walls resist stretching" },
      { part: "rv", what: "needs more pressure to fill", why: "the same stiffness applies to its walls" },
      { part: "la", what: "pressure rises", why: "it must push blood into a stiff LV" },
      { part: "ra", what: "pressure rises a little", why: "it must fill a stiff RV" },
    ],
    watch: [
      "Vitals: LA pressure rises; LV EDV, stroke volume and blood pressure fall.",
      "PV loop: narrower, with its bottom (filling) edge curving up steeply.",
      "Echo report: a short mitral DT (deceleration time) and a raised E/e′, the signs of filling against high pressure.",
    ],
  },

  "action-potential-duration": {
    tagline: "how long each electrical beat lasts",
    site: ["lv", "rv"],
    what: "Each heart muscle cell fires an electrical pulse, the action potential, that holds it switched on for a while before it resets (repolarises). Its length shows on the ECG as the QT interval and sets how long each contraction lasts.",
    how: [
      "A longer action potential keeps calcium flowing in for longer, so the muscle stays contracted longer.",
      "On the ECG the T wave (the ventricles resetting) comes later: the QT interval lengthens.",
      "Ejection lasts longer and relaxation starts later, leaving less time to fill: the early filling wave shrinks and the atrial kick does more of the work.",
      "The model turns the same contraction-duration setting as the calcium transient's duration, so it cannot tell the two apart.",
      "In life a long QT (inherited or from some medicines) can trigger a dangerous fast rhythm; the model does not produce that rhythm on its own.",
    ],
    affects: [
      { part: "lv", what: "contracts for longer; relaxation starts later and filling time shrinks", why: "each cell stays electrically switched on longer" },
      { part: "rv", what: "contracts for longer", why: "as for the LV" },
    ],
    watch: [
      "ECG strip: the T wave sits further from the QRS (a longer QT).",
      "Pressure chart: a broader LV pressure peak.",
      "Vitals: mitral E/A falls as the duration rises.",
    ],
  },

  "fibre-architecture": {
    tagline: "the spiral of fibres in the wall",
    site: ["lv"],
    what: "The LV's muscle fibres wind around it in a spiral whose angle turns through the wall, from one direction on the inside to the opposite on the outside (about 120° in all). This setting changes that span, in the drawn motion only.",
    how: [
      "Because inner and outer fibres run in opposite spirals, contraction wrings the LV like a towel: the apex twists against the base, and the base pulls down towards the apex.",
      "A smaller span (the default 90°) gives less twist and less long-axis shortening; the drawn wall moves inwards more instead.",
      "A larger span gives more twist and more long-axis shortening.",
      "The circulation model has no fibres, so the pumping numbers (EF, stroke volume, pressures) do not change.",
    ],
    affects: [
      { part: "lv", what: "twists, and shortens along its long axis, less or more", why: "the fibre spiral turns each contraction into twist and shortening" },
      { part: "rv", what: "its drawn long-axis shortening follows", why: "the drawing applies the same long-axis change to both ventricles" },
    ],
    watch: [
      "The beating heart: the apex twisting against the base.",
      "A long-axis cut: how far the base moves towards the apex.",
      "Echo report: MAPSE and TAPSE (how far the mitral and tricuspid rings move towards the apex) fall with a smaller span and rise with a larger one.",
    ],
  },

  "elastic-recoil": {
    tagline: "springs open to suck blood in",
    site: ["lv"],
    what: "A contracting LV compresses springy titin in its muscle and winds up a twist. As it relaxes these spring back, so the LV opens by itself and briefly sucks blood in from the LA: diastolic suction.",
    how: [
      "At the end of systole the LV is small, and its stored spring energy is greatest.",
      "As relaxation begins, the recoil pulls LV pressure down below LA pressure before much blood has entered.",
      "The mitral valve opens onto a bigger pressure difference, so early filling is faster: a taller E wave, which also slows sooner.",
      "The pull fades as the LV fills, so late filling is unchanged. The setting is how hard the spring pulls, in mmHg; at 0 there is none.",
      "Age and a stiff or damaged LV lose much of this recoil, so early filling then relies more on LA pressure.",
    ],
    affects: [
      { part: "lv", what: "pressure dips lower in early diastole", why: "stored spring energy pulls the walls outwards" },
      { part: "mitral", what: "early inflow is faster (a taller E wave)", why: "a bigger LA–LV pressure difference drives it" },
      { part: "la", what: "empties faster early in diastole", why: "the LV draws blood out of it" },
    ],
    watch: [
      "Vitals: mitral E/A rises as you raise the recoil.",
      "Echo report: a taller mitral E and a shorter DT.",
      "Pressure chart: just after the aortic valve closes, the LV line dips further below the LA line.",
    ],
  },

  "blood-inertance": {
    tagline: "the mass of moving blood",
    site: ["mitral", "aortic", "tricuspid", "pulmonary", "aorta"],
    what: "Blood has mass, so it takes force to speed it up and to slow it down: this is inertance. It matters most in the columns of blood moving through the valves and the first part of the aorta.",
    how: [
      "Every beat the heart must start blood moving through each valve, then let it slow again.",
      "More inertance (the default is 200 %) means flow speeds up more slowly and keeps going longer once moving.",
      "The early filling wave through the mitral valve dies away more slowly: its deceleration time lengthens.",
      "The atrial kick is a short push, and a heavier column barely responds to it, so the A wave shrinks.",
      "Less inertance gives sharper, quicker flow waves.",
    ],
    affects: [
      { part: "mitral", what: "the filling waves change shape: a longer deceleration time, a smaller A wave", why: "the heavier blood column takes longer to start and to stop" },
      { part: "tricuspid", what: "filling waves are slower, as at the mitral valve", why: "the same inertia" },
      { part: "aortic", what: "ejection flow builds more slowly", why: "the LV must speed up a heavier column" },
      { part: "pulmonary", what: "ejection flow builds more slowly", why: "the RV must speed up a heavier column" },
      { part: "aorta", what: "its blood resists sudden changes in flow", why: "it must be pushed into motion each beat" },
    ],
    watch: [
      "Echo report: mitral DT lengthens and A falls as inertance rises.",
      "Vitals: mitral E/A rises with inertance.",
    ],
  },

  "leaflet-dynamics": {
    tagline: "how fast the leaflets swing",
    site: ["mitral", "aortic", "tricuspid", "pulmonary"],
    what: "Valve leaflets have stiffness and mass, so they take a moment to swing open and shut once the pressure across them reverses. This sets how quickly all four valves respond.",
    how: [
      "A valve opens when the pressure behind it rises above the pressure in front, and closes when that reverses.",
      "Slow leaflets (the default 40 %, as if thickened or stiff) lag: flow starts a little late and builds more gradually.",
      "They also close late, so a little blood leaks back before they seal; the right-sided valves leak back most.",
      "Fast leaflets (above 100 %) snap open and shut with almost no delay and no backflow.",
    ],
    affects: [
      { part: "mitral", what: "opens and closes late; a little blood leaks back at closure", why: "stiff, heavy leaflets lag behind the pressure change" },
      { part: "aortic", what: "opens late; a little blood leaks back before it seals, so diastolic pressure dips slightly", why: "as for the mitral valve" },
      { part: "tricuspid", what: "opens and closes late, with a little backflow", why: "the setting applies to all four valves" },
      { part: "pulmonary", what: "closes late, with the most backflow of the four", why: "the low pressures on the right side close it gently" },
    ],
    watch: [
      "The leaflets: they swing more slowly at low speed.",
      "With flow jets on, a small backward puff as each valve shuts at very low speed.",
      "Vitals: diastolic blood pressure dips slightly at low speed.",
    ],
  },

  "epicardial-fat": {
    tagline: "a fat layer on the heart's surface",
    site: ["epicardialFat"],
    what: "A layer of fat lies on the outside of the heart, inside the pericardium (the sac around it), mostly over the ventricles. It is thicker with obesity and metabolic disease such as diabetes.",
    how: [
      "The fat sits between the heart muscle and the sac; it does not squeeze the heart.",
      "It lies between the heart and the ECG electrodes, so the QRS complexes get a little smaller (lower voltage).",
      "The model draws the layer and damps the ECG; pumping is unchanged.",
      "In life it is linked to coronary disease and atrial fibrillation; the model does not include those links.",
    ],
    affects: [
      { part: "epicardialFat", what: "the layer thickens over the ventricles", why: "fat builds up with obesity and metabolic disease" },
    ],
    watch: [
      "The fat layer over the ventricles, clearest in anatomical colours.",
      "ECG strip: slightly smaller QRS complexes as the layer thickens.",
      "A short-axis cut: the layer's thickness around the heart. On a real echo it can be mistaken for a small pericardial effusion.",
    ],
  },

  "heart-axis": {
    tagline: "more upright or more lying down",
    site: ["chest"],
    what: "The heart's long axis, from its base to its apex, points down and to the left, at an angle that varies between people. A tall, thin person tends to have a more upright (vertical) heart; obesity or pregnancy pushes it towards horizontal.",
    how: [
      "The heart hangs in the chest from its great vessels and rests on the diaphragm.",
      "A low diaphragm (a long, narrow chest) lets it hang more upright; a high one (a large abdomen) tips it towards horizontal.",
      "Positive angles turn the drawn heart more vertical, negative ones more horizontal.",
      "Only the drawing turns: the pumping and the ECG strip do not change. In life the ECG's electrical axis turns with the heart.",
    ],
    affects: [
      { part: "chest", what: "the heart sits more vertical or more horizontal", why: "body build sets how high the diaphragm holds it" },
    ],
    watch: [
      "The 3D heart turning within the chest as you move the slider.",
    ],
  },
};
