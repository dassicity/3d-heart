import type { Measurement, MeasurementId } from "../measurements";
import type { Affect } from "../types";

/** A narrowed mitral valve: shown for a high gradient or long PHT, and for a small valve area. */
const MITRAL_STENOSIS: readonly Affect[] = [
  { part: "mitral", what: "opens only a little; blood squeezes through as a fast jet", why: "scarred, thickened leaflets (usually rheumatic) are fused at their edges" },
  { part: "la", what: "pressure rises; over years it enlarges and atrial fibrillation becomes likely", why: "it must force blood through the narrow valve" },
  { part: "lv", what: "underfilled, so it pumps out less", why: "blood cannot get in fast enough" },
  { part: "pulmonaryVeins", what: "pressure rises; fluid can seep into the lungs (breathlessness)", why: "they drain into the high-pressure LA" },
  { part: "pulmonaryArtery", what: "pressure rises (pulmonary hypertension)", why: "it sits behind the high LA pressure" },
  { part: "rv", what: "pumps against high pressure and thickens", why: "it must push blood through the high-pressure lungs" },
];

const MITRAL_STENOSIS_WATCH = [
  "Domed, thickened mitral leaflets that open only a little.",
  "Pressure chart: LA pressure stays well above LV pressure through diastole (the gradient).",
];

