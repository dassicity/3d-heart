import type { SourceSite } from "../../sim/segments";
import type { PartKey } from "../parts";
import type { Explanation } from "../types";

/** The source-site part for a chosen origin or pathway. */
const origin = (s: string | number): PartKey => `site:${s as SourceSite}`;

const PAUSES = { type: "pauses" } as const;
const TACHY_BRADY = { type: "tachy-brady" } as const;
const COMPLETE = { degree: "complete" } as const;
const LBBB = { type: "lbbb" } as const;
const RBBB = { type: "rbbb" } as const;
const RV_PACING = { mode: "paced-rv" } as const;
const CRT = { mode: "crt" } as const;

export const RHYTHM: Record<string, Explanation> = {
  "heart-rate-variability": {
    tagline: "healthy beat-to-beat variation",
    site: ["sinusNode"],
    what: "A healthy heart does not tick like a metronome. The sinus node, the natural pacemaker in the RA, speeds up and slows down a little from beat to beat, and in step with breathing (respiratory sinus arrhythmia).",
    how: [
      "The nerves to the heart keep adjusting the sinus node, so each gap between beats differs slightly from the last (normally by tens of milliseconds).",
      "Breathing in briefly lowers the calming (vagal) nerve tone, so the heart speeds up; breathing out slows it again.",
      "A beat after a longer gap finds the LV a little fuller, so stroke volume varies slightly too.",
      "Plenty of variation is a sign of a healthy, responsive heart; it shrinks with age, stress and heart failure.",
    ],
    affects: [
      { part: "sinusNode", what: "fires at a slightly different interval every beat", why: "nerve signals and breathing keep nudging its rate" },
      { part: "nerves", what: "the calming (vagal) tone rises and falls with each breath", why: "breathing in reflexly damps it; breathing out restores it" },
      { part: "lungs", what: "the breathing rate sets the pace of the slow speeding and slowing", why: "each breath drives one swing of the nerve tone" },
      { part: "lv", what: "fills and ejects slightly differently from beat to beat", why: "a longer gap gives more time to fill" },
    ],
    watch: [
      "ECG strip: the gaps between beats vary, widening and narrowing with breathing.",
      "Vitals: the heart rate drifts up and down around its average.",
      "Slow the breathing and raise the respiratory arrhythmia: the rate rises and falls in a slow wave.",
    ],
  },

  "sinus-node-dysfunction": {
    tagline: "the natural pacemaker falters",
    site: ["sinusNode"],
    what: "The sinus node, the heart's natural pacemaker in the RA, is worn or scarred (usually with age), so it sometimes stops firing for seconds at a time, or swings between too fast and too slow (sick sinus syndrome).",
    how: [
      "Normally the sinus node fires steadily, and each impulse sets off one beat.",
      { text: "Now and then it simply fails to fire: no P wave, no beat, a pause of seconds (sinus arrest).", when: PAUSES },
      { text: "Runs of fast atrial rhythm (about 140 a minute) stop abruptly; the worn node then takes seconds to restart and beats slowly afterwards (tachy-brady syndrome).", when: TACHY_BRADY },
      "During a pause nothing is pumped, so blood pressure sags; long pauses cause dizziness or fainting.",
      "The first beat after a pause is stronger, because the LV has had longer to fill.",
    ],
    affects: [
      { part: "sinusNode", what: "stops firing for seconds at a time", why: "its pacemaker cells are scarred and unreliable", when: PAUSES },
      { part: "sinusNode", what: "alternates fast runs, a long pause and slow beating", why: "a fast run suppresses the worn node, which recovers slowly", when: TACHY_BRADY },
      { part: "lv", what: "overfills during a pause, then ejects a bigger beat", why: "a long gap gives more filling time and a stronger next contraction" },
      { part: "lv", what: "fills less during the fast runs", why: "short gaps leave little time to fill", when: TACHY_BRADY },
      { part: "aorta", what: "pressure falls through each pause", why: "no beat refills it while blood keeps draining to the body" },
    ],
    watch: [
      "ECG strip: flat gaps with no P wave or QRS.",
      "Pressure chart: the aortic line sags through each pause, then a bigger beat follows.",
      { text: "Vitals: the heart rate swings between fast and slow.", when: TACHY_BRADY },
    ],
  },

  "premature-atrial-contractions": {
    tagline: "early beats from the atria",
    site: ["la", "ra"],
    what: "An irritable spot in one of the atria fires before the sinus node is due, giving an early beat (a premature atrial contraction, or ectopic beat). It is very common and usually harmless.",
    how: [
      "The early impulse spreads over the atria and passes normally through the AV node (the relay between atria and ventricles), so the QRS looks normal (narrow).",
      "It arrives before the LV has finished filling, so that beat ejects less blood.",
      "The early impulse also resets the sinus node, so the next beat comes one normal cycle later: no compensatory pause, unlike an early beat from the ventricles.",
    ],
    affects: [
      { part: "la", what: "contracts early, slightly more weakly", why: "the early beat comes before it has refilled" },
      { part: "sinusNode", what: "is reset by the early beat", why: "the impulse reaches it and restarts its timing" },
      { part: "avNode", what: "passes the early beat on normally", why: "it has usually recovered in time" },
      { part: "lv", what: "the early beat ejects less", why: "it starts before the LV has fully filled" },
    ],
    watch: [
      "ECG strip: an early beat with a normal, narrow QRS, and no long pause after it.",
      "Volume chart: the LV starts the early beat with less blood.",
      "Shorten the coupling: the early beats come sooner and eject less.",
    ],
  },

  "premature-ventricular-contractions": {
    tagline: "early beats from a ventricle",
    site: (s) => [origin(s.origin)],
    what: "An irritable spot in a ventricle fires on its own before the next normal beat is due (a premature ventricular contraction, or ectopic beat). It is common, and usually harmless in a healthy heart.",
    how: [
      "The impulse starts in the muscle and spreads slowly, cell to cell, without the fast wiring, so the QRS is wide and the walls contract out of step (dyssynchrony).",
      "The beat comes before the LV has filled, so it ejects little; at the wrist it can feel like a missed beat.",
      "The next sinus impulse finds the ventricles still recovering and is blocked, so a long pause follows (the compensatory pause).",
      "The LV fills well in the pause, and the next beat is stronger than usual.",
      { text: "In bigeminy every normal beat is followed by an early one; in trigeminy every second normal beat is.", when: { pattern: ["bigeminy", "trigeminy"] } },
      { text: "In couplets, two early beats come back to back.", when: { pattern: "couplets" } },
      { text: "The RV outflow tract is the commonest source in an otherwise healthy heart.", when: { origin: "rvot" } },
    ],
    affects: [
      { part: "lv", what: "ejects little on the early beat, more than usual on the one after the pause", why: "the early beat is underfilled and out of step; the pause gives extra filling time" },
      { part: "rv", what: "contracts out of step with the LV on the early beat", why: "the slow wave reaches each part at a different time" },
      { part: "sinusNode", what: "keeps its own rhythm; one of its impulses is lost", why: "the early beat does not reset it, and its next impulse meets recovering muscle" },
      { part: "aorta", what: "a small pulse on the early beat, a big one after the pause", why: "it follows the LV's stroke volume" },
    ],
    watch: [
      "ECG strip: wide, early beats, each followed by a long pause.",
      "Activation colours: the early beat's wave spreads out from the chosen origin.",
      "Pressure chart: a small aortic pulse on the early beat, then a tall one.",
    ],
  },

  "atrial-fibrillation": {
    tagline: "the atria quiver; beats irregular",
    site: ["la", "ra"],
    what: "Instead of one orderly wave from the sinus node, chaotic electrical activity races around the atria, so they quiver rather than contract (atrial fibrillation, AF). It is the commonest lasting arrhythmia (abnormal rhythm).",
    how: [
      "Quivering atria give no atrial kick, the final squeeze that tops up the ventricles at the end of diastole (when the heart relaxes and fills).",
      "The AV node, the relay to the ventricles, is bombarded with impulses and lets them through at random, so the ventricles beat irregularly.",
      "Each beat follows a different gap, so each fills, and ejects, a different amount; beats after short gaps can be too weak to feel at the wrist (pulse deficit).",
      "Over time, slow-moving blood in the LA appendage can clot, which is why AF raises the risk of stroke.",
    ],
    affects: [
      { part: "la", what: "quivers instead of contracting; no atrial kick", why: "chaotic electrical activity leaves no co-ordinated squeeze" },
      { part: "ra", what: "quivers instead of contracting", why: "as for the LA" },
      { part: "laAppendage", what: "blood moves sluggishly and can clot", why: "the pouch no longer empties with each beat" },
      { part: "avNode", what: "lets impulses through at random and so sets the ventricular rate", why: "it filters hundreds of impulses a minute; drugs that slow it lower the rate" },
      { part: "lv", what: "fills less, and by a different amount every beat", why: "the kick is gone and the gap before each beat varies" },
    ],
    watch: [
      "ECG strip: no P waves, a wavy baseline, and irregular spacing of the QRS.",
      "Activation colours: the atria flicker instead of flashing.",
      "Echo report: no mitral A wave (no atrial kick).",
      "Pressure chart: the aortic pulse varies from beat to beat.",
    ],
  },

  "atrial-flutter": {
    tagline: "atria race at 300 a minute",
    site: ["ra"],
    what: "A single electrical wave circles a loop in the RA (a re-entrant circuit, usually around the tricuspid valve ring), driving the atria at about 300 beats a minute (atrial flutter).",
    how: [
      "Each lap of the loop sets off a quick, weak atrial contraction: far too fast to fill and empty properly.",
      "The AV node, the relay to the ventricles, cannot pass 300 impulses a minute, so it lets through only every second, third or fourth one.",
      { text: "With 2:1 conduction the ventricles beat at about 150 a minute: fast and regular.", when: { ratio: "2" } },
      { text: "With 3:1 or 4:1 conduction the ventricles beat more slowly (about 100 or 75 a minute), still regularly.", when: { ratio: ["3", "4"] } },
      { text: "With variable conduction the AV node passes a changing number of waves, so the ventricular beat is irregular.", when: { ratio: "0" } },
    ],
    affects: [
      { part: "ra", what: "contracts weakly about 300 times a minute", why: "the circuit sends a wave out on every lap" },
      { part: "la", what: "follows at the same pace, with weak contractions", why: "each wave spreads across to it" },
      { part: "avNode", what: "lets through only some of the waves", why: "it cannot recover fast enough to pass them all, which protects the ventricles" },
      { part: "lv", what: "beats at a fraction of the atrial rate, with little atrial top-up", why: "the AV node sets its rate; the racing atria barely squeeze" },
    ],
    watch: [
      "ECG strip: a sawtooth baseline (flutter waves) between the QRS complexes.",
      "Count the flutter waves per QRS to read the conduction ratio; the rhythm tile names it.",
      "Activation colours: the atria flash rapidly between ventricular beats.",
    ],
  },

  "supraventricular-tachycardia": {
    tagline: "fast, regular loop in the AV node",
    site: ["avNode"],
    what: "An electrical loop forms in the AV node, the relay between atria and ventricles, using two pathways of different speed (AV-nodal re-entry). Each lap fires atria and ventricles together, at 140–250 a minute. It starts and stops suddenly.",
    how: [
      "The impulse runs down one pathway to the ventricles and back up the other, round and round.",
      "The ventricles are reached through the normal wiring, so the QRS stays narrow and the rhythm is perfectly regular.",
      "The atria are activated backwards at the same moment as the ventricles, so they contract against closed mitral and tricuspid valves: pressure spikes (cannon waves), felt as pounding in the neck.",
      "At such rates diastole (the filling time) is very short and the atrial kick is wasted, so each beat fills and ejects less.",
    ],
    affects: [
      { part: "avNode", what: "carries an endless loop of impulses", why: "two pathways of different speed let the wave circle back" },
      { part: "ra", what: "contracts against a closed tricuspid valve; pressure spikes (cannon waves)", why: "it is activated at the same time as the ventricles" },
      { part: "la", what: "contracts against a closed mitral valve; pressure spikes", why: "as for the RA" },
      { part: "cavae", what: "a pulse wave every beat (pounding neck veins)", why: "the RA's pressure spike pushes back into the veins" },
      { part: "lv", what: "fills little, so each beat is small", why: "the short diastole leaves little filling time and no useful atrial kick" },
    ],
    watch: [
      "ECG strip: fast, regular, narrow beats; the inverted P wave hides just after each QRS.",
      "Pressure chart: the LA line spikes during each contraction (cannon waves).",
      "Vitals: a high heart rate and a small LV stroke volume.",
    ],
  },

  "junctional-rhythm": {
    tagline: "the AV junction takes over",
    site: ["avNode"],
    what: "The AV junction, the area around the AV node (the relay between atria and ventricles), takes over as the heart's pacemaker because the sinus node is slow or silent. It is a slow backup rhythm, usually 40–60 beats a minute.",
    how: [
      "Cells near the AV node fire on their own when no faster impulse arrives from above.",
      "The impulse runs down the normal wiring, so the QRS is narrow.",
      "It also runs backwards up into the atria, which therefore contract late, during ventricular systole (contraction), against closed valves.",
      "The atrial kick that tops up the ventricles is lost, so the LV fills a little less; the slow rate partly makes up with longer filling time.",
    ],
    affects: [
      { part: "avNode", what: "becomes the pacemaker, at its own slow rate", why: "its cells fire automatically when nothing faster arrives" },
      { part: "sinusNode", what: "is silent, or slower than the junction", why: "that is what lets the backup take over" },
      { part: "la", what: "contracts during ventricular systole, against a closed mitral valve", why: "it is activated backwards from the junction" },
      { part: "ra", what: "contracts against a closed tricuspid valve", why: "as for the LA" },
      { part: "lv", what: "loses the atrial top-up", why: "the atria contract at the wrong moment" },
    ],
    watch: [
      "ECG strip: a slow, regular rhythm with a narrow QRS and an inverted P wave just after it.",
      "Echo report: the mitral A wave almost disappears (the kick is lost).",
      "Vitals: a heart rate near the junction's rate.",
    ],
  },

  "ventricular-tachycardia": {
    tagline: "fast, wide beats from a ventricle",
    site: (s) => [origin(s.origin)],
    what: "A spot in a ventricle fires rapidly on its own, often around scar from an old heart attack, taking over the heart at 120–250 beats a minute (ventricular tachycardia, VT). It is an emergency: output can collapse.",
    how: [
      "Each beat starts in the muscle and spreads slowly, cell to cell, so the QRS is wide and the walls contract out of step.",
      "At such rates there is little time to fill, and an out-of-step squeeze is weak, so each beat ejects little.",
      "The sinus node keeps driving the atria at its own pace, unconnected to the ventricles (AV dissociation); now and then the atria contract against closed valves.",
      "Cardiac output and blood pressure fall sharply.",
      { text: "VT from the RV outflow tract can occur in an otherwise healthy heart.", when: { origin: "rvot" } },
    ],
    affects: [
      { part: "lv", what: "beats fast, fills little and contracts out of step", why: "the wave spreads slowly from one spot, and diastole is short" },
      { part: "rv", what: "contracts out of step with the LV", why: "the wave reaches it at a different time" },
      { part: "ra", what: "beats at the sinus rate, out of step with the ventricles", why: "the ventricles' rhythm does not reach back to the atria" },
      { part: "la", what: "its kick no longer lines up with filling", why: "as for the RA" },
      { part: "aorta", what: "pressure falls; the pulse is weak", why: "little blood is ejected per beat" },
    ],
    watch: [
      "ECG strip: fast, wide, regular complexes.",
      "Activation colours: every beat spreads from the chosen origin.",
      "Vitals: cardiac output and blood pressure fall.",
      "PV loop: much narrower (a small stroke volume).",
    ],
  },

  "ventricular-fibrillation": {
    tagline: "chaos: no pumping at all",
    site: ["lv", "rv"],
    what: "The ventricles' electrical activity breaks into chaos, so the muscle only quivers and nothing is pumped (ventricular fibrillation, VF). This is cardiac arrest: without a shock from a defibrillator within minutes, it is fatal.",
    how: [
      "Countless small waves wander through the muscle at random, so no part contracts in step with any other.",
      "With no organised squeeze, no blood is pushed out into the arteries.",
      "Arterial pressure falls until it nears the pressure everywhere else in the circulation (the mean filling pressure, well under 20 mmHg).",
      "The brain stops receiving blood: consciousness is lost within seconds.",
    ],
    affects: [
      { part: "lv", what: "quivers and ejects nothing", why: "chaotic activation leaves no co-ordinated contraction" },
      { part: "rv", what: "quivers and ejects nothing", why: "as for the LV" },
      { part: "aorta", what: "pressure sinks toward the mean filling pressure", why: "no beats refill it while blood drains away" },
      { part: "body", what: "receives no blood flow", why: "cardiac output is zero" },
    ],
    watch: [
      "ECG strip: a chaotic, wavy line with no recognisable beats.",
      "The 3D heart's ventricles stop contracting.",
      "Pressure chart: the LV and aortic lines flatten and fall.",
      "Vitals: cardiac output drops to zero.",
    ],
  },

  "av-block": {
    tagline: "signals stall at the AV node",
    site: (s) => (s.degree === "mobitz-2" || s.degree === "complete" || s.escape === "ventricular" ? ["avNode", "hisBundle"] : ["avNode"]),
    what: "The AV node, with the His bundle just below it, is the only electrical bridge from the atria to the ventricles. In AV block that bridge is slow or fails, from a mere delay to complete separation of atria and ventricles.",
    how: [
      { text: "First degree: every impulse crosses, but slowly, so the PR interval (the delay from atria to ventricles) is long, over 200 ms. No beat is missed.", when: { degree: "first-degree" } },
      { text: "Second degree, Mobitz I (Wenckebach): the delay grows beat by beat until one impulse fails to cross and a beat is dropped; then the cycle restarts.", when: { degree: "mobitz-1" } },
      { text: "Second degree, Mobitz II: the PR stays constant, but now and then an impulse suddenly fails to cross. The fault usually lies below the AV node, and can progress to complete block.", when: { degree: "mobitz-2" } },
      { text: "Each dropped beat leaves a pause; the LV fills more, and the next beat is stronger.", when: { degree: ["mobitz-1", "mobitz-2"] } },
      { text: "Third degree (complete): nothing crosses. The atria keep their sinus rhythm while a slow backup (escape) pacemaker below the block drives the ventricles (AV dissociation).", when: COMPLETE },
      { text: "A junctional escape fires near the His bundle and uses the normal wiring: narrow QRS.", when: { degree: "complete", escape: "junctional" } },
      { text: "A ventricular escape fires in the ventricular muscle: wide QRS, out-of-step contraction.", when: { degree: "complete", escape: "ventricular" } },
      { text: "The slow rate gives long filling time, so each beat is large, but cardiac output can still fall.", when: COMPLETE },
    ],
    affects: [
      { part: "avNode", what: "passes every impulse, but slowly", why: "conduction through it is delayed (age, drugs, a high vagal tone)", when: { degree: "first-degree" } },
      { part: "avNode", what: "tires progressively, then drops a beat", why: "each impulse arrives before it has fully recovered from the last", when: { degree: "mobitz-1" } },
      { part: "hisBundle", what: "suddenly fails to conduct an impulse", why: "disease below the AV node fails all at once rather than gradually", when: { degree: "mobitz-2" } },
      { part: "avNode", what: "conducts nothing; atria and ventricles beat independently", why: "the electrical bridge is cut", when: COMPLETE },
      { part: "hisBundle", what: "fires the backup rhythm, with narrow beats", why: "cells in the junction below the block fire on their own when no impulse arrives", when: { degree: "complete", escape: "junctional" } },
      { part: "lv", what: "the backup rhythm starts in its muscle, so beats are wide and out of step", why: "the wave spreads slowly without the fast wiring", when: { degree: "complete", escape: "ventricular" } },
      { part: "lv", what: "fills for longer, so each beat is larger", why: "the ventricular rate is slow", when: { degree: ["mobitz-1", "mobitz-2", "complete"] } },
      { part: "la", what: "beats at the sinus rate, sometimes against a closed mitral valve", why: "its rhythm is no longer linked to the ventricles", when: COMPLETE },
    ],
    watch: [
      { text: "QRS · PR tile and ECG strip: a long, constant PR.", when: { degree: "first-degree" } },
      { text: "ECG strip: the PR lengthens beat by beat until a P wave has no QRS after it.", when: { degree: "mobitz-1" } },
      { text: "ECG strip: a constant PR, then a P wave with no QRS after it.", when: { degree: "mobitz-2" } },
      { text: "ECG strip: P waves and QRS complexes march at separate, unrelated rates.", when: COMPLETE },
      { text: "Vitals: a slow heart rate and a large LV stroke volume.", when: COMPLETE },
    ],
  },

  "bundle-branch-block": {
    tagline: "one branch of the wiring is cut",
    site: (s) => (s.type === "rbbb" ? ["rightBundle"] : ["leftBundle"]),
    what: "Below the His bundle the heart's fast wiring splits into a right and a left bundle branch, and the left splits again into an anterior and a posterior fascicle. In a block, one of these is cut, so its territory is activated late, the slow way.",
    how: [
      "The intact side activates normally through the fast wiring.",
      "The blocked side is reached only by spreading slowly, muscle cell to muscle cell, from the other side, so the QRS widens.",
      { text: "LBBB: the septum is activated first, from the right, and the LV lateral wall last. The LV contracts out of step (dyssynchrony), so the squeeze is less efficient and the EF (ejection fraction) falls.", when: LBBB },
      { text: "RBBB: the RV is activated late, but the LV contracts normally, so pumping barely changes.", when: RBBB },
      { text: "A fascicle block delays only part of the LV wall; the QRS barely widens and pumping is little affected.", when: { type: ["lafb", "lpfb"] } },
    ],
    affects: [
      { part: "lv", what: "contracts out of step; EF and output fall", why: "its walls are activated one after another instead of together", when: LBBB },
      { part: "septum", what: "twitches early, then is stretched by the late lateral wall", why: "it is activated first, from the right side", when: LBBB },
      { part: "rv", what: "is activated late; its contraction lags slightly", why: "the wave must cross from the LV side", when: RBBB },
      { part: "lv", what: "the anterior and upper lateral wall activate slightly late", why: "the anterior fascicle that feeds them is blocked", when: { type: "lafb" } },
      { part: "lv", what: "the inferior wall activates slightly late", why: "the posterior fascicle that feeds it is blocked", when: { type: "lpfb" } },
    ],
    watch: [
      "QRS · PR tile: a wide QRS (120 ms or more for a full bundle branch block).",
      "Activation colours: the blocked side lights up last.",
      { text: "Short-axis cut: the septum flicks inward early and the lateral wall moves late; LV EF falls.", when: LBBB },
    ],
  },

  "pre-excitation": {
    tagline: "an extra wire bypasses the AV node",
    site: (s) => ["accessoryPathway", origin(s.pathway)],
    what: "An extra strand of muscle (an accessory pathway), present from birth, bridges the atria and ventricles and bypasses the AV node, the relay that normally delays each beat (Wolff–Parkinson–White, WPW).",
    how: [
      "Each impulse reaches the ventricles through the pathway first, without the AV node's pause, so the PR interval is short.",
      "The patch of ventricle next to the pathway activates early and slowly, muscle to muscle: on the ECG, a slurred start to the QRS (the delta wave).",
      "The normal wiring catches up and activates the rest, so the QRS is a blend of both and slightly wide.",
      "The danger: the pathway can carry an electrical loop between atria and ventricles (a re-entrant tachycardia), or pass AF to the ventricles dangerously fast.",
    ],
    affects: [
      { part: "avNode", what: "is bypassed; its impulse arrives after the pathway's", why: "the pathway has none of the AV node's built-in delay" },
      { part: "lv", what: "its lateral wall activates early", why: "the pathway joins the ventricle there", when: { pathway: "ap-left-lateral" } },
      { part: "septum", what: "the back of the septum activates early", why: "the pathway joins the ventricle there", when: { pathway: "ap-posteroseptal" } },
      { part: "rv", what: "its free wall activates early", why: "the pathway joins the ventricle there", when: { pathway: "ap-right-free-wall" } },
    ],
    watch: [
      "QRS · PR tile: a short PR (about 100 ms) and a slightly wide QRS.",
      "Activation colours: the wave starts at the pathway before the rest.",
      "Change the pathway: the early patch moves.",
    ],
  },

  pacing: {
    tagline: "a pacemaker drives the ventricles",
    site: (s) => (s.mode === "crt" ? ["pacingLead", "site:rv-apex", "site:lv-lateral"] : ["pacingLead", "site:rv-apex"]),
    what: "A pacemaker, a small battery box under the skin, sends electrical pulses down a wire (lead) to make the ventricles beat. A standard lead sits at the RV apex; biventricular pacing (cardiac resynchronisation therapy, CRT) adds a second lead on the LV's lateral wall.",
    how: [
      { text: "Each pulse starts the beat at the RV apex, and the wave spreads slowly through muscle, reaching the LV lateral wall last, much as in LBBB. The LV contracts out of step, and the EF falls.", when: RV_PACING },
      { text: "Both leads fire together, or a set delay apart, so the wave starts from both sides and the LV contracts more in step: resynchronisation, used to treat heart failure with a wide QRS.", when: CRT },
      { text: "In tracking mode (DDD) the pacemaker senses each atrial beat and paces the ventricles after a set AV delay, so the sinus node still sets the rate and the atrial kick is kept.", when: { timing: "tracking" } },
      { text: "In fixed-rate mode (VVI) it paces at a set rate regardless of the atria, which beat on at their own pace; the atrial kick is often wasted.", when: { timing: "fixed" } },
    ],
    affects: [
      { part: "rv", what: "is activated first, from its apex", why: "the lead sits there" },
      { part: "lv", what: "is activated late from the RV side; contracts out of step", why: "the wave spreads slowly from the RV apex", when: RV_PACING },
      { part: "lv", what: "is activated from both sides; contracts more in step", why: "the second lead starts the lateral wall early", when: CRT },
      { part: "sinusNode", what: "still sets the heart rate", why: "the pacemaker follows each atrial beat", when: { timing: "tracking" } },
      { part: "la", what: "beats at its own pace, out of step with the ventricles", why: "the pacemaker ignores the atria", when: { timing: "fixed" } },
    ],
    watch: [
      "ECG strip: a sharp pacing spike before each wide QRS.",
      "Activation colours: the wave starts at the lead tip (both tips with CRT).",
      { text: "QRS · PR tile: the QRS is narrower than with RV pacing; try changing the VV delay.", when: CRT },
      { text: "Vitals: LV EF falls compared with normal conduction.", when: RV_PACING },
    ],
  },

  "long-qt": {
    tagline: "slow electrical recovery",
    site: ["lv", "rv"],
    what: "After each beat the ventricles' cells take longer than normal to recharge electrically (repolarise), so the QT interval on the ECG is long (normal QTc is about 400 ms). Causes include inherited faults in the cells' ion channels, some drugs and low potassium.",
    how: [
      "Repolarisation is the electrical reset that lets the muscle relax; here it is slow.",
      "Each contraction therefore lasts longer, and relaxation starts later.",
      "That eats into diastole, the filling time, which matters most at fast heart rates.",
      "The main danger is electrical: a long QT can set off a dangerous, twisting ventricular rhythm (torsades de pointes).",
    ],
    affects: [
      { part: "lv", what: "stays contracted longer; relaxes and starts filling later", why: "its cells take longer to reset" },
      { part: "rv", what: "stays contracted longer", why: "as for the LV" },
    ],
    watch: [
      "ECG strip: a long gap from the QRS to the end of the T wave.",
      "Pressure chart: the LV pressure stays up longer before it falls.",
      "Volume chart: the LV stays small for longer before refilling.",
    ],
  },

  "conduction-slowing": {
    tagline: "the electrical wave spreads slowly",
    site: ["lv", "rv"],
    what: "The electrical wave travels through the ventricular muscle more slowly than normal, because of scarring (fibrosis), some drugs, or a high blood potassium (hyperkalaemia).",
    how: [
      "Every beat takes longer to activate the whole of both ventricles, so the QRS widens.",
      "Different parts of the wall start contracting further apart in time, so the squeeze is more spread out and a little less effective.",
      "It adds to any other conduction problem: a bundle branch block or a paced beat widens further.",
    ],
    affects: [
      { part: "lv", what: "is activated more slowly; its contraction is more spread out", why: "the wave crosses the muscle at reduced speed" },
      { part: "rv", what: "is activated more slowly", why: "as for the LV" },
    ],
    watch: [
      "QRS · PR tile: the QRS widens as the velocity falls.",
      "Activation colours: the wave takes longer to cover the ventricles.",
      "ECG strip: broader QRS complexes.",
    ],
  },

  "electromechanical-delay": {
    tagline: "contraction lags the electrical signal",
    site: ["lv", "rv"],
    what: "Normally the muscle starts contracting about 40 ms after the electrical wave reaches it. Here that lag is longer, because the link from electrical signal to muscle squeeze (excitation–contraction coupling) is impaired, as in diseased or failing muscle.",
    how: [
      "The QRS appears on time, but the ventricles start squeezing later.",
      "The pre-ejection period, from the QRS to the aortic valve opening, lengthens.",
      "The atrial kick now comes earlier relative to the squeeze, as if the PR interval were longer, so the ventricles wait after being topped up.",
    ],
    affects: [
      { part: "lv", what: "starts contracting later after each QRS", why: "the muscle responds slowly to its electrical signal" },
      { part: "rv", what: "starts contracting later", why: "as for the LV" },
    ],
    watch: [
      "Pressure chart: the LV pressure rise starts later after each QRS on the ECG strip.",
      "Raise the delay: the gap between the QRS and the LV pressure rise grows.",
    ],
  },
};
