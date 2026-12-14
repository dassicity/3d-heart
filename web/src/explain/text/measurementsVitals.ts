import type { Measurement, MeasurementId } from "../measurements";

/** Vitals and whole-circulation measurements (see WRITING.md and measurements.ts). */
export const VITAL_MEASUREMENTS: Partial<Record<MeasurementId, Measurement>> = {
  rhythm: {
    label: "Rhythm",
    tagline: "what is setting the heartbeat",
    what: "Which pacemaker drives the heart, and how regularly. Normally every beat starts in the sinus node, the heart's natural pacemaker in the RA: each P wave on the ECG (the atria firing) is followed, after a short pause, by one QRS (the ventricles firing), at even gaps. This is sinus rhythm. It can be slow or fast and still be sinus; the heart rate tile gives the rate. The tile shows the rhythm's short name.",
    site: ["sinusNode"],
    high: {
      meaning: "Anything other than sinus rhythm is an arrhythmia (abnormal rhythm). The beat may start in the wrong place (the atria quivering in AF, a spot in a ventricle), come early, run too fast or too slow, or fail to cross from the atria to the ventricles. Most cost the heart some of its filling or its co-ordination.",
      affects: [
        { part: "sinusNode", what: "no longer sets the pace, or fires erratically", why: "another site fires faster and takes over, or the node itself is worn" },
        { part: "la", what: "may lose its contraction, the atrial kick that tops up the LV", why: "in AF the atria quiver; in other rhythms they contract at the wrong moment, against a closed valve" },
        { part: "laAppendage", what: "blood can pool and clot", why: "the pouch no longer empties with each beat when the atria stop contracting" },
        { part: "avNode", what: "decides how many atrial impulses reach the ventricles", why: "it is the only electrical bridge between atria and ventricles: it filters a fast atrial rhythm, and it is where block happens" },
        { part: "lv", what: "fills by a different amount each beat, or too little at fast rates, so stroke volume falls or varies", why: "filling time depends on the gap before each beat, and fast rates cut diastole (when the heart relaxes and fills) short" },
        { part: "aorta", what: "pressure varies from beat to beat; at very fast or slow rates it falls", why: "it follows the LV's output" },
      ],
      watch: ["ECG strip: P waves missing, irregular, or not each followed by a QRS.", "Activation colours: the atria flicker in AF; a beat from a ventricle spreads out from one spot."],
    },
    watch: ["ECG strip: in sinus rhythm each P wave is followed by a narrow QRS, at even gaps.", "Activation colours: the atria flash, then the wave spreads over the ventricles."],
  },

  conduction: {
    label: "QRS width and PR interval",
    tagline: "how fast the signal crosses the heart",
    what: "Two timings on the ECG, in milliseconds. The PR interval runs from the start of the P wave (the atria firing) to the start of the QRS: mostly the pause at the AV node, the relay between atria and ventricles. Normal is 120–200 ms. The QRS width is how long the ventricles take to fire: normally under 120 ms, because the fast wiring (the His bundle and the bundle branches) reaches all their walls almost at once.",
    site: ["avNode", "hisBundle", "leftBundle", "rightBundle"],
    low: {
      meaning: "A short PR (under 120 ms): the signal reaches the ventricles early. Usually an extra strand of muscle between an atrium and a ventricle (an accessory pathway, as in Wolff–Parkinson–White syndrome) skips the AV node's pause, so a patch of ventricle fires early (pre-excitation) and the QRS starts with a slow slur (the delta wave).",
      affects: [
        { part: "accessoryPathway", what: "carries the impulse across ahead of the AV node", why: "it conducts fast and has none of the AV node's built-in delay" },
        { part: "lv", what: "the patch next to the pathway activates early; the QRS widens a little", why: "the early wave spreads slowly through muscle until the normal wiring catches up" },
        { part: "avNode", what: "can form an electrical loop with the pathway, giving bouts of fast, regular rhythm", why: "an impulse can go down one route and back up the other" },
      ],
      watch: ["ECG strip: the QRS follows the P wave almost at once, with a slurred start.", "Activation colours: the wave starts at the pathway before the rest."],
    },
    high: {
      meaning: "A wide QRS (120 ms or more): the ventricles are activated slowly, muscle to muscle, instead of through the fast wiring, as in bundle branch block (one branch cut), pacing from the RV apex, or a beat starting in a ventricle. A long PR (over 200 ms): the AV node is slow (first-degree AV block); a worse block drops beats.",
      affects: [
        { part: "leftBundle", what: "when blocked (LBBB), the LV is activated late, from the right side", why: "the wave must spread through the septum and LV muscle without the fast wiring" },
        { part: "rightBundle", what: "when blocked (RBBB), the RV is activated late", why: "the wave must cross from the LV side" },
        { part: "pacingLead", what: "starts each paced beat at the RV apex, giving a wide QRS", why: "the paced wave spreads slowly through muscle, much as in LBBB" },
        { part: "septum", what: "twitches early, then is stretched by the late lateral wall (LBBB, RV pacing)", why: "it is activated first, from the right side" },
        { part: "lv", what: "its walls contract out of step (dyssynchrony); with LBBB or RV pacing, EF and output fall", why: "segments activated early and late pull against each other instead of together" },
        { part: "avNode", what: "conducts slowly (long PR); in higher-degree block some or all impulses fail", why: "age, scarring, drugs such as β-blockers, or a high vagal (calming nerve) tone" },
      ],
      watch: ["ECG strip: a broad QRS, or a long gap between the P wave and the QRS.", "Activation colours: the wave sweeps slowly across the ventricles from one side."],
    },
    watch: ["QRS · PR tile: the QRS width first, then the PR interval.", "ECG strip: the P wave, the short pause, then the QRS.", "Activation colours: normally both ventricles light up almost together."],
  },

  heartRate: {
    label: "Heart rate",
    tagline: "beats per minute",
    what: "How many times the ventricles beat in a minute (bpm). The sinus node sets the pace; the nerves speed it up (sympathetic drive, adrenaline) or slow it down (the vagal, calming nerve). Normal at rest is 60–100 bpm. The model times the gap between beats; in an irregular rhythm it averages over 20 seconds.",
    site: ["sinusNode"],
    low: {
      meaning: "A slow heart (bradycardia, under 60 bpm). Normal in fit people and in sleep; otherwise a worn sinus node, AV block or drugs such as β-blockers. Each beat fills more, but a very slow rate cannot keep the output up.",
      affects: [
        { part: "sinusNode", what: "fires slowly, or its impulses fail to reach the ventricles", why: "high vagal tone, age-related scarring, drugs, or a block at the AV node" },
        { part: "lv", what: "fills for longer and ejects a larger stroke volume", why: "the long gap between beats gives more filling time" },
        { part: "aorta", what: "pressure sags further between beats; at very slow rates blood pressure falls", why: "output is stroke volume times rate, and a bigger stroke cannot fully make up for too few beats" },
        { part: "body", what: "very slow rates cause tiredness, dizziness or fainting", why: "the brain and muscles get too little blood" },
      ],
      watch: ["ECG strip: long gaps between beats.", "Volume chart: the LV fills higher before each beat."],
    },
    high: {
      meaning: "A fast heart (tachycardia, over 100 bpm). Normal in exercise, fever, pain or fear. It is also how the body defends its output when blood pressure or stroke volume falls, and a fast arrhythmia (abnormal rhythm) can drive it directly.",
      affects: [
        { part: "sinusNode", what: "fires faster, unless an arrhythmia has taken over", why: "sympathetic drive and adrenaline speed it, and the vagal brake lifts" },
        { part: "lv", what: "has less time to fill; at very fast rates its stroke volume falls", why: "a faster rate shortens diastole (when the heart relaxes and fills) much more than systole" },
        { part: "la", what: "pressure rises, especially with a narrowed mitral valve", why: "a short diastole leaves less time to empty into the LV" },
        { part: "lad", what: "coronary flow has less time while the muscle's demand rises", why: "the coronary arteries feed the LV mainly in diastole, and every extra beat costs oxygen" },
        { part: "aorta", what: "output rises with rate up to a point, then falls", why: "output is stroke volume times rate, and stroke volume shrinks as filling time runs out" },
      ],
      watch: ["ECG strip: beats close together.", "Mitral E/A tile: the E and A waves merge (fused) at fast rates."],
    },
    watch: ["ECG strip: the gap between one QRS and the next sets the rate.", "Vitals: cardiac output is roughly stroke volume times heart rate."],
  },

  cardiacOutput: {
    label: "Cardiac output",
    tagline: "blood pumped to the body each minute",
    what: "How much blood the heart sends to the body each minute, in litres: stroke volume times heart rate. Normal at rest is about 4–8 L/min. The tile shows forward output, what actually reaches the body: blood that leaks backwards through a faulty valve does not count. On echo it is worked out from the flow through the LV outflow tract.",
    site: ["lvot", "aorta"],
    low: {
      meaning: "Too little blood reaches the body. The LV may be weak or stiff, underfilled (blood loss, dehydration, tamponade), blocked by a narrowed valve, beating far too fast or slow, or losing part of each beat backwards. Severe and sudden, it is cardiogenic shock (organs failing for lack of blood).",
      affects: [
        { part: "body", what: "organs get less blood: tiredness, cold hands and feet, less urine", why: "the body narrows the vessels to skin, gut and kidneys to protect the brain and heart" },
        { part: "nerves", what: "sympathetic drive rises: the heart speeds up and the vessels tighten", why: "pressure sensors (the baroreflex) detect the falling pressure" },
        { part: "aorta", what: "pressure tends to fall, though tightened vessels can hold it near normal for a while", why: "pressure is output times the resistance of the small arteries" },
        { part: "la", what: "pressure often rises when the LV is the cause", why: "blood backs up behind a heart that cannot pump it on" },
        { part: "blood", what: "volume rises over days", why: "the kidneys, sensing poor flow, retain salt and water" },
      ],
      watch: ["Vitals: compare stroke volume and heart rate to see which has fallen.", "PV loop: narrow when each beat is small."],
    },
    high: {
      meaning: "More blood than usual is pumped each minute: exercise, fever, pregnancy, anaemia (too little haemoglobin), an overactive thyroid, or a direct connection between an artery and a vein (an AV fistula). The heart copes for a while, but years of high output enlarge it.",
      affects: [
        { part: "bodyArteries", what: "relax and widen; their resistance falls", why: "the tissues demand more blood, or a fistula offers an easy route back to the veins" },
        { part: "sinusNode", what: "usually fires faster", why: "sympathetic drive raises the rate as well as the strength of each beat" },
        { part: "lv", what: "works harder; over years it enlarges", why: "it handles a large volume every beat (a volume load)" },
      ],
      watch: ["Vitals: a fast heart rate, a large stroke volume, or both."],
    },
    watch: ["Vitals: with a leaking valve, cardiac output is less than LV stroke volume times heart rate, because the leak does not reach the body.", "Volume chart: the LV's drop each beat is its stroke volume."],
  },

  strokeVolume: {
    label: "Stroke volume",
    tagline: "blood pumped out with each beat",
    what: "The volume of blood the LV ejects with each beat, in mL: its largest volume, at the end of filling (end-diastolic volume, EDV), minus its smallest, at the end of ejection (end-systolic volume, ESV). Normal is about 60–100 mL. It rises with how full the LV gets and how hard it squeezes, and falls with the pressure it pushes against. The tile counts everything the LV ejects, including any blood that leaks backwards; the echo report estimates it from the M-mode diameters (Teichholz).",
    site: ["lv"],
    low: {
      meaning: "The LV ejects too little each beat: it squeezes weakly (a low EF), fills too little (dehydration, blood loss, tamponade, a stiff LV, a narrowed mitral valve, a very fast rate), or pushes against an obstruction such as aortic stenosis.",
      affects: [
        { part: "lv", what: "ejects a smaller share, or from a smaller fill", why: "weak muscle, poor filling, or a hard outlet" },
        { part: "sinusNode", what: "speeds up", why: "a faster rate is how the body holds cardiac output up when each beat is small" },
        { part: "aorta", what: "the gap between systolic and diastolic pressure narrows; the pulse feels weak", why: "each beat delivers less blood to stretch it" },
        { part: "body", what: "gets less blood unless the rate makes up for it", why: "output is stroke volume times heart rate" },
      ],
      watch: ["PV loop: narrow.", "Pressure chart: a small gap between the aortic peak and trough."],
    },
    high: {
      meaning: "A larger stroke than usual: a slow heart that fills for longer, an athlete's large heart, or a leaking valve, where the LV ejects extra blood that leaks back and must be pumped again every beat (aortic or mitral regurgitation).",
      affects: [
        { part: "lv", what: "fills to a larger volume; with a leak it enlarges over time", why: "a large stroke needs a large fill, and a leak returns blood to be pumped again" },
        { part: "la", what: "receives part of each stroke when the mitral valve leaks", why: "the LV pushes blood both forwards and backwards" },
        { part: "aorta", what: "systolic pressure and the pulse rise; with aortic regurgitation the pulse is bounding", why: "a large stroke into the aorta stretches it further" },
      ],
      watch: ["Vitals: when stroke volume times heart rate is well above cardiac output, part of each stroke is going backwards."],
    },
    watch: ["Volume chart: the drop in the LV line each beat.", "PV loop: its width is the stroke volume.", "Echo report: SV by Teichholz, from the M-mode diameters."],
  },

  laPressure: {
    label: "LA pressure",
    tagline: "pressure behind the mitral valve",
    what: "The average pressure in the left atrium over a beat, in mmHg. The lungs' veins drain against it, and it is close to the pressure needed to fill the LV (the filling pressure). Normal is about 4–12 mmHg. Doctors measure it with a catheter wedged in a lung artery (the wedge pressure), or estimate it on echo from E/e′.",
    site: ["la"],
    low: {
      meaning: "Low filling pressure: usually too little blood volume (dehydration, bleeding), or blood held back before it reaches the left heart, as when the RV fails or a clot blocks the lung arteries.",
      affects: [
        { part: "lv", what: "fills less, so its stroke volume falls", why: "a fuller LV ejects more, because stretch strengthens the next beat (the Frank–Starling law)" },
        { part: "aorta", what: "blood pressure tends to fall", why: "less blood is pumped forwards" },
        { part: "nerves", what: "the heart speeds up and the vessels tighten", why: "the body defends its blood pressure" },
      ],
      watch: ["PV loop: shifted to smaller volumes."],
    },
    high: {
      meaning: "The left heart is filling at high pressure: a stiff or weak LV, a narrowed or leaking mitral valve, or too much fluid. Above about 18–20 mmHg, fluid starts to leak from the lungs' small vessels into the lungs (pulmonary oedema).",
      affects: [
        { part: "pulmonaryVeins", what: "pressure rises with it", why: "they drain straight into the LA, with no valve between" },
        { part: "lungs", what: "fluid seeps into the lung tissue and air spaces: breathlessness, worse lying flat", why: "high pressure in the small vessels pushes fluid out of them" },
        { part: "pulmonaryArtery", what: "pressure rises; over years the lung arteries thicken (pulmonary hypertension)", why: "blood must be pushed through a lung circulation backed up from the LA" },
        { part: "rv", what: "works harder, and can enlarge and fail", why: "it pumps against the raised lung pressure" },
        { part: "la", what: "stretches and enlarges over time; AF becomes likely", why: "long-standing high pressure stretches and scars its wall" },
      ],
      watch: ["Pressure chart: the LA line sits higher, with a tall wave in systole when the mitral valve leaks.", "Vitals: RVSP rises with it."],
    },
    watch: ["Pressure chart: the LA line, low and gently rolling in a healthy heart.", "Echo report: E/e′ is echo's estimate of the LV filling pressure."],
  },

  saO2: {
    label: "Arterial oxygen saturation",
    tagline: "oxygen carried in arterial blood",
    what: "The share of the haemoglobin (the oxygen-carrying protein in red blood cells) in arterial blood that is loaded with oxygen, in %. Blood leaves healthy lungs almost fully loaded, so normal is about 95–100 %. A finger probe (pulse oximeter) estimates it through the skin. The model's value is the saturation in the body's arteries.",
    site: ["aorta", "bodyArteries"],
    low: {
      meaning: "Too little oxygen in the arterial blood (hypoxaemia; below about 85 % the lips turn blue, called cyanosis). Either the lungs fail to load the blood (lung disease, a clot in the lung arteries), or oxygen-poor blood from the veins bypasses the lungs through a hole in the heart (a right-to-left shunt).",
      affects: [
        { part: "lungs", what: "load less oxygen into the blood passing through", why: "fluid, disease or a clot leaves parts of the lung with blood flow but no air, or air but no flow" },
        { part: "septum", what: "a hole in it (a VSD) can let oxygen-poor blood cross from the RV into the LV", why: "the right side's pressure has risen to match or exceed the left's" },
        { part: "atrialSeptum", what: "an opening between the atria can do the same", why: "RA pressure rises above LA pressure, as with a failing RV or severe TR" },
        { part: "body", what: "tissues get less oxygen: breathlessness, tiredness", why: "each litre of blood carries less oxygen" },
        { part: "blood", what: "over months the body makes more red cells, and the blood thickens", why: "the kidneys sense the low oxygen and release a hormone (erythropoietin) that drives red-cell production" },
      ],
      watch: ["Oxygen colours: oxygen-poor blood appears in the left heart and aorta.", "Shunt jets: flow crossing from the right side to the left."],
    },
    watch: ["Oxygen colours: the left heart and aorta carry fully loaded blood; the right heart carries the body's returning blood, at about 75 %."],
  },

  qpQs: {
    label: "Qp:Qs",
    tagline: "lung flow against body flow",
    what: "The blood flow through the lungs (Qp, pulmonary) divided by the flow to the body (Qs, systemic). Without a shunt (a hole or channel that lets blood cross between the two circuits) every drop passes through both in turn, so the ratio is 1. On echo it comes from Doppler flow in the two outflow tracts; the model reads the flows directly. The tile appears only when the ratio is away from 1.",
    site: ["pulmonaryArtery", "aorta"],
    low: {
      meaning: "Below 1: a right-to-left shunt. Some oxygen-poor blood crosses from the right side to the left and goes to the body without passing through the lungs. It happens when right-sided pressure is higher, as in tetralogy of Fallot (a VSD with a narrowed RV outflow) or Eisenmenger syndrome (a long-standing shunt reversed by high lung pressure).",
      affects: [
        { part: "septum", what: "blood crosses from the RV to the LV through a VSD", why: "the RV's pressure equals or exceeds the LV's" },
        { part: "atrialSeptum", what: "blood crosses from the RA to the LA through an opening between the atria", why: "RA pressure is higher, as with a stiff or failing RV or severe TR" },
        { part: "lungVessels", what: "carry less blood than the body receives", why: "part of the blood returning from the body skips them" },
        { part: "body", what: "gets less oxygen; lips and fingers look blue (cyanosis)", why: "oxygen-poor blood mixes into the arterial supply" },
        { part: "blood", what: "over months the body makes more red cells", why: "the kidneys sense the low oxygen and release a hormone that drives red-cell production" },
      ],
      watch: ["Vitals: SaO₂ falls.", "Oxygen colours: oxygen-poor blood appears in the left heart and aorta."],
    },
    high: {
      meaning: "Above 1: a left-to-right shunt. Some oxygen-rich blood from the left side crosses back to the right and goes round the lungs again, through an ASD (a hole between the atria), a VSD (between the ventricles) or a PDA (an open channel between the aorta and the pulmonary artery). Above about 1.5 the shunt is significant.",
      affects: [
        { part: "atrialSeptum", what: "an ASD lets blood cross from the LA to the RA", why: "LA pressure is a little higher, and the RV fills more easily than the LV" },
        { part: "septum", what: "a VSD lets blood cross from the LV to the RV in systole", why: "LV pressure is far higher" },
        { part: "rv", what: "enlarges with an ASD", why: "it pumps the extra blood that crosses at atrial level" },
        { part: "lv", what: "and the LA enlarge with a VSD or PDA", why: "the extra lung flow returns to the left heart, which must pump it again" },
        { part: "lungVessels", what: "carry extra flow; over years their pressure can rise and the shunt can reverse", why: "the extra flow injures and thickens the small lung arteries" },
      ],
      watch: ["Shunt jets: flow crossing from the left side to the right.", "Oxygen colours: oxygen-rich blood appears in the right heart.", "Volume chart: the RV enlarges with an ASD."],
    },
    watch: ["Vitals: the Qp:Qs tile appears when the ratio is away from 1.", "Shunt jets: the direction of flow through a hole shows which way the shunt runs."],
  },

  pulsusParadoxus: {
    label: "Pulsus paradoxus",
    tagline: "pressure dip on breathing in",
    what: "How far the systolic blood pressure falls when breathing in, in mmHg: the highest systolic pressure over a breath minus the lowest. A small dip, under 10 mmHg, is normal: breathing in draws blood into the right heart and the lungs and briefly holds back the left. The name is old: when the dip is large, the pulse at the wrist can fade on breathing in although the heart keeps beating. The model reads it over several breaths; the tile appears at 10 mmHg or more in a regular rhythm.",
    site: ["aorta"],
    high: {
      meaning: "An exaggerated dip (over 10 mmHg). Classically cardiac tamponade (fluid in the pericardial sac squeezing the heart); also severe asthma, where laboured breathing swings the chest pressure hard, and sometimes a large clot in the lung arteries.",
      affects: [
        { part: "pericardium", what: "a full, tight sac stops the heart's total volume from changing", why: "in tamponade the fluid takes up the space, so the two ventricles must share what is left" },
        { part: "rv", what: "fills more on breathing in", why: "the lower chest pressure draws more blood back from the body's veins" },
        { part: "septum", what: "bows into the LV on breathing in", why: "the filling RV can only expand at the LV's expense" },
        { part: "lv", what: "fills less on breathing in, so the next beats eject less", why: "the septum crowds it, and blood pools in the lungs' vessels" },
        { part: "aorta", what: "systolic pressure falls with each breath in and recovers on breathing out", why: "it follows the LV's smaller strokes" },
        { part: "lungs", what: "in severe asthma, hard breathing makes the chest pressure swing widely", why: "the effort of pulling air through narrowed airways" },
      ],
      watch: ["Pressure chart: the aortic peaks rise and fall with breathing.", "Volume chart: the LV and RV volumes move in opposite directions with each breath."],
    },
    watch: ["Pressure chart: the aortic peaks over several breaths.", "Vitals: the pulsus paradoxus tile appears at 10 mmHg or more."],
  },

  ischaemia: {
    label: "Ischaemic LV share",
    tagline: "heart muscle short of blood",
    what: "How much of the LV's contraction is lost because its muscle gets less blood than it needs (ischaemia), in %. For each segment of the LV wall, the model compares the most blood its coronary artery (the LAD, circumflex or RCA) can deliver with the oxygen the beat demands (set by heart rate, pressure and wall stress), and adds up the shortfall. Healthy is 0; the tile appears above 2 %. In a patient there is no single number: ischaemia shows as chest pain, ECG changes, and segments that move weakly on echo.",
    site: ["lad", "lcx", "rca"],
    high: {
      meaning: "Part of the LV muscle is starved of blood, usually beyond a narrowed coronary artery. A very tight narrowing (over about 90 %) does it at rest; a moderate one only when the heart works harder, because demand rises while supply cannot. A thick LV, as with aortic stenosis, can become ischaemic on exertion even with clear arteries.",
      affects: [
        { part: "lv", what: "the starved segments contract weakly or not at all; EF and stroke volume fall", why: "muscle short of oxygen cannot keep up its contraction" },
        { part: "lad", what: "its territory (the front wall, septum and apex) is the largest at risk", why: "the LAD supplies nearly half the LV muscle" },
        { part: "la", what: "pressure rises", why: "ischaemic muscle also relaxes poorly and stiffens, so the LV fills at a higher pressure" },
        { part: "mitral", what: "can begin to leak", why: "a weak wall no longer holds the papillary muscles (which anchor the leaflets) in place" },
        { part: "nerves", what: "chest pain or tightness (angina), and a rise in sympathetic drive", why: "the starved muscle releases substances that stimulate pain nerves" },
      ],
      watch: ["Wall motion colours: the starved segments show as hypokinetic (moving weakly) or akinetic (not moving).", "Vitals: the share grows when heart rate or blood pressure rises (more demand), and LV EF falls with it."],
    },
    watch: ["Wall motion colours: segments short of blood move weakly or not at all.", "Vitals: the ischaemic LV tile appears above 2 %."],
  },

  pericardialPressure: {
    label: "Pericardial pressure",
    tagline: "pressure in the sac around the heart",
    what: "The pressure inside the pericardium, the thin sac around the heart, in mmHg. Normally the sac is slack and holds only a few spoonfuls of fluid, so the pressure is near zero (0–2 mmHg). Once the heart plus any fluid fills it, the pressure climbs steeply and adds to the pressure in every chamber. In a patient it is measured with a needle in the sac; the tile appears above 2 mmHg.",
    site: ["pericardium"],
    high: {
      meaning: "The sac is tight: fluid (an effusion), blood, or a stiff, scarred sac (constriction) presses on the heart. When the pressure rises to meet the pressures in the atria, the heart cannot fill: cardiac tamponade, an emergency treated by draining the fluid.",
      affects: [
        { part: "pericardium", what: "tightens; its pressure rises steeply", why: "the sac stretches only so far, especially when fluid gathers fast" },
        { part: "rv", what: "is squeezed and fills less", why: "the right side runs at the lowest pressure, so it is compressed first" },
        { part: "lv", what: "fills less; stroke volume and blood pressure fall", why: "the pressure outside leaves less room to fill" },
        { part: "cavae", what: "pressure rises: swollen neck veins", why: "blood backs up in front of a heart that cannot fill" },
        { part: "sinusNode", what: "the heart speeds up", why: "to hold output up as each beat shrinks" },
        { part: "blood", what: "volume rises over hours to days", why: "the kidneys retain salt and water, raising the venous pressure that keeps the heart filling" },
      ],
      watch: ["Pressure chart: the LA and LV diastolic pressures rise toward the same level.", "Vitals: pulsus paradoxus appears as the ventricles compete for space."],
    },
    watch: ["The pericardium (sac) drawn around the heart, with any effusion layer.", "Vitals: the pericardial pressure tile appears above 2 mmHg."],
  },
};
