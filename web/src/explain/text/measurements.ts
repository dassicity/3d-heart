import type { Measurement, MeasurementId } from "../measurements";

export const MEASUREMENTS: Partial<Record<MeasurementId, Measurement>> = {
  ef: {
    label: "Ejection fraction",
    tagline: "share pumped out each beat",
    what: "The share of the blood in the LV that it pumps out with each beat (EF). An echo works it out from the LV's size at its fullest and its emptiest: by the Cube or Teichholz formula from the M-mode diameters, or from volumes. Normal is about 55–70 %.",
    site: ["lv"],
    low: {
      meaning: "The LV is contracting weakly (systolic dysfunction, or heart failure with reduced EF when below about 40 %). Each beat leaves more blood behind.",
      affects: [
        { part: "lv", what: "enlarges over time and its walls thin", why: "a weak muscle needs a bigger fill to push out a near-normal stroke volume, so the ventricle stretches" },
        { part: "la", what: "pressure rises", why: "blood backs up behind an LV that cannot empty, and the LV's filling pressure climbs" },
        { part: "pulmonaryVeins", what: "pressure rises; fluid can seep into the lungs (breathlessness)", why: "they drain into the high-pressure LA" },
        { part: "aorta", what: "forward output falls and blood pressure tends to fall", why: "less blood leaves the LV each beat" },
        { part: "mitral", what: "can begin to leak (functional MR)", why: "a stretched LV pulls the leaflets apart" },
        { part: "nerves", what: "sympathetic drive and fluid-retaining hormones rise", why: "the body tries to hold blood pressure and output up" },
      ],
      watch: ["The LV beating weakly, its walls moving little.", "PV loop: wide and flat, shifted to larger volumes.", "Vitals: lower stroke volume and cardiac output; higher LA pressure."],
    },
    high: {
      meaning: "The LV empties more than usual: a vigorous (hyperdynamic) heart, as in exercise, anaemia, fever or thyrotoxicosis, or a small, thick-walled LV, or a leak that lets the LV empty into the low-pressure LA.",
      affects: [
        { part: "lv", what: "empties almost completely at the end of each beat", why: "strong contraction, high sympathetic drive or an easy outlet" },
        { part: "aorta", what: "output is high unless part of each beat goes backwards", why: "a leaking mitral valve can make EF look high while forward flow falls" },
      ],
    },
    watch: ["The LV in the volume chart: the gap between its highest and lowest point is the stroke volume; EF is that gap over the highest point.", "Echo report: EF by Cube, by Teichholz and from true volumes can differ by several points."],
  },

  bloodPressure: {
    label: "Blood pressure",
    tagline: "pressure in the arteries",
    what: "The pressure in the aorta and arteries: the peak during ejection (systolic) over the lowest point before the next beat (diastolic), in mmHg. It is set by how much the heart pumps and how tightly the small arteries hold it back (vascular resistance). The model's value is the aortic pressure.",
    site: ["aorta"],
    low: {
      meaning: "Too little pressure to perfuse the organs well (hypotension): too little output, too little blood volume, or arteries that are too relaxed (as in sepsis or with vasodilating drugs).",
      affects: [
        { part: "aorta", what: "pressure falls; the pulse feels weak", why: "less blood is pumped in, or it runs off too easily" },
        { part: "lad", what: "coronary blood flow can fall", why: "the coronary arteries fill during diastole, driven by diastolic pressure" },
        { part: "nerves", what: "the baroreflex speeds the heart and tightens the vessels", why: "stretch sensors in the aorta and carotids sense the fall" },
        { part: "body", what: "organs get less blood: dizziness, low urine output", why: "flow to the organs depends on the pressure driving it" },
      ],
      watch: ["Vitals: blood pressure and cardiac output together say whether the cause is low output or relaxed vessels."],
    },
    high: {
      meaning: "Hypertension: the arteries hold back the flow too tightly, or are too stiff to cushion each beat. Over years it loads the LV.",
      affects: [
        { part: "lv", what: "pushes against a higher pressure; over years its walls thicken (concentric hypertrophy)", why: "it must generate more pressure to open the aortic valve" },
        { part: "aorta", what: "systolic pressure rises; a stiff aorta widens the pulse pressure", why: "a stiff aorta cannot stretch to absorb each beat" },
        { part: "la", what: "can enlarge over time", why: "a thick, stiff LV fills less easily, raising the pressure behind it" },
      ],
      watch: ["Pressure chart: the LV line has to climb higher before the aortic valve opens."],
    },
    watch: ["Pressure chart: the aortic line's peak and trough are the systolic and diastolic pressures."],
  },

  laSize: {
    label: "LA size",
    tagline: "how large the left atrium is",
    what: "How large the left atrium is: on echo, its front-to-back diameter in the long-axis view (LA AP, normal about 30–40 mm), often given against the aortic root as the LA/Ao ratio (normal below about 1.3). In the model the drawn LA holds the simulated LA volume.",
    site: ["la"],
    low: {
      meaning: "A small LA is rarely a problem in itself; it usually means low filling pressure or a small heart.",
      affects: [{ part: "la", what: "holds less blood", why: "low filling pressure or a small body" }],
    },
    high: {
      meaning: "An enlarged LA: years of high pressure or extra volume behind the mitral valve, as in mitral stenosis, mitral regurgitation or a stiff LV. It is a marker of how long and how hard the left heart has been loaded.",
      affects: [
        { part: "la", what: "stretches and enlarges; its muscle scars", why: "long-standing high pressure (stenosis, stiff LV) or extra volume (regurgitation)" },
        { part: "laAppendage", what: "blood moves slowly and can clot", why: "a large, sluggish atrium empties poorly, especially in AF" },
        { part: "pulmonaryVeins", what: "pressure is often high", why: "the cause of the enlargement usually raises LA pressure too" },
        { part: "sinusNode", what: "atrial fibrillation becomes likely", why: "the stretched, scarred atrial wall breaks the orderly electrical wave" },
      ],
      watch: ["PLAX echo view: the LA behind the aortic root.", "Echo report: LA AP diameter and the LA/Ao ratio."],
    },
    watch: ["Volume chart: the LA line swings between its smallest and largest volume each beat."],
  },
};
