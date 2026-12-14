import type { PartKey } from "../parts";
import type { Explanation } from "../types";

const ARTERIES = ["lad", "lcx", "rca"] as const;

export const CORONARY: Record<string, Explanation> = {
  "coronary-stenosis": {
    tagline: "narrowed artery caps blood flow",
    site: (s) => {
      const narrowed: PartKey[] = ARTERIES.filter((a) => Number(s[a]) > 0);
      return narrowed.length ? narrowed : [...ARTERIES];
    },
    what: "A fatty plaque narrows a coronary artery: the LAD (front wall and apex), the circumflex (side wall) or the right coronary artery (RCA: inferior wall and RV). The narrowing is measured as a share of the artery's diameter.",
    how: [
      "A healthy coronary artery can carry about four times its resting flow when the muscle needs it (the flow reserve).",
      "A narrowing cuts that maximum: hardly at all below about 50 %, to half near 80 %, and below resting flow beyond about 90 %.",
      "The muscle's need for oxygen rises with heart rate, blood pressure, LV size and how hard it squeezes.",
      "When need outruns the capped supply, that territory weakens (ischaemia) beat by beat, and recovers when need falls. A critical (95 %) narrowing does this at rest; a 75 % one only with exertion or a fast heart rate.",
      "The LV muscle is fed mainly in diastole, so a fast heart rate (shorter diastole) or a low diastolic pressure cuts supply further.",
      "Dominance decides which artery feeds the inferior wall: the RCA in most people (right-dominant), the circumflex in left-dominant hearts, both in co-dominant ones.",
    ],
    affects: [
      { part: "lv", what: "the narrowed artery's territory weakens when demand outruns supply; EF falls", why: "muscle short of oxygen contracts less" },
      { part: "lcx", what: "also feeds the inferior wall", why: "in a left-dominant heart the circumflex gives off the artery along the bottom of the heart (the posterior descending artery)", when: { dominance: "left" } },
      { part: "rca", what: "feeds the RV and little else", why: "in a left-dominant heart it stops short of the inferior wall", when: { dominance: "left" } },
      { part: "rca", what: "shares the inferior wall with the circumflex", why: "in a co-dominant heart both arteries reach it", when: { dominance: "co" } },
      { part: "lcx", what: "shares the inferior wall with the RCA", why: "in a co-dominant heart both arteries reach it", when: { dominance: "co" } },
    ],
    watch: [
      "Vitals: the Ischaemic LV tile appears once part of the LV is short of blood.",
      "Wall motion colours: the narrowed artery's territory turns hypokinetic.",
      "Raise the heart rate or blood pressure: a narrowing that was silent at rest becomes ischaemic.",
    ],
  },

  "microvascular-dysfunction": {
    tagline: "small vessels can't widen",
    site: ["lad", "lcx", "rca"],
    what: "The tiny vessels inside the heart muscle cannot widen when the muscle needs more blood, although the large coronary arteries are open. Diabetes, high blood pressure, a thickened LV, or no known cause (cardiac syndrome X) can do this.",
    how: [
      "Normally these small vessels can widen to carry about four times resting flow: the flow reserve.",
      "Here they stay stiff and narrow, so the reserve falls in every territory at once.",
      "At rest the flow is still enough. When the heart works harder (a faster rate, a higher pressure), demand outruns the capped supply.",
      "The whole LV wall then weakens a little, rather than one territory: angina (chest pain from short supply) with normal-looking arteries.",
    ],
    affects: [
      { part: "lad", what: "maximum flow capped", why: "its small vessels cannot widen" },
      { part: "lcx", what: "maximum flow capped", why: "as for the LAD territory" },
      { part: "rca", what: "maximum flow capped", why: "as for the LAD territory" },
      { part: "lv", what: "the whole wall weakens when demand outruns supply", why: "every territory runs short at once" },
    ],
    watch: [
      "At rest (reserve 1.8) nothing changes: the Ischaemic LV tile stays hidden.",
      "Raise the heart rate, or lower the reserve towards 1: the Ischaemic LV tile appears and wall motion colours turn hypokinetic in every territory.",
    ],
  },
};