/** Echo-report measurements: chambers, walls and valves (see WRITING.md and measurements.ts). */
export const ECHO_MEASUREMENTS: Partial<Record<MeasurementId, Measurement>> = {
  lvSize: {
    label: "LV size",
    tagline: "how large the left ventricle is",
    what: "How large the LV is at its fullest (end of diastole, when it has filled) and its emptiest (end of systole, when it has pumped). An echo measures its inside diameter on the PLAX view, along an M-mode line at the tips of the mitral leaflets: LVIDd, normal about 42–58 mm, and LVIDs, about 25–40 mm. The vitals give the model's true volumes, LV EDV and ESV; a normal EDV is about 65–160 mL.",
    site: ["lv"],
    low: {
      meaning: "A small LV: it is underfilled (too little blood volume, or fluid around the heart squeezing it), thick walls crowd its cavity (hypertrophy), or the body is small. A small LVIDs on its own usually means the LV empties well.",
      affects: [
        { part: "lv", what: "holds less blood, so each beat pumps out less", why: "less room to fill, or too little blood coming in" },
        { part: "la", what: "pressure is low if the LV is simply underfilled, high if thick walls or a squeezing sac resist filling", why: "LA pressure follows how hard the LV is to fill" },
        { part: "aorta", what: "output and blood pressure can fall", why: "a smaller fill gives a smaller stroke volume" },
        { part: "nerves", what: "the heart speeds up", why: "the baroreflex senses the lower pressure and tries to hold output up" },
      ],
      watch: ["PV loop: narrow and shifted to smaller volumes."],
    },
    high: {
      meaning: "A dilated LV. Either it carries extra volume (a leaking aortic or mitral valve, a shunt, or an athlete's training), or its muscle is weak and stretches to keep its stroke volume up (dilated cardiomyopathy, or after a heart attack). A large LVIDs means it is not emptying well.",
      affects: [
        { part: "lv", what: "walls stretch and thin; each fibre carries more strain (wall stress) and needs more oxygen", why: "the larger the chamber, the more tension its wall needs to build the same pressure" },
        { part: "mitral", what: "can begin to leak (functional MR)", why: "a stretched LV widens the valve ring and pulls the leaflets apart" },
        { part: "la", what: "pressure rises; over time it enlarges", why: "a weak or overfilled LV needs a higher filling pressure" },
        { part: "pulmonaryVeins", what: "pressure rises; fluid can seep into the lungs (breathlessness)", why: "they drain into the high-pressure LA" },
        { part: "lvThrombus", what: "a clot can form near the apex when the LV also contracts weakly", why: "blood moves slowly in a large, weak ventricle" },
        { part: "blood", what: "circulating volume increases", why: "the kidneys retain salt and water when output falls or a leak needs a bigger fill" },
      ],
      watch: ["A wide, round LV cavity in the PLAX or PSAX echo views.", "PV loop: shifted to larger volumes."],
    },
    watch: [
      "Volume chart: the LV line's highest point is the EDV, its lowest the ESV.",
      "Echo report: LVIDd and LVIDs; vitals: LV EDV/ESV. LVID is one line through the LV, so it can miss a ventricle that has grown unevenly (around an old infarct at the apex, say).",
    ],
  },

  wallThickness: {
    label: "LV wall thickness",
    tagline: "thickness of the left ventricle's walls",
    what: "How thick the LV muscle is at the end of diastole: the septum (the wall between the ventricles, IVSd) and the back wall (PWTd), measured on the same PLAX M-mode line as LV size; normal is 6–10 mm each. From these and the cavity diameter the report works out the relative wall thickness (2 × PWTd ÷ LVIDd, normal up to 0.42) and the LV mass (normal about 88–224 g). The mass is arithmetic on the three lengths, not a separate measurement.",
    site: ["lv"],
    low: {
      meaning: "Thin walls: usually a stretched, dilated LV (dilated cardiomyopathy) or a scar where a heart attack killed the muscle. A low relative wall thickness means the cavity has grown more than the wall, as under a volume load.",
      affects: [
        { part: "lv", what: "contracts weakly where it is thin; a thin scar can bulge outwards in systole (aneurysm)", why: "stretched or scarred muscle has fewer working fibres" },
        { part: "la", what: "pressure often rises", why: "a dilated, weak LV needs a higher filling pressure" },
      ],
      watch: ["Wall motion colours: thin, scarred segments move little or bulge out."],
    },
    high: {
      meaning: "Thick walls (hypertrophy). Usually the muscle has grown against a long-standing pressure load, such as high blood pressure or aortic stenosis. It can also be inherited (hypertrophic cardiomyopathy, HCM, often with a much thicker septum), or come from deposits in the wall rather than muscle (amyloidosis). A relative wall thickness above 0.42 means the wall has thickened around a normal cavity (concentric); a high mass with a normal ratio means a large cavity (eccentric, as with a leaking valve).",
      affects: [
        { part: "lv", what: "stiffens and relaxes slowly, so it needs a higher pressure to fill (diastolic dysfunction)", why: "thick muscle is stiff; deposits stiffen it further" },
        { part: "la", what: "pressure rises; over time it enlarges and atrial fibrillation becomes likelier", why: "it must push blood into a stiff LV" },
        { part: "lad", what: "less spare blood flow for the heart muscle (all three coronary territories)", why: "thick muscle outgrows its small vessels, so exercise can cause angina (chest pain from short supply)" },
        { part: "lcx", what: "less spare blood flow", why: "as for the LAD territory" },
        { part: "rca", what: "less spare blood flow", why: "as for the LAD territory" },
        { part: "lvot", what: "can narrow during ejection in obstructive HCM", why: "the thick septum bulges into the outflow and draws the mitral leaflet against it" },
      ],
      watch: ["Thick LV walls in the PSAX echo views or the short-axis cut.", "PV loop: the bottom (filling) edge climbs steeply."],
    },
    watch: [
      "Echo report: IVSd and PWTd, relative wall thickness and LV mass.",
      "The LV walls thicken as the muscle contracts; these values are taken at end-diastole, when the walls are thinnest.",
    ],
  },

  aorticRoot: {
    label: "Aortic root size",
    tagline: "width of the aorta above the valve",
    what: "The width of the first part of the aorta at the sinuses (the three bulges just above the aortic valve, where the coronary arteries begin). An echo measures it on the PLAX view at the end of diastole; normal is about 29–37 mm in an adult man, a little less in a woman or a small adult. In the model it follows the size of the valve ring and the Aortic root size condition.",
    site: ["aorticRoot"],
    low: {
      meaning: "A narrow root is rarely a problem in itself; it usually goes with a small body. It makes the LA/Ao ratio look high even when the LA is normal.",
      affects: [{ part: "aorticRoot", what: "narrower than usual", why: "it scales with body size and the valve ring" }],
    },
    high: {
      meaning: "A dilated root. Its wall is weak (Marfan syndrome, an inherited weakness of connective tissue; a two-leaflet aortic valve) or has been stretched by years of high blood pressure. The wider it gets, the more the valve leaks and the higher the risk of a tear in the wall (dissection); surgery is usually considered at about 50–55 mm.",
      affects: [
        { part: "aortic", what: "a central leak in diastole (aortic regurgitation)", why: "the widened root pulls the cusps apart so they no longer meet" },
        { part: "lv", what: "fills more and, over years, enlarges", why: "blood falls back from the aorta every diastole" },
        { part: "aorticRoot", what: "its wall is under more strain and can tear (dissection)", why: "a wider tube at the same pressure stretches its wall harder" },
        { part: "mitral", what: "in Marfan syndrome a leaflet can bulge back into the LA (prolapse) and leak", why: "the same connective-tissue weakness affects the leaflets" },
      ],
      watch: ["With flow jets on, a central jet back into the LV during diastole once the root is wide."],
    },
    watch: ["The root just above the aortic valve in the PLAX echo view.", "Echo report: the aortic root, and the LA/Ao ratio that uses it."],
  },

  mitralInflow: {
    label: "Mitral inflow",
    tagline: "how the left ventricle fills",
    what: "The speed of blood flowing from the LA into the LV in diastole, recorded by Doppler at the tips of the mitral leaflets (A4C view). It has two waves: E, early filling as the LV relaxes and draws blood in (normal 0.6–1.3 m/s), and A, the atrium's own contraction at the end (the atrial kick, 0.3–0.9 m/s). Their ratio E/A is normally 0.8–2, and the deceleration time (DT), how quickly the E wave slows, is 160–240 ms. In atrial fibrillation there is no A wave, so no E/A.",
    site: ["mitral"],
    low: {
      meaning: "A low E/A, with a tall A wave and a long DT, means the LV relaxes slowly (impaired relaxation): less blood enters early and the atrium does more of the filling. It is common with age, thick walls and ischaemia (too little blood supply); filling pressure is usually still normal. A low E alone can also mean too little blood to fill with. (A short DT or a small A wave points the other way, to the restrictive pattern of a high E/A.)",
      affects: [
        { part: "lv", what: "fills slowly early in diastole and leans on the atrial kick", why: "its muscle takes longer to relax and let its pressure fall" },
        { part: "la", what: "contracts harder and enlarges over years; losing its kick (in atrial fibrillation) hurts filling more than usual", why: "it has to push in the blood the LV did not draw in early" },
      ],
      watch: ["Volume chart: the LV line rises slowly early in diastole, then jumps with the atrial kick."],
    },
    high: {
      meaning: "A high E/A, with a short DT and a small A wave, is a restrictive pattern: a high LA pressure drives blood in fast, but a stiff LV's pressure rises quickly and stops it early. It is seen in advanced heart failure, stiff or infiltrated heart muscle, and constriction (a stiff sac around the heart). In the young and in athletes a high E/A with a normal DT is healthy: brisk relaxation. (A long DT or a tall A wave points the other way, to slow relaxation.)",
      affects: [
        { part: "la", what: "pressure is high", why: "it must push blood into a stiff, full LV" },
        { part: "lv", what: "fills almost only in early diastole; its pressure climbs steeply with little filling", why: "a stiff wall resists stretch, and the atrial kick adds little against the high pressure" },
        { part: "pulmonaryVeins", what: "pressure rises; fluid can seep into the lungs (breathlessness)", why: "they drain into the high-pressure LA" },
      ],
      watch: ["Pressure chart: LA pressure high, and the LV line climbing steeply soon after the mitral valve opens.", "PV loop: the bottom (filling) edge climbs steeply."],
    },
    watch: [
      "Vitals: mitral E/A.",
      "Echo report: E, A, E/A and DT. A normal E/A can hide a raised filling pressure (a pseudonormal pattern): E/e′ and LA size tell them apart.",
      "A fast E that slows only gradually (long DT and PHT) points to a narrowed mitral valve rather than a filling problem.",
      "Raise the heart rate: diastole shortens and the E and A waves merge.",
    ],
  },

  mitralGradient: {
    label: "Mitral valve gradient",
    tagline: "pressure drop across the mitral valve",
    what: "The pressure difference between the LA and LV while the mitral valve is open, worked out from the speed of the inflow jet by Doppler (pressure difference ≈ 4 × speed²). The mean gradient is normally below 5 mmHg. The pressure half-time (PHT, normally 30–80 ms) is how long the gradient takes to halve: the narrower the valve, the longer. Hatle's rule turns it into a valve area, MVA = 220 ÷ PHT (normal 3–6 cm²). PHT also lengthens when the LV relaxes slowly, and the rule is unreliable in atrial fibrillation or with a leaking aortic valve, so the area can mislead.",
    site: ["mitral"],
    low: {
      meaning: "A small valve area (MVA) means a narrowed valve: mitral stenosis, significant below about 1.5 cm² and severe below 1.0 cm². Check the gradient too, since a slowly relaxing LV also lengthens the PHT behind the area. (A low inflow speed or a very short PHT is different: little blood crossing the valve, or an LV whose pressure rises fast as it fills.)",
      affects: MITRAL_STENOSIS,
      watch: MITRAL_STENOSIS_WATCH,
    },
    high: {
      meaning: "A high gradient, a fast inflow jet or a long PHT means blood is forced through a narrowed valve: mitral stenosis, almost always from rheumatic fever years earlier. A mean gradient above about 10 mmHg is severe. More flow across a normal valve (a leak, a fast heart, anaemia, pregnancy) also raises the speed and gradient a little. (A valve area above the normal range is not a bigger valve: it comes from a very short PHT.)",
      affects: MITRAL_STENOSIS,
      watch: MITRAL_STENOSIS_WATCH,
    },
    watch: [
      "Echo report: peak velocity and gradients, PHT and the valve area from it.",
      "With a narrowed valve, raise the heart rate: the gradient climbs, because diastole (the filling time) shortens.",
    ],
  },

  fillingPressure: {
    label: "Filling pressure (E/e′)",
    tagline: "pressure needed to fill the ventricle",
    what: "An estimate of the pressure needed to fill the LV, which is close to the LA pressure. e′ is how fast the mitral valve ring moves away from the apex as the LV relaxes in early diastole, measured by tissue Doppler (normal above about 0.10 m/s). Dividing the inflow speed E by it gives E/e′: below about 14 is normal; higher means the LA is pushing hard to fill an LV that relaxes slowly or is stiff. The circulation model behind the drawn heart has no ring speed to read, so here e′ is estimated from how fast LV pressure falls (its relaxation time constant τ, tau: e′ ≈ 400 ÷ τ cm/s); the report marks both rows as from relaxation.",
    site: ["mitral", "lv"],
    low: {
      meaning: "A low e′ means the LV muscle relaxes slowly (impaired relaxation), as with age, thick walls, ischaemia or a weak LV. At first the filling pressure stays normal, because the atrial kick does more of the filling. A low E/e′ (below 4) is uncommon and simply means a low filling pressure.",
      affects: [
        { part: "lv", what: "fills slowly in early diastole", why: "its pressure falls slowly as the muscle relaxes, so less blood is drawn in" },
        { part: "la", what: "contracts harder; over years its pressure and size rise", why: "it must finish filling an LV that relaxes late" },
      ],
      watch: ["Pressure chart: the LV line falls slowly after the aortic valve shuts."],
    },
    high: {
      meaning: "A high E/e′ (above about 14) means the LV needs a high pressure to fill: the LA pressure behind it is raised, and fluid can back up into the lungs. It is a sign of a stiff or failing LV, whether the EF is normal or reduced. A high e′ alone just means brisk relaxation, as in the young. E/e′ is less reliable with a narrowed or leaking mitral valve.",
      affects: [
        { part: "lv", what: "its pressure is high in diastole", why: "it relaxes slowly or its wall is stiff" },
        { part: "la", what: "pressure rises; over time it enlarges", why: "it must push blood into an LV that resists filling" },
        { part: "pulmonaryVeins", what: "pressure rises; fluid can seep into the lungs (breathlessness)", why: "they drain into the high-pressure LA" },
        { part: "pulmonaryArtery", what: "pressure rises", why: "it sits behind the high LA pressure" },
      ],
      watch: ["Vitals: LA pressure. E/e′ is meant to track it, so compare the two."],
    },
    watch: [
      "Echo report: e′ and E/e′, both marked as from relaxation.",
      "Pressure chart: the LA line (the true filling pressure in this model) beside the LV line in diastole.",
    ],
  },

  aorticVelocity: {
    label: "Aortic valve velocity",
    tagline: "speed of blood leaving the heart",
    what: "The fastest speed of blood through the aortic valve as the LV ejects, measured by Doppler from the apex. The simplified Bernoulli rule turns it into the pressure difference across the valve: the peak gradient is 4 × speed², and the mean gradient is the average over ejection. Normal peak speed is below about 2.5 m/s (usually near 1–1.5), with a mean gradient below 10 mmHg. In the model the speed is the flow through the valve divided by its open area.",
    site: ["aortic"],
    low: {
      meaning: "A slow jet means little blood leaves with each beat: a small stroke volume from a weak or underfilled LV. With a narrowed valve, a weak LV may not push hard enough to make a fast jet (low-flow, low-gradient stenosis), so a modest speed can understate how narrow the valve is.",
      affects: [
        { part: "lv", what: "ejects a small stroke volume", why: "weak contraction or too little filling" },
        { part: "aorta", what: "forward output and blood pressure fall", why: "less blood leaves the LV each beat" },
      ],
      watch: ["Vitals: LV stroke volume and EF beside the speed."],
    },
    high: {
      meaning: "A fast jet means the LV is pushing blood through a narrowing: aortic stenosis (a stiff, calcified or two-leaflet valve), or a narrowing just below the valve, as in obstructive HCM. Stenosis is severe above 4 m/s or a mean gradient of 40 mmHg. A larger or faster stroke through a normal valve (a leaking aortic valve, anaemia, fever, exercise) raises the speed more mildly.",
      affects: [
        { part: "lv", what: "pressure inside rises far above aortic pressure; over years its walls thicken and stiffen", why: "it must push blood through the narrowing" },
        { part: "aorta", what: "the pulse rises slowly and peaks late", why: "blood trickles through the narrow valve instead of rushing out" },
        { part: "lad", what: "less spare blood flow for the heart muscle (all three coronary territories)", why: "thickened muscle outgrows its small vessels, so exercise can cause angina (chest pain from short supply)" },
        { part: "lcx", what: "less spare blood flow", why: "as for the LAD territory" },
        { part: "rca", what: "less spare blood flow", why: "as for the LAD territory" },
        { part: "body", what: "faintness or breathlessness on exertion", why: "output cannot rise much through a fixed, narrow valve" },
      ],
      watch: ["The thin, fast jet into the aorta with flow jets on.", "PV loop: tall and narrow."],
    },
    watch: [
      "Echo report: aortic peak velocity, peak and mean gradients.",
      "Pressure chart: the gap between the LV and aortic lines while the valve is open is the gradient.",
    ],
  },

  rvsp: {
    label: "RV systolic pressure",
    tagline: "peak pressure in the right ventricle",
    what: "The peak pressure in the RV as it pumps. Unless the pulmonary valve is narrowed, it equals the systolic pressure in the pulmonary artery, the vessel to the lungs. An echo cannot see it directly: it measures the speed of the jet leaking back through the tricuspid valve (TR velocity, normal below about 2.8 m/s), turns that into the RV–RA pressure difference (4 × speed²), and adds an estimate of RA pressure. Normal RVSP is about 15–35 mmHg. The model adds its own RA pressure, and reads the jet speed even when there is no leak; a real scan needs at least a trace of one.",
    site: ["rv", "tricuspid", "pulmonaryArtery"],
    low: {
      meaning: "A low RVSP usually just means low lung pressures, which is healthy. It can read falsely low when the RV is too weak to build pressure (as after an RV infarction), or with a torrential tricuspid leak, where RV and RA pressures run together.",
      affects: [{ part: "rv", what: "pumps against little resistance", why: "the lung vessels are wide open, or the RV is too weak to raise its pressure" }],
    },
    high: {
      meaning: "Pulmonary hypertension: high pressure in the lung arteries. Most often it backs up from the left heart (mitral valve disease, a stiff or failing LV). It also comes from lung disease and low oxygen, clots in the lungs (pulmonary embolism), narrowing of the lung arteries themselves, or a shunt that floods the lungs. A narrowed pulmonary valve raises RVSP without raising lung pressure.",
      affects: [
        { part: "pulmonaryArtery", what: "pressure rises and the artery widens", why: "blood is pushed into lung vessels that resist it, or that sit behind a high LA pressure" },
        { part: "rv", what: "its wall thickens; later it dilates and weakens", why: "it is built for low pressure and copes poorly with a high load" },
        { part: "septum", what: "flattens into a D-shape, pushed toward the LV", why: "RV pressure approaches LV pressure" },
        { part: "tricuspid", what: "leaks more", why: "a dilated RV stretches the valve ring" },
        { part: "ra", what: "pressure rises and it enlarges", why: "it fills a stiff, high-pressure RV and receives the tricuspid leak" },
        { part: "cavae", what: "stay full; neck veins, liver and ankles swell (oedema)", why: "they drain into the high-pressure RA" },
        { part: "lv", what: "underfills, so output can fall", why: "less blood crosses the lungs, and the flattened septum crowds it" },
      ],
      watch: ["In pressure colours, the RV and pulmonary artery running hot.", "The septum flattening into a D-shape (try a PSAX echo view)."],
    },
    watch: [
      "Vitals: RVSP.",
      "Echo report: TR velocity, its gradient (4V²) and RVSP.",
      "With flow jets on, any jet back through the tricuspid valve into the RA.",
    ],
  },

  rvFunction: {
    label: "RV function (TAPSE)",
    tagline: "how well the right ventricle pumps",
    what: "TAPSE (tricuspid annular plane systolic excursion) is how far the outer edge of the tricuspid valve ring moves toward the apex as the RV contracts, measured by M-mode in the A4C view. The RV pumps mainly by shortening from base to tip, so this one distance tracks its pumping well. Normal is about 17–30 mm; below 17 mm suggests a weak RV. In the model it is read from the drawn heart, from its fullest to its emptiest pose.",
    site: ["rv", "tricuspid"],
    low: {
      meaning: "A weak RV (RV systolic dysfunction): after an RV infarction (a heart attack in the RCA territory), against high lung pressure (pulmonary hypertension, pulmonary embolism), or from disease of its own muscle (arrhythmogenic cardiomyopathy, where fat and scar replace it). TAPSE reads one wall in one direction, so it can fall after heart surgery while the RV still pumps adequately.",
      affects: [
        { part: "rv", what: "dilates and contracts weakly", why: "a weak or overloaded muscle stretches to keep its stroke volume up" },
        { part: "tricuspid", what: "leaks (functional TR)", why: "the dilated RV stretches the valve ring" },
        { part: "ra", what: "pressure rises and it enlarges", why: "blood backs up behind an RV that cannot empty" },
        { part: "cavae", what: "stay full; neck veins, liver and ankles swell (oedema)", why: "they drain into the high-pressure RA" },
        { part: "lv", what: "underfills; output and blood pressure fall", why: "less blood crosses the lungs, and a dilated RV pushes the septum into the LV" },
      ],
      watch: ["Volume chart: the RV line swings less between its highest and lowest point."],
    },
    high: {
      meaning: "A large TAPSE means a vigorous RV: an athlete's heart or a high-output state, or an RV pumping extra volume (a hole between the atria, or a leaking tricuspid or pulmonary valve).",
      affects: [{ part: "rv", what: "moves more and pumps a larger stroke volume", why: "a bigger fill from a shunt or leak, or strong contraction" }],
    },
    watch: ["The A4C echo view: the tricuspid ring moving toward the apex each beat.", "Echo report: TAPSE."],
  },

  lvLongAxis: {
    label: "LV long-axis motion (MAPSE)",
    tagline: "how far the mitral ring moves",
    what: "MAPSE (mitral annular plane systolic excursion) is how far the mitral valve ring moves toward the apex as the LV contracts, here at its outer (lateral) edge, measured by M-mode in the A4C view; normal is about 10–20 mm. It shows the LV shortening from base to tip, which is driven by fibres running lengthwise just under its inner lining. In the model it is read from the drawn heart, from its fullest to its emptiest pose.",
    site: ["lv", "mitral"],
    low: {
      meaning: "Weak lengthwise shortening. The lengthwise fibres under the inner lining are the first to suffer from ischaemia, thick walls or stiffening deposits, so MAPSE often falls before EF does: the LV holds its EF for a while by squeezing inwards harder.",
      affects: [
        { part: "lv", what: "shortens less from base to tip; stroke volume eventually falls", why: "its lengthwise fibres are damaged, starved of blood or stiff" },
        { part: "la", what: "fills less well during systole", why: "the ring moving down normally stretches the LA and draws blood in from the lung veins" },
      ],
      watch: ["Echo report: a low MAPSE beside a normal EF is early, lengthwise weakness."],
    },
    high: {
      meaning: "A large MAPSE means vigorous lengthwise shortening: an athlete's heart, or an overactive (hyperdynamic) LV in exercise, anaemia, fever or an overactive thyroid.",
      affects: [{ part: "lv", what: "shortens strongly from base to tip", why: "strong contraction or high sympathetic drive" }],
    },
    watch: ["The A4C echo view: the mitral ring moving toward the apex each beat.", "Echo report: MAPSE beside EF."],
  },
};
