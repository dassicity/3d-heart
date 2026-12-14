# Variabilities

> Generated from `web/src/variabilities/` by `npm run docs` — do not edit by hand.
> `tests/doc.test.ts` fails when this file is out of date.

The simulator currently offers **120 variabilities** in 13 groups and **20 presets**. Every variability is `simulated` today; its `source` becomes `data-driven` once it is bound to patient features. The full planned catalogue is in [PLAN.md](PLAN.md).

Default settings are **bold**. Numeric controls that follow a choice jump to that choice's value when it changes and stay editable.

## Valves

| Variability | Fidelity | What it does |
|---|---|---|
| Aortic stenosis | full | Narrowed LV outflow: a high-velocity jet and a pressure gradient across the valve; chronic course thickens and stiffens the LV. |
| Aortic regurgitation | full | Blood leaks back into the LV in diastole: wide pulse pressure; chronic course dilates the LV to keep forward output up. |
| Mitral stenosis | full | Rheumatic narrowing of LV inflow: domed, thickened leaflets, a diastolic gradient, a high-pressure dilated LA and, in the chronic course, pulmonary hypertension. |
| Mitral regurgitation | full | Blood leaks back into the LA in systole: a large LA pressure wave; chronic course dilates the LA and LV. Primary MR prolapses one segment and aims the jet away from it; rheumatic MR restricts the leaflets and aims it toward the posterior leaflet. |
| Tricuspid stenosis | full | Rheumatic narrowing of RV inflow: a diastolic gradient and a high-pressure, enlarged RA. |
| Tricuspid regurgitation | full | Blood leaks back into the RA in systole; chronic course dilates the RA and RV. |
| Pulmonary stenosis | full | Narrowed RV outflow (usually a congenital domed valve): a high-velocity jet and high RV pressure; chronic course thickens the RV. |
| Pulmonary regurgitation | full | Blood leaks back into the RV in diastole; chronic course dilates the RV. |

### Aortic stenosis

Narrowed LV outflow: a high-velocity jet and a pressure gradient across the valve; chronic course thickens and stiffens the LV.

- **Where** Aortic valve — won't open fully. The aortic valve, the LV's exit door to the body, is stiff and narrowed (usually calcium in older people, or a valve born with two leaflets instead of three), so it won't open fully.
- **Affects** (default settings) Left ventricle, Aorta, LAD territory, Circumflex territory, RCA territory
- **Id** `aortic-stenosis` · **fidelity** full · **source** simulated
- **Controls** — Severity: Mild / Moderate / **Severe** · Valve area 0.05–3.8 cm² (follows severity: mild 1.7, moderate 1.2, severe 0.8) · Course: **Chronic (remodelled)** / Acute · Valve: **Tricuspid, calcific** / Bicuspid · Level: **At the valve** / Below (membrane) / Above (aortic narrowing)
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *mild · chronic*: aortic peak velocity 2.4–3 m/s; aortic mean gradient 7–20 mmHg
  - *moderate · chronic*: aortic peak velocity 3–4 m/s; aortic mean gradient 20–40 mmHg
  - *severe · chronic*: aortic peak velocity 4–5.5 m/s; aortic mean gradient 40–80 mmHg; LV systolic pressure 150–230 mmHg; aortic systolic pressure 95–145 mmHg

### Aortic regurgitation

Blood leaks back into the LV in diastole: wide pulse pressure; chronic course dilates the LV to keep forward output up.

- **Where** Aortic valve — leaks back in diastole. The aortic valve doesn't close fully, so while the heart relaxes (diastole), blood leaks from the aorta back into the LV.
- **Affects** (default settings) Left ventricle, Aorta, Blood volume and content
- **Id** `aortic-regurgitation` · **fidelity** full · **source** simulated
- **Controls** — Severity: Mild / Moderate / **Severe** · Regurgitant orifice 0.05–1 cm² (follows severity: mild 0.07, moderate 0.2, severe 0.5) · Course: **Chronic (remodelled)** / Acute
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *mild · chronic*: aortic regurgitant fraction 0.1–0.3
  - *moderate · chronic*: aortic regurgitant fraction 0.3–0.5
  - *severe · chronic*: aortic regurgitant fraction 0.5–0.75; pulse pressure 55–110 mmHg; aortic diastolic pressure 35–62 mmHg; LV end-diastolic volume 180–320 mL; effective (forward) output 3.8–7 L/min
  - *severe · acute*: LV end-diastolic pressure 16–50 mmHg; effective (forward) output 2–4.8 L/min

### Mitral stenosis

Rheumatic narrowing of LV inflow: domed, thickened leaflets, a diastolic gradient, a high-pressure dilated LA and, in the chronic course, pulmonary hypertension.

- **Where** Mitral valve — narrowed inflow to the LV. The mitral valve, between the LA and LV, is scarred and narrowed, almost always by rheumatic fever years earlier. Its leaflets thicken and dome like a sail instead of opening wide.
- **Affects** (default settings) Left atrium, Left ventricle, Lung blood vessels, Pulmonary artery, Right ventricle, Blood volume and content
- **Id** `mitral-stenosis` · **fidelity** full · **source** simulated
- **Controls** — Severity: Mild / Moderate / **Severe** · Valve area 0.05–5 cm² (follows severity: mild 1.8, moderate 1.3, severe 0.9) · Course: **Chronic (remodelled)** / Acute
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *mild · chronic*: mitral mean gradient 1.5–5 mmHg
  - *moderate · chronic*: mitral mean gradient 5–10 mmHg
  - *severe · chronic*: mitral mean gradient 10–22 mmHg; mean LA pressure 15–35 mmHg; PA systolic pressure 40–80 mmHg

### Mitral regurgitation

Blood leaks back into the LA in systole: a large LA pressure wave; chronic course dilates the LA and LV. Primary MR prolapses one segment and aims the jet away from it; rheumatic MR restricts the leaflets and aims it toward the posterior leaflet.

- **Where** Mitral valve — leaks back into the LA. The mitral valve doesn't seal when the LV contracts, so part of each beat leaks backwards into the LA instead of going out to the body.
- **Affects** (default settings) Left atrium, Left ventricle, Pulmonary veins, Blood volume and content
- **Id** `mitral-regurgitation` · **fidelity** full · **source** simulated
- **Controls** — Severity: Mild / Moderate / **Severe** · Regurgitant orifice 0.05–1.2 cm² (follows severity: mild 0.12, moderate 0.3, severe 0.5) · Course: **Chronic (remodelled)** / Acute · Mechanism: **Primary · prolapse** / Primary · flail / Rheumatic (restricted leaflets) / Secondary (functional) · Segment: A1 / A2 / A3 / P1 / **P2** / P3
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *mild · chronic*: mitral regurgitant fraction 0.1–0.3
  - *moderate · chronic*: mitral regurgitant fraction 0.3–0.5
  - *severe · chronic*: mitral regurgitant fraction 0.5–0.75; mean LA pressure 10–28 mmHg; LV end-diastolic volume 170–300 mL; LV ejection fraction 0.55–0.8
  - *severe · acute*: peak LA pressure (v-wave) 18–80 mmHg; effective (forward) output 2–4.8 L/min

### Tricuspid stenosis

Rheumatic narrowing of RV inflow: a diastolic gradient and a high-pressure, enlarged RA.

- **Where** Tricuspid valve — narrowed inflow to the RV. The tricuspid valve, between the RA and RV, is narrowed (rare, almost always rheumatic and alongside mitral disease).
- **Affects** (default settings) Right atrium, Right ventricle, Venae cavae, Blood volume and content
- **Id** `tricuspid-stenosis` · **fidelity** full · **source** simulated
- **Controls** — Severity: Mild / Moderate / **Severe** · Valve area 0.05–6 cm² (follows severity: mild 2, moderate 1.4, severe 0.9) · Course: **Chronic (remodelled)** / Acute
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *severe · chronic*: tricuspid mean gradient 4–12 mmHg; mean RA pressure 8–22 mmHg

### Tricuspid regurgitation

Blood leaks back into the RA in systole; chronic course dilates the RA and RV.

- **Where** Tricuspid valve — leaks back into the RA. The tricuspid valve doesn't seal when the RV contracts, so blood leaks back into the RA and the body's veins.
- **Affects** (default settings) Right atrium, Right ventricle, Venae cavae, Blood volume and content
- **Id** `tricuspid-regurgitation` · **fidelity** full · **source** simulated
- **Controls** — Severity: Mild / Moderate / **Severe** · Regurgitant orifice 0.05–1.5 cm² (follows severity: mild 0.2, moderate 0.45, severe 0.8) · Course: **Chronic (remodelled)** / Acute
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *mild · chronic*: tricuspid regurgitant volume 5–30 mL
  - *moderate · chronic*: tricuspid regurgitant volume 30–45 mL
  - *severe · chronic*: tricuspid regurgitant volume 45–120 mL; mean RA pressure 7–20 mmHg

### Pulmonary stenosis

Narrowed RV outflow (usually a congenital domed valve): a high-velocity jet and high RV pressure; chronic course thickens the RV.

- **Where** Pulmonary valve — won't open fully. The pulmonary valve, the RV's exit to the lungs, is narrowed, usually a domed valve present from birth.
- **Affects** (default settings) Right ventricle, Pulmonary artery
- **Id** `pulmonary-stenosis` · **fidelity** full · **source** simulated
- **Controls** — Severity: Mild / Moderate / **Severe** · Valve area 0.05–5.5 cm² (follows severity: mild 1.1, moderate 0.75, severe 0.5) · Course: **Chronic (remodelled)** / Acute
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *mild · chronic*: pulmonary peak velocity 2–3 m/s
  - *moderate · chronic*: pulmonary peak velocity 3–4 m/s
  - *severe · chronic*: pulmonary peak velocity 4–6 m/s; RV systolic pressure 60–130 mmHg

### Pulmonary regurgitation

Blood leaks back into the RV in diastole; chronic course dilates the RV.

- **Where** Pulmonary valve — leaks back in diastole. The pulmonary valve doesn't close fully, so in diastole blood leaks from the pulmonary artery back into the RV (common after childhood repair of tetralogy of Fallot).
- **Affects** (default settings) Right ventricle, Pulmonary artery
- **Id** `pulmonary-regurgitation` · **fidelity** full · **source** simulated
- **Controls** — Severity: Mild / Moderate / **Severe** · Regurgitant orifice 0.05–2 cm² (follows severity: mild 0.15, moderate 0.4, severe 1) · Course: **Chronic (remodelled)** / Acute
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *mild · chronic*: pulmonary regurgitant fraction 0.05–0.2
  - *moderate · chronic*: pulmonary regurgitant fraction 0.2–0.4
  - *severe · chronic*: pulmonary regurgitant fraction 0.4–0.75

## Rhythm & conduction

| Variability | Fidelity | What it does |
|---|---|---|
| Heart rate variability | full | Healthy beat-to-beat variation of the sinus rate: random variability plus respiratory sinus arrhythmia (faster on inspiration). |
| Sinus node dysfunction | full | The sinus node pauses (sinus arrest) or alternates runs of atrial tachycardia with pauses and bradycardia (tachy-brady syndrome). |
| Premature atrial contractions | full | Early atrial beats that conduct normally but fill the ventricle less; the sinus node resets, so there is no compensatory pause. |
| Premature ventricular contractions | full | Early beats from a ventricular focus: wide, dyssynchronous and underfilled, so they eject little; a compensatory pause and a stronger next beat follow. |
| Atrial fibrillation | full | The atria quiver instead of contracting: no atrial kick (no A wave) and an irregularly irregular ventricular response, so every beat fills — and ejects — differently. |
| Atrial flutter | full | A re-entrant circuit drives the atria at ~300/min with weak contractions; the AV node passes every 2nd, 3rd or 4th wave, or a varying number. |
| Supraventricular tachycardia | full | AV-nodal re-entry: a fast, regular, narrow-complex rhythm with atria and ventricles firing together, so the atria contract against closed valves (cannon waves). |
| Junctional rhythm | full | The AV junction paces the heart; the atria are activated backwards, during ventricular systole, so the atrial kick is lost. |
| Ventricular tachycardia | full | A fast ventricular focus: wide, dyssynchronous beats with little filling time; the atria beat on independently (AV dissociation). Output falls sharply. |
| Ventricular fibrillation | ◐ approximate | Chaotic ventricular activity with no organised contraction: no output, and arterial pressure falls toward the mean filling pressure. Cardiac arrest. |
| AV block | full | Delay or failure of AV-node conduction: a long PR (first degree), progressive PR lengthening then a dropped beat (Mobitz I), sudden dropped beats (Mobitz II), or complete dissociation with a slow escape rhythm. |
| Bundle branch block | full | A blocked bundle branch or fascicle: its territory is activated late and slowly, muscle to muscle. LBBB makes the LV dyssynchronous (early septum, late lateral wall) and costs ejection fraction. |
| Pre-excitation (WPW) | ◐ approximate | An accessory pathway bypasses the AV node: a short PR, and the pathway's region of ventricle activates early (the delta wave) before normal conduction catches up. |
| Pacing | full | A pacemaker drives the ventricles. RV apical pacing activates the LV late and dyssynchronously (like LBBB); biventricular pacing (CRT) adds an LV lateral lead to resynchronise. |
| Long QT | ◐ approximate | Prolonged ventricular repolarisation: the contraction lasts longer and relaxation is delayed, eating into diastole. |
| Conduction slowing | ◐ approximate | Slower myocardial conduction (fibrosis, drugs, hyperkalaemia): every activation wave takes longer to cross the ventricles, widening the QRS. |
| Electromechanical delay | ◐ approximate | A longer lag between ventricular activation and contraction (impaired excitation–contraction coupling): contraction starts later after the QRS, and later relative to the atrial kick. |

### Heart rate variability

Healthy beat-to-beat variation of the sinus rate: random variability plus respiratory sinus arrhythmia (faster on inspiration).

- **Where** Sinus node — healthy beat-to-beat variation. A healthy heart does not tick like a metronome. The sinus node, the natural pacemaker in the RA, speeds up and slows down a little from beat to beat, and in step with breathing (respiratory sinus arrhythmia).
- **Affects** (default settings) Sinus node, Nervous system, Lungs and chest, Left ventricle
- **Id** `heart-rate-variability` · **fidelity** full · **source** simulated
- **Controls** — Beat-to-beat SD 5–150 ms · Respiratory arrhythmia 0–25 % of RR · Breathing rate 6–30 /min
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *defaults*: heart rate 66–74 bpm; RR variability (CV) 0.04–0.12; LV ejection fraction 0.52–0.63

### Sinus node dysfunction

The sinus node pauses (sinus arrest) or alternates runs of atrial tachycardia with pauses and bradycardia (tachy-brady syndrome).

- **Where** Sinus node — the natural pacemaker falters. The sinus node, the heart's natural pacemaker in the RA, is worn or scarred (usually with age), so it sometimes stops firing for seconds at a time, or swings between too fast and too slow (sick sinus syndrome).
- **Affects** (default settings) Sinus node, Left ventricle, Aorta
- **Id** `sinus-node-dysfunction` · **fidelity** full · **source** simulated
- **Controls** — Type: **Sinus pauses** / Tachy-brady · Pauses per 100 beats 1–30  · Pause length 1.5–5 s
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *pauses*: RR variability (CV) 0.2–1.2; heart rate 55–70 bpm
  - *tachy-brady*: RR variability (CV) 0.3–1.5

### Premature atrial contractions

Early atrial beats that conduct normally but fill the ventricle less; the sinus node resets, so there is no compensatory pause.

- **Where** Left atrium, Right atrium — early beats from the atria. An irritable spot in one of the atria fires before the sinus node is due, giving an early beat (a premature atrial contraction, or ectopic beat). It is very common and usually harmless.
- **Affects** (default settings) Left atrium, Sinus node, AV node, Left ventricle
- **Id** `premature-atrial-contractions` · **fidelity** full · **source** simulated
- **Controls** — Burden 1–50 % of beats · Coupling 50–90 % of RR
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *defaults*: heart rate 72–86 bpm; RR variability (CV) 0.08–0.35; stroke-volume variability (CV) 0.04–0.5

### Premature ventricular contractions

Early beats from a ventricular focus: wide, dyssynchronous and underfilled, so they eject little; a compensatory pause and a stronger next beat follow.

- **Where** Start: RV outflow tract — early beats from a ventricle. An irritable spot in a ventricle fires on its own before the next normal beat is due (a premature ventricular contraction, or ectopic beat). It is common, and usually harmless in a healthy heart.
- **Affects** (default settings) Left ventricle, Right ventricle, Sinus node, Aorta
- **Id** `premature-ventricular-contractions` · **fidelity** full · **source** simulated
- **Controls** — Pattern: **Bigeminy (every other beat)** / Trigeminy (every third) / Isolated, random / Couplets · Burden (random, couplets) 1–40 % of beats · Origin: **RV outflow tract** / LV outflow tract / RV apex / LV lateral wall / LV apex · Coupling 40–80 % of RR
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *bigeminy*: QRS duration 115–160 ms; stroke-volume variability (CV) 0.12–1.5; RR variability (CV) 0.2–0.4
  - *isolated*: RR variability (CV) 0.08–0.5; stroke-volume variability (CV) 0.1–1.5

### Atrial fibrillation

The atria quiver instead of contracting: no atrial kick (no A wave) and an irregularly irregular ventricular response, so every beat fills — and ejects — differently.

- **Where** Left atrium, Right atrium — the atria quiver; beats irregular. Instead of one orderly wave from the sinus node, chaotic electrical activity races around the atria, so they quiver rather than contract (atrial fibrillation, AF). It is the commonest lasting arrhythmia (abnormal rhythm).
- **Affects** (default settings) Left atrium, Right atrium, LA appendage, AV node, Left ventricle
- **Id** `atrial-fibrillation` · **fidelity** full · **source** simulated
- **Controls** — Ventricular rate 50–180 bpm · RR irregularity (CV) 8–35 %
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *defaults*: heart rate 90–112 bpm; RR variability (CV) 0.15–0.35; stroke-volume variability (CV) 0.08–0.6; mitral A velocity 0–0.01 m/s

### Atrial flutter

A re-entrant circuit drives the atria at ~300/min with weak contractions; the AV node passes every 2nd, 3rd or 4th wave, or a varying number.

- **Where** Right atrium — atria race at 300 a minute. A single electrical wave circles a loop in the RA (a re-entrant circuit, usually around the tricuspid valve ring), driving the atria at about 300 beats a minute (atrial flutter).
- **Affects** (default settings) Right atrium, Left atrium, AV node, Left ventricle
- **Id** `atrial-flutter` · **fidelity** full · **source** simulated
- **Controls** — Atrial rate 240–350 bpm · Conduction: **2:1** / 3:1 / 4:1 / Variable
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *2:1*: heart rate 145–155 bpm
  - *4:1*: heart rate 72–78 bpm

### Supraventricular tachycardia

AV-nodal re-entry: a fast, regular, narrow-complex rhythm with atria and ventricles firing together, so the atria contract against closed valves (cannon waves).

- **Where** AV node — fast, regular loop in the AV node. An electrical loop forms in the AV node, the relay between atria and ventricles, using two pathways of different speed (AV-nodal re-entry). Each lap fires atria and ventricles together, at 140–250 a minute. It starts and stops suddenly.
- **Affects** (default settings) AV node, Right atrium, Left atrium, Venae cavae, Left ventricle
- **Id** `supraventricular-tachycardia` · **fidelity** full · **source** simulated
- **Controls** — Rate 140–250 bpm
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *180 bpm*: heart rate 175–185 bpm; QRS duration 70–100 ms; peak RA pressure 6–40 mmHg

### Junctional rhythm

The AV junction paces the heart; the atria are activated backwards, during ventricular systole, so the atrial kick is lost.

- **Where** AV node — the AV junction takes over. The AV junction, the area around the AV node (the relay between atria and ventricles), takes over as the heart's pacemaker because the sinus node is slow or silent. It is a slow backup rhythm, usually 40–60 beats a minute.
- **Affects** (default settings) AV node, Sinus node, Left atrium, Right atrium, Left ventricle
- **Id** `junctional-rhythm` · **fidelity** full · **source** simulated
- **Controls** — Rate 35–70 bpm
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *50 bpm*: heart rate 48–52 bpm; QRS duration 70–100 ms; mitral A velocity 0–0.2 m/s

### Ventricular tachycardia

A fast ventricular focus: wide, dyssynchronous beats with little filling time; the atria beat on independently (AV dissociation). Output falls sharply.

- **Where** Start: LV lateral wall — fast, wide beats from a ventricle. A spot in a ventricle fires rapidly on its own, often around scar from an old heart attack, taking over the heart at 120–250 beats a minute (ventricular tachycardia, VT). It is an emergency: output can collapse.
- **Affects** (default settings) Left ventricle, Right ventricle, Right atrium, Left atrium, Aorta
- **Id** `ventricular-tachycardia` · **fidelity** full · **source** simulated
- **Controls** — Rate 120–250 bpm · Origin: **LV lateral wall** / RV outflow tract / LV apex / LV outflow tract / RV apex
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *170 bpm*: heart rate 165–175 bpm; QRS duration 140–220 ms; effective (forward) output 1–4.8 L/min; aortic systolic pressure 50–110 mmHg

### Ventricular fibrillation

Chaotic ventricular activity with no organised contraction: no output, and arterial pressure falls toward the mean filling pressure. Cardiac arrest.

- **Where** Left ventricle, Right ventricle — chaos: no pumping at all. The ventricles' electrical activity breaks into chaos, so the muscle only quivers and nothing is pumped (ventricular fibrillation, VF). This is cardiac arrest: without a shock from a defibrillator within minutes, it is fatal.
- **Affects** (default settings) Left ventricle, Right ventricle, Aorta, The body's tissues
- **Id** `ventricular-fibrillation` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — 
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *after 30 s*: effective (forward) output 0–0.5 L/min; mean aortic pressure 0–20 mmHg

### AV block

Delay or failure of AV-node conduction: a long PR (first degree), progressive PR lengthening then a dropped beat (Mobitz I), sudden dropped beats (Mobitz II), or complete dissociation with a slow escape rhythm.

- **Where** AV node — signals stall at the AV node. The AV node, with the His bundle just below it, is the only electrical bridge from the atria to the ventricles. In AV block that bridge is slow or fails, from a mere delay to complete separation of atria and ventricles.
- **Affects** (default settings) AV node
- **Id** `av-block` · **fidelity** full · **source** simulated
- **Controls** — Degree: **First degree** / Second degree · Mobitz I (Wenckebach) / Second degree · Mobitz II / Third degree (complete) · PR (first degree) 200–450 ms · Conduction ratio N (N:N−1) 2–6  · Escape (complete): **Junctional (narrow)** / Ventricular (wide) · Escape rate 25–60 bpm
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *first degree*: PR interval 290–310 ms; heart rate 69–71 bpm
  - *Mobitz I 4:3*: heart rate 49–56 bpm
  - *Mobitz II 2:1*: heart rate 33–37 bpm
  - *complete · junctional escape*: heart rate 38–42 bpm; QRS duration 70–100 ms; LV stroke volume 85–140 mL

### Bundle branch block

A blocked bundle branch or fascicle: its territory is activated late and slowly, muscle to muscle. LBBB makes the LV dyssynchronous (early septum, late lateral wall) and costs ejection fraction.

- **Where** Left bundle branch — one branch of the wiring is cut. Below the His bundle the heart's fast wiring splits into a right and a left bundle branch, and the left splits again into an anterior and a posterior fascicle. In a block, one of these is cut, so its territory is activated late, the slow way.
- **Affects** (default settings) Left ventricle, Ventricular septum
- **Id** `bundle-branch-block` · **fidelity** full · **source** simulated
- **Controls** — Block: **Left bundle (LBBB)** / Right bundle (RBBB) / Left anterior fascicle / Left posterior fascicle
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *LBBB*: QRS duration 140–180 ms; LV ejection fraction 0.4–0.555; pre-ejection period 120–200 ms
  - *RBBB*: QRS duration 120–140 ms

### Pre-excitation (WPW)

An accessory pathway bypasses the AV node: a short PR, and the pathway's region of ventricle activates early (the delta wave) before normal conduction catches up.

- **Where** Accessory pathway, Left lateral pathway — an extra wire bypasses the AV node. An extra strand of muscle (an accessory pathway), present from birth, bridges the atria and ventricles and bypasses the AV node, the relay that normally delays each beat (Wolff–Parkinson–White, WPW).
- **Affects** (default settings) AV node, Left ventricle
- **Id** `pre-excitation` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Pathway: **Left lateral pathway** / Posteroseptal pathway / Right free-wall pathway
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *left lateral*: PR interval 95–105 ms; QRS duration 100–150 ms

### Pacing

A pacemaker drives the ventricles. RV apical pacing activates the LV late and dyssynchronously (like LBBB); biventricular pacing (CRT) adds an LV lateral lead to resynchronise.

- **Where** Pacing lead, Start: RV apex — a pacemaker drives the ventricles. A pacemaker, a small battery box under the skin, sends electrical pulses down a wire (lead) to make the ventricles beat. A standard lead sits at the RV apex; biventricular pacing (cardiac resynchronisation therapy, CRT) adds a second lead on the LV's lateral wall.
- **Affects** (default settings) Right ventricle, Left ventricle, Sinus node
- **Id** `pacing` · **fidelity** full · **source** simulated
- **Controls** — Mode: **RV apical pacing** / Biventricular (CRT) · Timing: **Tracks the sinus rate (DDD)** / Fixed rate (VVI) · Rate (fixed) 40–130 bpm · AV delay 60–300 ms · VV delay (+ LV first) -60–60 ms
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *RV pacing*: QRS duration 150–200 ms; LV ejection fraction 0.38–0.55
  - *CRT*: QRS duration 110–160 ms

### Long QT

Prolonged ventricular repolarisation: the contraction lasts longer and relaxation is delayed, eating into diastole.

- **Where** Left ventricle, Right ventricle — slow electrical recovery. After each beat the ventricles' cells take longer than normal to recharge electrically (repolarise), so the QT interval on the ECG is long (normal QTc is about 400 ms). Causes include inherited faults in the cells' ion channels, some drugs and low potassium.
- **Affects** (default settings) Left ventricle, Right ventricle
- **Id** `long-qt` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — QTc 440–650 ms
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *QTc 540 ms*: LV ejection time 0.305–0.4 s

### Conduction slowing

Slower myocardial conduction (fibrosis, drugs, hyperkalaemia): every activation wave takes longer to cross the ventricles, widening the QRS.

- **Where** Left ventricle, Right ventricle — the electrical wave spreads slowly. The electrical wave travels through the ventricular muscle more slowly than normal, because of scarring (fibrosis), some drugs, or a high blood potassium (hyperkalaemia).
- **Affects** (default settings) Left ventricle, Right ventricle
- **Id** `conduction-slowing` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Conduction velocity 30–100 % of normal
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *60 %*: QRS duration 120–160 ms

### Electromechanical delay

A longer lag between ventricular activation and contraction (impaired excitation–contraction coupling): contraction starts later after the QRS, and later relative to the atrial kick.

- **Where** Left ventricle, Right ventricle — contraction lags the electrical signal. Normally the muscle starts contracting about 40 ms after the electrical wave reaches it. Here that lag is longer, because the link from electrical signal to muscle squeeze (excitation–contraction coupling) is impaired, as in diseased or failing muscle.
- **Affects** (default settings) Left ventricle, Right ventricle
- **Id** `electromechanical-delay` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Ventricular delay 20–160 ms
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *100 ms*: pre-ejection period 145–190 ms

## Left ventricle

| Variability | Fidelity | What it does |
|---|---|---|
| LV systolic function | full | LV contractility (end-systolic elastance) from hyperdynamic to severely reduced. The chronic course of a weak LV dilates it and retains fluid to hold output up (HFrEF), with a blunted force–frequency response. |
| Diastolic dysfunction | full | Slow active relaxation (longer τ and IVRT) and a stiffer chamber. Grade I: relaxation alone, filled late by a harder-working atrium; II: raised filling pressure masks the pattern (pseudonormal); III: a stiff, overfilled LV fills early and abruptly (restrictive). |
| Myocardial mechanics | ◐ approximate | How contractility responds beat to beat: to filling (Frank–Starling gain), to rate (Bowditch force–frequency staircase), after a pause (post-extrasystolic potentiation), and slowly to afterload (Anrep effect). |
| Wall mechanics | ○ visual | How the walls move to eject the same volume: more long-axis shortening (base descent) or more wall thickening, and how much the apex wrings against the base (twist). |
| Regional wall motion | full | Motion of each of the 17 LV and 4 RV free-wall segments, set one by one: the segment's share of contraction in the physiology and its movement on the heart. |
| Myocardial ischaemia | ◐ approximate | Reversible loss of function in one coronary territory (supply by artery, site and dominance): the territory becomes hypokinetic or akinetic and relaxes slowly; the rest of the wall moves more to compensate. |
| Myocardial infarction | full | Dead myocardium in one coronary territory. Acute: the territory stops contracting. Healed: a thin scar that may move paradoxically, with the LV dilated and fluid retained (post-infarct remodelling). Subendocardial infarcts leave the outer wall working. |
| LV aneurysm | full | A thin, scarred segment of wall that bulges outward and moves paradoxically in systole, stealing stroke volume; the rest of the LV dilates. |
| LV thrombus | ○ visual | A laminated clot in the LV apex, drawn only — pair it with an akinetic apex (infarct, aneurysm, Takotsubo) where it forms. |
| Takotsubo syndrome | full | Stress cardiomyopathy: a band of the LV stops contracting outside any single coronary territory — typically the apex balloons while the base contracts hard, sometimes enough to obstruct the outflow tract. |
| Papillary muscle dysfunction / rupture | full | An ischaemic papillary muscle lets its leaflet scallops sag (dysfunction) or tears loose so they flail (rupture): acute mitral regurgitation into an unprepared, small LA, with the base of the wall it arises from hypokinetic. |
| Post-infarct septal rupture | full | A hole torn through infarcted septum a few days after an MI: blood shunts left to right, flooding the lungs (Qp:Qs > 1) while forward output falls. |

### LV systolic function

LV contractility (end-systolic elastance) from hyperdynamic to severely reduced. The chronic course of a weak LV dilates it and retains fluid to hold output up (HFrEF), with a blunted force–frequency response.

- **Where** Left ventricle — how hard the LV squeezes. How strongly the LV muscle squeezes (its contractility), from stronger than normal (hyperdynamic) to severely weakened, as after large infarcts or in a dilated cardiomyopathy (a disease of the heart muscle).
- **Affects** (default settings) Left ventricle, Left atrium, Right ventricle, The body's arteries, Blood volume and content
- **Id** `lv-systolic-function` · **fidelity** full · **source** simulated
- **Controls** — Function: Hyperdynamic / Mildly reduced / **Moderately reduced** / Severely reduced · Contractility 10–200 % of normal (follows severity: hyperdynamic 150, mild 70, moderate 50, severe 30) · Course: **Chronic (remodelled)** / Acute
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *hyperdynamic*: LV ejection fraction 0.66–0.8; aortic systolic pressure 112–135 mmHg
  - *mildly reduced · chronic*: LV ejection fraction 0.41–0.5; LV end-diastolic volume 160–215 mL; cardiac output 4.6–6.2 L/min
  - *moderately reduced · chronic*: LV ejection fraction 0.3–0.4; LV end-diastolic volume 190–260 mL; mean LA pressure 10–20 mmHg; cardiac output 4.3–6 L/min
  - *severely reduced · chronic*: LV ejection fraction 0.12–0.3; LV end-diastolic volume 250–360 mL; mean LA pressure 16–32 mmHg; LV end-diastolic pressure 18–40 mmHg
  - *moderately reduced · acute*: LV ejection fraction 0.36–0.46; LV end-diastolic volume 150–175 mL; cardiac output 4–5.2 L/min; aortic systolic pressure 85–105 mmHg

### Diastolic dysfunction

Slow active relaxation (longer τ and IVRT) and a stiffer chamber. Grade I: relaxation alone, filled late by a harder-working atrium; II: raised filling pressure masks the pattern (pseudonormal); III: a stiff, overfilled LV fills early and abruptly (restrictive).

- **Where** Left ventricle — relaxes slowly, fills stiffly. The LV still squeezes normally, but it relaxes slowly and grows stiff, so it fills poorly in diastole (when the heart relaxes and fills). It is common with age, high blood pressure and a thickened LV.
- **Affects** (default settings) Left ventricle, Left atrium
- **Id** `diastolic-dysfunction` · **fidelity** full · **source** simulated
- **Controls** — Grade: **I · impaired relaxation** / II · pseudonormal / III · restrictive · Relaxation slowing 1–4 × (follows grade: i 2.5, ii 2.5, iii 2) · Chamber stiffness 1–2.5 × (follows grade: i 1, ii 1.35, iii 1.7)
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *grade I*: LV relaxation τ 46–65 ms; isovolumic relaxation time 110–170 ms; E-wave deceleration time 200–300 ms; mitral E/A 0.7–1.2; mean LA pressure 4–12 mmHg; LV ejection fraction 0.52–0.63
  - *grade II*: mitral E/A 0.8–2; E-wave deceleration time 140–200 ms; E/e′ (e′ estimated from τ) 14–26; mean LA pressure 13–22 mmHg; LV end-diastolic pressure 15–30 mmHg
  - *grade III*: mitral E/A 2–6; E-wave deceleration time 70–160 ms; isovolumic relaxation time 50–100 ms; mean LA pressure 20–35 mmHg; LV end-diastolic pressure 22–45 mmHg

### Myocardial mechanics

How contractility responds beat to beat: to filling (Frank–Starling gain), to rate (Bowditch force–frequency staircase), after a pause (post-extrasystolic potentiation), and slowly to afterload (Anrep effect).

- **Where** Left ventricle, Right ventricle — strength adjusts beat by beat. Heart muscle tunes its own strength from beat to beat, without any nerve signal. Four built-in rules set how much: to its filling, to the heart rate, to pauses and to the pressure it pumps against.
- **Affects** (default settings) Left ventricle, Right ventricle
- **Id** `myocardial-mechanics` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Frank–Starling gain -1–2  · Force–frequency -0.5–1 per 70 bpm · Post-pause potentiation 0–1  · Anrep gain 0–1 
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *defaults at rest*: LV ejection fraction 0.52–0.64; cardiac output 4.8–6.4 L/min; aortic systolic pressure 108–132 mmHg

### Wall mechanics

How the walls move to eject the same volume: more long-axis shortening (base descent) or more wall thickening, and how much the apex wrings against the base (twist).

- **Where** Left ventricle — how the walls move to eject. The LV can eject the same volume by moving its walls in different ways: shortening from base to apex, thickening inwards, and wringing like a towel (twist). This setting changes that mix on the drawn heart only.
- **Affects** (default settings) Left ventricle
- **Id** `wall-mechanics` · **fidelity** ○ visual · **source** simulated
- **Controls** — Long-axis share -1–1  · Extra twist -20–30 °
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *defaults*: LV ejection fraction 0.52–0.63

### Regional wall motion

Motion of each of the 17 LV and 4 RV free-wall segments, set one by one: the segment's share of contraction in the physiology and its movement on the heart.

- **Where** Left ventricle, Right ventricle — each wall segment's motion. Sets how each wall segment moves, one by one: the 17 standard LV segments that echo reports use, and 4 segments of the RV free wall. Doctors describe a weak region of wall this way.
- **Affects** (default settings) Left ventricle, Right ventricle
- **Id** `regional-wall-motion` · **fidelity** full · **source** simulated
- **Controls** — 21 controls, 1 · basal anterior … 21 · RV outflow tract, each: **Normal** / Hyperkinetic / Hypokinetic / Akinetic / Dyskinetic
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *apical segments akinetic*: LV ejection fraction 0.4–0.53; LV end-diastolic pressure 8–16 mmHg
  - *defaults (all normal)*: LV ejection fraction 0.52–0.63

### Myocardial ischaemia

Reversible loss of function in one coronary territory (supply by artery, site and dominance): the territory becomes hypokinetic or akinetic and relaxes slowly; the rest of the wall moves more to compensate.

- **Where** LAD territory, Segment 1: basal anterior, Segment 2: basal anteroseptal, Segment 7: mid anterior, Segment 8: mid anteroseptal, Segment 13: apical anterior, Segment 14: apical septal, Segment 17: apex, Segment 12: mid anterolateral, Segment 16: apical lateral — short of blood, weak for now. Part of the heart muscle gets less blood than it needs, because its coronary artery (one of the arteries on the heart's surface that feed the muscle) is narrowed or in spasm. The muscle is weakened but alive, and recovers when the flow returns.
- **Affects** (default settings) Left ventricle
- **Id** `ischaemia` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Artery: **Left anterior descending** / Circumflex / Right coronary · Occlusion site: **Proximal** / Mid / Distal · Dominance: **Right (85 %)** / Left / Co-dominant · Severity: Mild (hypokinetic) / **Moderate** / Severe (akinetic)
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *proximal LAD · severe*: LV ejection fraction 0.3–0.46; LV end-diastolic pressure 12–25 mmHg; LV relaxation τ 38–75 ms
  - *RCA · moderate*: LV ejection fraction 0.44–0.56; RV ejection fraction 0.35–0.55
  - *distal circumflex · mild*: LV ejection fraction 0.5–0.6

### Myocardial infarction

Dead myocardium in one coronary territory. Acute: the territory stops contracting. Healed: a thin scar that may move paradoxically, with the LV dilated and fluid retained (post-infarct remodelling). Subendocardial infarcts leave the outer wall working.

- **Where** LAD territory, Segment 1: basal anterior, Segment 2: basal anteroseptal, Segment 7: mid anterior, Segment 8: mid anteroseptal, Segment 13: apical anterior, Segment 14: apical septal, Segment 17: apex, Segment 12: mid anterolateral, Segment 16: apical lateral — muscle dead in one territory. A heart attack (myocardial infarction, MI): a coronary artery is blocked, usually by a clot on a cracked fatty plaque, for long enough that the muscle it feeds dies. Dead muscle never contracts again.
- **Affects** (default settings) Left ventricle
- **Id** `myocardial-infarction` · **fidelity** full · **source** simulated
- **Controls** — Artery: **Left anterior descending** / Circumflex / Right coronary · Occlusion site: **Proximal** / Mid / Distal · Dominance: **Right (85 %)** / Left / Co-dominant · Transmurality: **Transmural** / Subendocardial · Age: **Acute** / Healed (scar)
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *acute anterior (proximal LAD)*: LV ejection fraction 0.28–0.44; LV end-diastolic pressure 12–28 mmHg; aortic systolic pressure 80–112 mmHg
  - *healed anterior (proximal LAD)*: LV ejection fraction 0.25–0.4; LV end-diastolic volume 180–260 mL
  - *acute inferior (proximal RCA)*: LV ejection fraction 0.4–0.55; RV ejection fraction 0.28–0.5
  - *acute subendocardial circumflex*: LV ejection fraction 0.48–0.6

### LV aneurysm

A thin, scarred segment of wall that bulges outward and moves paradoxically in systole, stealing stroke volume; the rest of the LV dilates.

- **Where** Segment 13: apical anterior, Segment 14: apical septal, Segment 15: apical inferior, Segment 16: apical lateral, Segment 17: apex — thin scar bulges out in systole. A thin, scarred patch of LV wall, usually left by a large old infarct, that bulges outwards and moves the wrong way: out while the rest of the LV squeezes in.
- **Affects** (default settings) Left ventricle, Blood volume and content
- **Id** `lv-aneurysm` · **fidelity** full · **source** simulated
- **Controls** — Site: **Apical** / Anteroapical / Inferobasal · Size: Small / **Large**
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *large apical*: LV ejection fraction 0.22–0.4; LV end-diastolic volume 190–280 mL
  - *small inferobasal*: LV ejection fraction 0.4–0.55

### LV thrombus

A laminated clot in the LV apex, drawn only — pair it with an akinetic apex (infarct, aneurysm, Takotsubo) where it forms.

- **Where** LV thrombus — clot over a still apex. A blood clot stuck in layers to the inside of the LV apex. It forms where the wall has stopped moving (after an anterior infarct, in an aneurysm or in Takotsubo), so blood pools there.
- **Affects** (default settings) LV thrombus, Segment 17: apex, The body's arteries
- **Id** `lv-thrombus` · **fidelity** ○ visual · **source** simulated
- **Controls** — Size 5–40 mm
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *drawn only*: LV ejection fraction 0.52–0.63

### Takotsubo syndrome

Stress cardiomyopathy: a band of the LV stops contracting outside any single coronary territory — typically the apex balloons while the base contracts hard, sometimes enough to obstruct the outflow tract.

- **Where** Segment 13: apical anterior, Segment 14: apical septal, Segment 15: apical inferior, Segment 16: apical lateral, Segment 17: apex — stress stuns a band of the LV. Stress cardiomyopathy (a disease of the heart muscle): a sudden shock or illness stuns a band of the LV so it stops contracting, although the coronary arteries are open. It mostly affects older women and recovers over days to weeks.
- **Affects** (default settings) Left ventricle, Nervous system
- **Id** `takotsubo` · **fidelity** full · **source** simulated
- **Controls** — Pattern: **Apical ballooning (typical)** / Mid-ventricular / Basal (inverted) · LVOT obstruction: **No** / Yes
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *apical ballooning*: LV ejection fraction 0.25–0.45; LV end-diastolic pressure 10–28 mmHg
  - *mid-ventricular*: LV ejection fraction 0.35–0.52
  - *apical, with LVOT obstruction*: peak LV–aortic gradient (valve + outflow tract) 25–110 mmHg; LV ejection fraction 0.25–0.5

### Papillary muscle dysfunction / rupture

An ischaemic papillary muscle lets its leaflet scallops sag (dysfunction) or tears loose so they flail (rupture): acute mitral regurgitation into an unprepared, small LA, with the base of the wall it arises from hypokinetic.

- **Where** Mitral valve, Segment 4: basal inferior, Segment 10: mid inferior, Segment 5: basal inferolateral — torn mitral anchor, sudden leak. One of the two papillary muscles (finger-like muscles on the LV wall that hold the mitral leaflets shut through thin cords) is starved of blood in an infarct. It weakens (dysfunction) or tears (rupture), and the mitral valve suddenly leaks.
- **Affects** (default settings) Mitral valve, Left atrium, Lung blood vessels, Left ventricle
- **Id** `papillary-muscle` · **fidelity** full · **source** simulated
- **Controls** — Muscle: **Posteromedial (single supply, commoner)** / Anterolateral · Severity: Dysfunction / **Partial rupture** / Complete rupture
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *dysfunction*: mitral regurgitant fraction 0.15–0.4
  - *partial rupture*: mitral regurgitant fraction 0.45–0.72; peak LA pressure (v-wave) 16–60 mmHg; LV ejection fraction 0.65–0.9; effective (forward) output 2.6–4.6 L/min
  - *complete rupture*: mitral regurgitant fraction 0.55–0.85; effective (forward) output 1.8–4 L/min

### Post-infarct septal rupture

A hole torn through infarcted septum a few days after an MI: blood shunts left to right, flooding the lungs (Qp:Qs > 1) while forward output falls.

- **Where** Ventricular septum, Segment 7: mid anterior, Segment 8: mid anteroseptal, Segment 13: apical anterior, Segment 14: apical septal, Segment 17: apex — hole torn through dead septum. A few days after a large infarct, the dead septum (the wall between the ventricles) softens and tears, leaving a hole. Blood shunts from the high-pressure LV into the RV and floods the lungs.
- **Affects** (default settings) Ventricular septum, Right ventricle, Lung blood vessels, Left atrium, Left ventricle
- **Id** `post-mi-vsd` · **fidelity** full · **source** simulated
- **Controls** — Location: **Apical (anterior MI)** / Basal inferoseptal (inferior MI) · Severity: Small / **Moderate** / Large · Defect size 0.05–2 cm² (follows severity: small 0.15, moderate 0.5, large 1.2)
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *small*: Qp:Qs 1.2–1.9
  - *moderate*: Qp:Qs 1.8–3.2; PA systolic pressure 28–60 mmHg
  - *large*: Qp:Qs 2.5–5; effective (forward) output 1.8–3.8 L/min

## Structure & cardiomyopathy

| Variability | Fidelity | What it does |
|---|---|---|
| Population shape | full | Real variation of healthy hearts: the first ten UK Biobank atlas shape modes (size, sphericity, wall thickness, RV size…), in SD from the population mean. The physiology is sized to the drawn ventricles. |
| LV geometry | ◐ approximate | LV wall thickness (septum and free wall separately), cavity size and sphericity, set directly. Thicker walls are stiffer; the pattern (concentric vs eccentric, relative wall thickness) follows from the numbers. |
| Hypertensive heart disease | full | Long-standing high blood pressure (high, stiff arterial tree) and the heart it builds: concentric hypertrophy, a stiff, slowly relaxing LV and an enlarging atrium, with systolic function preserved. |
| Hypertrophic cardiomyopathy | full | Inherited hypertrophy of a stiff, hypercontractile LV. Septal HCM may obstruct the outflow: the emptying LV draws the mitral leaflet into the septum (SAM), a gradient that rises when the LV is smaller — on inotropes, low preload or standing. |
| Dilated cardiomyopathy | full | A large, spherical, thin-walled and weak LV (often the RV too), with functional mitral regurgitation from the stretched annulus and tethered leaflets; LBBB is common and worsens it. |
| Restrictive cardiomyopathy | full | A small, very stiff ventricle that fills fast and stops short: high filling pressures, a restrictive filling pattern and big atria. Amyloid also thickens every wall and spares the apex while the base stops moving. |
| Arrhythmogenic RV cardiomyopathy | ◐ approximate | Fibro-fatty replacement of RV muscle: a dilated, weak RV with thin, bulging, dyskinetic regions in the 'triangle of dysplasia' (inflow, apex, outflow), and tricuspid regurgitation. |
| Myocarditis | ◐ approximate | Inflamed, oedematous myocardium: thicker, stiffer walls that contract poorly — globally, or in patches (typically the inferolateral wall, from the outside in). |
| LV non-compaction | ○ visual | A deep, spongy, trabeculated inner layer over a thin compact wall, mostly apical and lateral; function may be normal or reduced. |
| Peripartum cardiomyopathy | ◐ approximate | LV systolic failure around delivery, on top of pregnancy's expanded blood volume and faster heart rate: a dilated, weak LV with high filling pressures. |
| Chagas cardiomyopathy | ◐ approximate | Chronic Trypanosoma cruzi myocarditis: a narrow-necked apical aneurysm, basal inferolateral hypokinesis, RBBB with left anterior fascicular block, and progressive global dysfunction. |
| Diffuse myocardial fibrosis | ◐ approximate | Interstitial collagen throughout the wall (ageing, hypertension, diabetes, storage disease): a stiffer, slower-relaxing and somewhat weaker LV. |

### Population shape

Real variation of healthy hearts: the first ten UK Biobank atlas shape modes (size, sphericity, wall thickness, RV size…), in SD from the population mean. The physiology is sized to the drawn ventricles.

- **Where** Left ventricle, Right ventricle — how healthy hearts differ. Healthy hearts differ in size and shape. These sliders move the ten main patterns of that variation (shape modes), measured from heart MRI scans of thousands of UK Biobank volunteers.
- **Affects** (default settings) Left ventricle, Right ventricle, Left atrium, Right atrium, Blood volume and content, Aorta, The body's arteries, The body's veins, Lung blood vessels
- **Id** `population-shape` · **fidelity** full · **source** simulated
- **Controls** — PC1 · size (+: smaller heart) -3–3 SD · PC2 · rounder, shorter LV -3–3 SD · PC3 · rounder, shorter LV, wider mitral annulus -3–3 SD · PC4 · longer LV, thinner septum -3–3 SD · PC5 · smaller RV, longer LV -3–3 SD · PC6 · larger RV -3–3 SD · PC7 · thicker septum and posterior wall -3–3 SD · PC8 · smaller LV and RV -3–3 SD · PC9 · larger RV, smaller LV -3–3 SD · PC10 · rounder, shorter LV, thinner septum -3–3 SD
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *PC1 −2 SD (large heart)*: LV end-diastolic volume 190–225 mL; RV end-diastolic volume 195–240 mL; LV ejection fraction 0.5–0.64; mean aortic pressure 85–102 mmHg; mean LA pressure 5–12 mmHg
  - *PC1 +2 SD (small heart)*: LV end-diastolic volume 82–100 mL; LV ejection fraction 0.52–0.64; mean aortic pressure 85–102 mmHg
  - *PC5 −2 SD (large RV)*: LV end-diastolic volume 134–150 mL; RV end-diastolic volume 142–165 mL

### LV geometry

LV wall thickness (septum and free wall separately), cavity size and sphericity, set directly. Thicker walls are stiffer; the pattern (concentric vs eccentric, relative wall thickness) follows from the numbers.

- **Where** Left ventricle — LV walls and cavity, set by hand. Sets the LV's build directly: how thick the septum and the outer (free) wall are, how large the cavity is, and how round. It shows what shape alone does to filling and pumping.
- **Affects** (default settings) Ventricular septum, Left ventricle, Blood volume and content
- **Id** `lv-geometry` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Septal thickness -3–25 mm extra · Free-wall thickness -3–20 mm extra · Cavity size -40–120 % of normal · Sphericity -20–50 %
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *concentric remodelling (defaults)*: LV ejection fraction 0.52–0.66; LV end-diastolic pressure 7–14 mmHg
  - *eccentric (+60 % size)*: LV end-diastolic volume 190–250 mL; LV ejection fraction 0.32–0.46; cardiac output 5–6.5 L/min; LV end-diastolic pressure 6–14 mmHg

### Hypertensive heart disease

Long-standing high blood pressure (high, stiff arterial tree) and the heart it builds: concentric hypertrophy, a stiff, slowly relaxing LV and an enlarging atrium, with systolic function preserved.

- **Where** Left ventricle — thick, stiff LV from high pressure. Years of high blood pressure make the LV pump against a heavy load. Its wall thickens and stiffens, while its squeeze stays normal.
- **Affects** (default settings) The body's arteries, Aorta, Left ventricle, Left atrium, Blood volume and content
- **Id** `hypertensive-heart` · **fidelity** full · **source** simulated
- **Controls** — Severity: Mild / **Moderate** / Severe
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *mild*: aortic systolic pressure 135–160 mmHg; LV ejection fraction 0.52–0.7; LV relaxation τ 38–60 ms
  - *moderate*: aortic systolic pressure 145–180 mmHg; aortic diastolic pressure 80–105 mmHg; LV ejection fraction 0.52–0.72; mitral E/A 0.6–1.3
  - *severe*: aortic systolic pressure 160–210 mmHg; LV end-diastolic pressure 12–26 mmHg; mean LA pressure 9–20 mmHg

### Hypertrophic cardiomyopathy

Inherited hypertrophy of a stiff, hypercontractile LV. Septal HCM may obstruct the outflow: the emptying LV draws the mitral leaflet into the septum (SAM), a gradient that rises when the LV is smaller — on inotropes, low preload or standing.

- **Where** Ventricular septum — thick, stiff, overactive muscle. An inherited disease of the heart muscle: the LV wall grows thick without an outside cause such as high blood pressure. The thick muscle is stiff, but it squeezes harder than normal.
- **Affects** (default settings) Left ventricle, Left atrium, LAD territory, Circumflex territory, RCA territory, LV outflow tract, Mitral valve
- **Id** `hcm` · **fidelity** full · **source** simulated
- **Controls** — Pattern: **Asymmetric septal** / Apical / Mid-ventricular · Maximal wall thickness 13–35 mm · Outflow obstruction: **Obstructive** / Non-obstructive
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *septal, obstructive*: peak LV–aortic gradient (valve + outflow tract) 30–110 mmHg; LV ejection fraction 0.62–0.85; mitral regurgitant fraction 0.05–0.4; mean LA pressure 7–22 mmHg
  - *septal, non-obstructive*: peak LV–aortic gradient (valve + outflow tract) 0–25 mmHg; LV ejection fraction 0.62–0.82
  - *apical*: peak LV–aortic gradient (valve + outflow tract) 0–25 mmHg; LV ejection fraction 0.62–0.82

### Dilated cardiomyopathy

A large, spherical, thin-walled and weak LV (often the RV too), with functional mitral regurgitation from the stretched annulus and tethered leaflets; LBBB is common and worsens it.

- **Where** Left ventricle — large, thin, weak LV. The LV muscle itself is weak, so the LV stretches into a large, round, thin-walled chamber that pumps poorly. Causes include inherited faults, viruses, alcohol and some cancer drugs; often none is found.
- **Affects** (default settings) Left ventricle, Right ventricle, Mitral valve, Blood volume and content, The body's arteries
- **Id** `dcm` · **fidelity** full · **source** simulated
- **Controls** — Severity: Mild / **Moderate** / Severe · Conduction: **Narrow QRS** / LBBB
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *mild*: LV ejection fraction 0.36–0.48; LV end-diastolic volume 170–240 mL
  - *moderate*: LV ejection fraction 0.24–0.36; LV end-diastolic volume 220–300 mL; mitral regurgitant fraction 0.15–0.45
  - *severe*: LV ejection fraction 0.1–0.25; LV end-diastolic volume 270–380 mL; mean LA pressure 18–35 mmHg; aortic systolic pressure 70–110 mmHg
  - *moderate with LBBB*: LV ejection fraction 0.16–0.32; QRS duration 130–190 ms

### Restrictive cardiomyopathy

A small, very stiff ventricle that fills fast and stops short: high filling pressures, a restrictive filling pattern and big atria. Amyloid also thickens every wall and spares the apex while the base stops moving.

- **Where** Left ventricle, Right ventricle — stiff walls that stop filling short. The ventricle walls become very stiff, so they fill fast, then stop short. In amyloidosis, misfolded protein (amyloid) builds up in the heart wall; idiopathic restrictive disease stiffens the muscle with no known cause.
- **Affects** (default settings) Left ventricle, Right ventricle, Left atrium, Right atrium, Blood volume and content
- **Id** `restrictive-cardiomyopathy` · **fidelity** full · **source** simulated
- **Controls** — Type: **Cardiac amyloidosis (infiltrative)** / Idiopathic restrictive · Severity: Mild / **Moderate** / Severe
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *amyloid · moderate*: mitral A velocity 0–0.3 m/s; E-wave deceleration time 60–165 ms; mean LA pressure 16–32 mmHg; LV end-diastolic volume 80–130 mL; LV ejection fraction 0.42–0.62
  - *idiopathic · severe*: LV end-diastolic pressure 22–45 mmHg; mean LA pressure 20–40 mmHg; mean RA pressure 8–22 mmHg

### Arrhythmogenic RV cardiomyopathy

Fibro-fatty replacement of RV muscle: a dilated, weak RV with thin, bulging, dyskinetic regions in the 'triangle of dysplasia' (inflow, apex, outflow), and tricuspid regurgitation.

- **Where** Segment 18: RV basal free wall, Segment 20: RV apical free wall, Segment 21: RV outflow tract — RV muscle replaced by fat and scar. An inherited disease in which RV muscle is gradually replaced by fat and scar (fibro-fatty tissue). The RV becomes large, weak and patchily thin, and the scar can set off dangerous rhythms (hence arrhythmogenic).
- **Affects** (default settings) Right ventricle, Tricuspid valve, Right atrium, Blood volume and content
- **Id** `arvc` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Severity: Mild / **Moderate** / Severe
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *moderate*: RV ejection fraction 0.25–0.42; RV end-diastolic volume 210–300 mL; LV ejection fraction 0.48–0.63
  - *severe*: RV ejection fraction 0.12–0.33; mean RA pressure 7–18 mmHg

### Myocarditis

Inflamed, oedematous myocardium: thicker, stiffer walls that contract poorly — globally, or in patches (typically the inferolateral wall, from the outside in).

- **Where** Left ventricle — inflamed, swollen heart muscle. Inflammation of the heart muscle, usually from a virus, sometimes from an immune reaction or a drug. The swollen muscle is stiffer and contracts poorly.
- **Affects** (default settings) Left ventricle, Right ventricle
- **Id** `myocarditis` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Extent: **Global** / Regional (inferolateral) · Severity: Mild / **Moderate** / Severe
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *global · moderate*: LV ejection fraction 0.35–0.5; LV end-diastolic pressure 10–22 mmHg
  - *regional · moderate*: LV ejection fraction 0.48–0.6

### LV non-compaction

A deep, spongy, trabeculated inner layer over a thin compact wall, mostly apical and lateral; function may be normal or reduced.

- **Where** Segment 13: apical anterior, Segment 14: apical septal, Segment 15: apical inferior, Segment 16: apical lateral, Segment 17: apex, Segment 11: mid inferolateral, Segment 12: mid anterolateral — spongy inner layer of the LV wall. The inner layer of the LV wall stays spongy, a mesh of deep muscle ridges (trabeculations) and gaps, over a thin solid outer layer. It sits mostly at the apex and the side wall.
- **Affects** (default settings) Left ventricle
- **Id** `lv-non-compaction` · **fidelity** ○ visual · **source** simulated
- **Controls** — Trabeculation 0.2–1  · Contractility 30–100 % of normal
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *normal function*: LV ejection fraction 0.52–0.63

### Peripartum cardiomyopathy

LV systolic failure around delivery, on top of pregnancy's expanded blood volume and faster heart rate: a dilated, weak LV with high filling pressures.

- **Where** Left ventricle — weak LV around childbirth. Heart failure that starts in the last month of pregnancy or the months after delivery: the LV weakens and enlarges in a woman with no heart disease before.
- **Affects** (default settings) Left ventricle, Mitral valve, Left atrium, Blood volume and content, The body's arteries
- **Id** `peripartum-cardiomyopathy` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Severity: Mild / **Moderate** / Severe
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *moderate*: LV ejection fraction 0.22–0.4; LV end-diastolic volume 180–270 mL; mean LA pressure 14–30 mmHg

### Chagas cardiomyopathy

Chronic Trypanosoma cruzi myocarditis: a narrow-necked apical aneurysm, basal inferolateral hypokinesis, RBBB with left anterior fascicular block, and progressive global dysfunction.

- **Where** Segment 17: apex, Segment 13: apical anterior, Segment 14: apical septal, Segment 15: apical inferior, Segment 16: apical lateral, Segment 4: basal inferior, Segment 5: basal inferolateral — parasite-scarred apex and wiring. Heart disease from Trypanosoma cruzi, a parasite spread by 'kissing bugs' in Latin America. Decades after infection, slow inflammation scars the heart muscle and its wiring.
- **Affects** (default settings) Segment 17: apex, Left ventricle, Right bundle branch
- **Id** `chagas-cardiomyopathy` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Stage: **Early (regional)** / Advanced (dilated)
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *early*: LV ejection fraction 0.4–0.56; QRS duration 115–160 ms
  - *advanced*: LV ejection fraction 0.15–0.35; LV end-diastolic volume 200–320 mL

### Diffuse myocardial fibrosis

Interstitial collagen throughout the wall (ageing, hypertension, diabetes, storage disease): a stiffer, slower-relaxing and somewhat weaker LV.

- **Where** Left ventricle — collagen stiffens the whole wall. Fine strands of collagen (scar-like fibre) build up between the muscle cells throughout the LV wall, from ageing, high blood pressure, diabetes or storage diseases.
- **Affects** (default settings) Left ventricle, Left atrium, Blood volume and content
- **Id** `diffuse-fibrosis` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Extent 0–1 
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *half*: LV ejection fraction 0.45–0.58; LV relaxation τ 36–60 ms; LV end-diastolic pressure 10–22 mmHg

## Right heart & pulmonary

| Variability | Fidelity | What it does |
|---|---|---|
| RV systolic function | full | RV contractility, from hyperdynamic to severely reduced; the chronic course dilates the RV and opens a functional tricuspid leak. |
| RV size & wall | ◐ approximate | RV free-wall thickness and cavity size, set directly (hypertrophy thickens and stiffens it; dilation enlarges it). |
| RV diastolic stiffness | full | A stiff RV fills at higher pressure: the RA and venous pressures rise (restrictive RV physiology). |
| Pulmonary vascular resistance | full | Resistance of the pulmonary vascular bed in Wood units (normal < 2, pulmonary hypertension > 3): RV afterload. |
| Pulmonary artery stiffness | full | A stiff pulmonary artery tree (early pulmonary vascular disease, age) widens the PA pulse pressure and adds pulsatile RV load. |
| Pulmonary arterial hypertension | full | Pre-capillary pulmonary hypertension: a narrowed, stiff pulmonary bed. The RV hypertrophies and then dilates, the septum flattens (D-shape), the tricuspid valve leaks, the RA enlarges, and the underfilled LV ejects less. |
| Acute pulmonary embolism | full | Clot suddenly blocks the pulmonary arteries: an unprepared RV dilates against the load (it cannot generate more than ~50 mmHg), its free wall stops moving while the apex keeps contracting (McConnell's sign), the septum shifts left, LV filling and output fall, and ventilation–perfusion mismatch lowers oxygen saturation. |
| Cor pulmonale | ◐ approximate | Chronic lung disease: hypoxic pulmonary vasoconstriction and lost lung vasculature raise PVR; the RV hypertrophies and dilates, salt and water are retained, and arterial blood is desaturated (with compensatory polycythaemia). |
| RV infarction | full | Proximal right coronary occlusion kills RV free wall: the RV cannot push blood through the lungs, the LV is underfilled, and pressure falls while the RA pressure rises — often with the inferior LV infarct that shares the artery. |

### RV systolic function

RV contractility, from hyperdynamic to severely reduced; the chronic course dilates the RV and opens a functional tricuspid leak.

- **Where** Right ventricle — how hard the RV squeezes. The RV, the thin-walled pump that sends blood through the lungs, squeezes more weakly than normal (after a heart attack, in a disease of the heart muscle, or worn out by high lung pressure), or, when hyperdynamic, more strongly.
- **Affects** (default settings) Right ventricle, Tricuspid valve, Left ventricle, The body's veins, Blood volume and content
- **Id** `rv-function` · **fidelity** full · **source** simulated
- **Controls** — Function: Hyperdynamic / Mildly reduced / **Moderately reduced** / Severely reduced · Contractility 10–200 % of normal (follows severity: hyperdynamic 140, mild 70, moderate 50, severe 30) · Course: **Chronic (remodelled)** / Acute
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *mildly reduced · chronic*: RV ejection fraction 0.36–0.5
  - *moderately reduced · chronic*: RV ejection fraction 0.26–0.4; RV end-diastolic volume 170–240 mL
  - *severely reduced · chronic*: RV ejection fraction 0.14–0.32; mean RA pressure 4–14 mmHg

### RV size & wall

RV free-wall thickness and cavity size, set directly (hypertrophy thickens and stiffens it; dilation enlarges it).

- **Where** Right ventricle — RV wall thickness and size. Sets the RV's wall thickness and cavity size directly: a thicker wall (hypertrophy), as after years of pumping against high lung pressure, or a bigger cavity (dilation), as from a long-standing volume load or a failing RV.
- **Affects** (default settings) Right ventricle
- **Id** `rv-geometry` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Wall thickness -1–10 mm extra · Cavity size -30–120 % of normal
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *hypertrophied (defaults)*: RV ejection fraction 0.48–0.66; mean RA pressure 1.5–6 mmHg

### RV diastolic stiffness

A stiff RV fills at higher pressure: the RA and venous pressures rise (restrictive RV physiology).

- **Where** Right ventricle — stiff RV fills at high pressure. The RV's wall is stiff, so it resists filling in diastole (when the heart relaxes and fills). Thickened muscle, scarring and infiltrating diseases such as amyloidosis cause it: restrictive RV physiology.
- **Affects** (default settings) Right ventricle, Right atrium, The body's veins, Blood volume and content
- **Id** `rv-stiffness` · **fidelity** full · **source** simulated
- **Controls** — Stiffness 1–4 ×
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *×2*: mean RA pressure 3.5–12 mmHg; rvedp 8–22

### Pulmonary vascular resistance

Resistance of the pulmonary vascular bed in Wood units (normal < 2, pulmonary hypertension > 3): RV afterload.

- **Where** Lung blood vessels — resistance of the lung vessels. How hard it is to push blood through the small lung arteries, measured in Wood units (normal is under 2; over 3 is pulmonary hypertension). It is the load the RV pumps against, its afterload.
- **Affects** (default settings) Pulmonary artery, Right ventricle, Ventricular septum, Left ventricle
- **Id** `pulmonary-vascular-resistance` · **fidelity** full · **source** simulated
- **Controls** — PVR 0.5–20 WU
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *5 WU*: pvr 4–6.2; mean PA pressure 22–38 mmHg

### Pulmonary artery stiffness

A stiff pulmonary artery tree (early pulmonary vascular disease, age) widens the PA pulse pressure and adds pulsatile RV load.

- **Where** Pulmonary artery — stiff pulmonary artery. The pulmonary artery and its large branches are stiffer than normal, so they stretch less with each beat. It comes with age and is an early sign of disease of the lung vessels.
- **Affects** (default settings) Pulmonary artery, Right ventricle
- **Id** `pa-compliance` · **fidelity** full · **source** simulated
- **Controls** — Compliance 20–150 % of normal
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *40 %*: PA systolic pressure 24–38 mmHg; PA diastolic pressure 4–12 mmHg

### Pulmonary arterial hypertension

Pre-capillary pulmonary hypertension: a narrowed, stiff pulmonary bed. The RV hypertrophies and then dilates, the septum flattens (D-shape), the tricuspid valve leaks, the RA enlarges, and the underfilled LV ejects less.

- **Where** Lung blood vessels — narrowed small lung arteries. Pulmonary arterial hypertension (PAH) is a disease of the small lung arteries themselves: their walls thicken and narrow, so pressure in the lungs rises. It is pre-capillary: the narrowing lies before the capillaries (the tiny vessels where blood picks up oxygen), so the LA keeps a normal pressure.
- **Affects** (default settings) Pulmonary artery, Right ventricle, Ventricular septum, Left ventricle, Tricuspid valve, Right atrium, The body's veins, Blood volume and content
- **Id** `pah` · **fidelity** full · **source** simulated
- **Controls** — Severity: Mild / **Moderate** / Severe
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *mild*: mean PA pressure 22–35 mmHg; pvr 3–7
  - *moderate*: mean PA pressure 34–52 mmHg; RV systolic pressure 50–80 mmHg; septalShiftSys -15–-2
  - *severe*: mean PA pressure 45–75 mmHg; septalShiftSys -20–-3; mean RA pressure 6–18 mmHg; cardiac output 2.8–5 L/min

### Acute pulmonary embolism

Clot suddenly blocks the pulmonary arteries: an unprepared RV dilates against the load (it cannot generate more than ~50 mmHg), its free wall stops moving while the apex keeps contracting (McConnell's sign), the septum shifts left, LV filling and output fall, and ventilation–perfusion mismatch lowers oxygen saturation.

- **Where** Pulmonary artery, Lung blood vessels — clot blocks the lung arteries. A blood clot, usually from a leg vein, travels through the right heart and lodges in the pulmonary arteries, suddenly blocking part of the lungs' blood supply.
- **Affects** (default settings) Pulmonary artery, Right ventricle, Segment 19: RV mid free wall, Segment 18: RV basal free wall, Segment 20: RV apical free wall, Pericardium, Ventricular septum, Left ventricle, Lungs and chest, Nervous system
- **Id** `pulmonary-embolism` · **fidelity** full · **source** simulated
- **Controls** — Clot burden: **Submassive** / Massive
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *submassive*: RV systolic pressure 32–55 mmHg; saO2 89–96; septalShiftSys -12–-0.5; heart rate 72–110 bpm
  - *massive*: aortic systolic pressure 55–100 mmHg; heart rate 95–160 bpm; saO2 82–94; RV ejection fraction 0.15–0.35

### Cor pulmonale

Chronic lung disease: hypoxic pulmonary vasoconstriction and lost lung vasculature raise PVR; the RV hypertrophies and dilates, salt and water are retained, and arterial blood is desaturated (with compensatory polycythaemia).

- **Where** Lung blood vessels, Right ventricle — right heart strain from lung disease. Cor pulmonale is the RV enlarging and failing because of chronic lung disease, such as COPD (lasting lung damage, usually from smoking), rather than heart disease.
- **Affects** (default settings) Lungs and chest, Lung blood vessels, Right ventricle, Tricuspid valve, Right atrium, The body's veins, Blood volume and content
- **Id** `cor-pulmonale` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Severity: **Moderate** / Severe
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *moderate*: saO2 86–93; mean PA pressure 25–42 mmHg; mean RA pressure 4–14 mmHg

### RV infarction

Proximal right coronary occlusion kills RV free wall: the RV cannot push blood through the lungs, the LV is underfilled, and pressure falls while the RA pressure rises — often with the inferior LV infarct that shares the artery.

- **Where** Segment 18: RV basal free wall, Segment 19: RV mid free wall, Segment 20: RV apical free wall, Segment 3: basal inferoseptal, Segment 4: basal inferior, Segment 9: mid inferoseptal, Segment 10: mid inferior, Segment 15: apical inferior — heart attack of the RV wall. A blockage near the start of the right coronary artery (RCA) kills part of the RV's free wall. The same artery usually feeds the LV's inferior wall (its underside), which often dies too.
- **Affects** (default settings) Right ventricle, Right atrium, Left ventricle, Segment 5: basal inferolateral, Segment 11: mid inferolateral, Pericardium, Nervous system
- **Id** `rv-infarction` · **fidelity** full · **source** simulated
- **Controls** — Extent: RV free wall / **With inferior LV infarction**
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *with inferior LV infarction*: mean RA pressure 4–14 mmHg; aortic systolic pressure 70–108 mmHg; RV ejection fraction 0.15–0.38; cardiac output 2.8–4.8 L/min

## Atria

| Variability | Fidelity | What it does |
|---|---|---|
| Atrial size | full | Enlarged (or small) atria, set directly: a larger unstressed volume, drawn at its simulated size. A chronically enlarged atrium comes with the retained fluid that fills it, so the rest of the circulation keeps its volume. |
| Atrial booster function | full | How hard the atria contract at end-diastole (the atrial kick, the A wave). |
| Atrial compliance | full | A stiff (non-compliant) atrium: normal volumes at higher pressure, and a tall v-wave as it fills in systole. |
| Atrial fibrosis | ◐ approximate | Atrial myopathy: fibrosed atria are stiffer and contract weakly — the substrate for atrial fibrillation. |
| Post-cardioversion atrial stunning | full | After cardioversion from AF the atria are back in sinus rhythm electrically but barely contract for days to weeks: no useful atrial kick. |
| LA appendage thrombus | ○ visual | Clot in the left atrial appendage, where stasis is worst (AF, mitral stenosis). Drawn only. |
| LA myxoma | ◐ approximate | A gelatinous tumour on a stalk from the interatrial septum: in diastole it prolapses into the mitral orifice and obstructs filling like mitral stenosis; it swings back into the LA in systole. |
| Interatrial septal aneurysm | ○ visual | A redundant, floppy interatrial septum that billows between the atria with each shift in their pressure difference; often with a PFO. Drawn only. |

### Atrial size

Enlarged (or small) atria, set directly: a larger unstressed volume, drawn at its simulated size. A chronically enlarged atrium comes with the retained fluid that fills it, so the rest of the circulation keeps its volume.

- **Where** Left atrium — a bigger (or smaller) atrium. Sets an atrium's size directly. A large atrium is the mark of years of high pressure or extra volume (mitral valve disease, a stiff LV, atrial fibrillation); the LA is normally under about 40 mm across.
- **Affects** (default settings) Left atrium, Blood volume and content
- **Id** `atrial-size` · **fidelity** full · **source** simulated
- **Controls** — Atrium: **Left** / Right / Both · Size change -15–120 mL
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *LA +40 mL*: LA maximum volume 75–115 mL; mean LA pressure 4–10 mmHg

### Atrial booster function

How hard the atria contract at end-diastole (the atrial kick, the A wave).

- **Where** Left atrium, Right atrium — strength of the atrial kick. How hard the atria squeeze at the end of diastole: the atrial kick, which tops up the ventricles just before they contract. Scarring, a stretched atrium or recent atrial fibrillation weaken it; a stiff ventricle that needs extra filling makes it work harder.
- **Affects** (default settings) Left atrium, Left ventricle, Right atrium, Right ventricle
- **Id** `atrial-contractility` · **fidelity** full · **source** simulated
- **Controls** — Atrium: Left / Right / **Both** · Contractility 0–250 % of normal
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *40 %*: mitral A velocity 0.2–0.45 m/s; mitral E/A 2.2–5

### Atrial compliance

A stiff (non-compliant) atrium: normal volumes at higher pressure, and a tall v-wave as it fills in systole.

- **Where** Left atrium — stiff atrium, high pressure. The atrial wall is stiff (non-compliant), so the atrium resists stretching as it fills. Scarring, ageing, or extensive ablation for atrial fibrillation (burning tissue to stop the arrhythmia) cause it.
- **Affects** (default settings) Left atrium, Pulmonary veins
- **Id** `atrial-compliance` · **fidelity** full · **source** simulated
- **Controls** — Atrium: **Left** / Right / Both · Stiffness 0.5–3 ×
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *stiff LA ×1.8*: peak LA pressure (v-wave) 10–30 mmHg; mean LA pressure 7–14 mmHg

### Atrial fibrosis

Atrial myopathy: fibrosed atria are stiffer and contract weakly — the substrate for atrial fibrillation.

- **Where** Left atrium, Right atrium — scarred, stiff, weak atria. Fibrosis (scar tissue) replaces healthy muscle in both atria: a disease of the atrial muscle (atrial myopathy) that comes with age, high blood pressure and long-standing valve disease. It is the ground in which atrial fibrillation takes root.
- **Affects** (default settings) Left atrium, Right atrium, Left ventricle
- **Id** `atrial-fibrosis` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Extent 0.1–1 
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *0.6*: mitral A velocity 0.2–0.45 m/s; peak LA pressure (v-wave) 8–20 mmHg

### Post-cardioversion atrial stunning

After cardioversion from AF the atria are back in sinus rhythm electrically but barely contract for days to weeks: no useful atrial kick.

- **Where** Left atrium, Right atrium — beats electrically, barely squeezes. After cardioversion (an electric shock or a drug that restores normal rhythm from atrial fibrillation), the atria are back in sinus rhythm electrically but barely contract for days to weeks.
- **Affects** (default settings) Left atrium, Right atrium, Left ventricle, LA appendage
- **Id** `cardioversion-stunning` · **fidelity** full · **source** simulated
- **Controls** — 
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *stunned*: mitral A velocity 0–0.25 m/s; heart rate 69–71 bpm

### LA appendage thrombus

Clot in the left atrial appendage, where stasis is worst (AF, mitral stenosis). Drawn only.

- **Where** Appendage thrombus — clot in the LA appendage. A blood clot in the LA appendage, a small blind pouch off the LA where blood moves slowest, especially in atrial fibrillation or mitral stenosis.
- **Affects** (default settings) LA appendage, The body's arteries
- **Id** `la-appendage-thrombus` · **fidelity** ○ visual · **source** simulated
- **Controls** — Size 5–30 mm
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *drawn only*: LV ejection fraction 0.52–0.63

### LA myxoma

A gelatinous tumour on a stalk from the interatrial septum: in diastole it prolapses into the mitral orifice and obstructs filling like mitral stenosis; it swings back into the LA in systole.

- **Where** Myxoma — tumour plugs the mitral valve. A myxoma is a soft, jelly-like tumour, almost always benign (not cancer), on a stalk from the wall between the atria. It is the commonest tumour that starts in the heart, and it usually sits in the LA.
- **Affects** (default settings) Mitral valve, Left atrium, Left ventricle, Pulmonary veins
- **Id** `la-myxoma` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Size 15–70 mm
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *45 mm*: mitral mean gradient 4–15 mmHg; mean LA pressure 9–22 mmHg

### Interatrial septal aneurysm

A redundant, floppy interatrial septum that billows between the atria with each shift in their pressure difference; often with a PFO. Drawn only.

- **Where** Atrial septum — floppy wall between the atria. The thin part of the wall between the atria (the atrial septum) is loose and baggy, so it billows from side to side. It often comes with a PFO (patent foramen ovale), a flap-like opening between the atria left over from before birth.
- **Affects** (default settings) Atrial septum
- **Id** `interatrial-septal-aneurysm` · **fidelity** ○ visual · **source** simulated
- **Controls** — Excursion 5–20 mm
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *drawn only*: LV ejection fraction 0.52–0.63

## Pericardium

| Variability | Fidelity | What it does |
|---|---|---|
| Pericardial effusion / tamponade | full | Fluid in the pericardial sac. Accumulated slowly, the sac stretches and a litre is tolerated; accumulated fast, 200–300 mL fills it and its pressure rises to meet the atrial pressures — tamponade: equalised diastolic pressures, small underfilled ventricles, pulsus paradoxus, a swinging heart and low-voltage, alternating QRS complexes. |
| Constrictive pericarditis | full | A thick, stiff, often calcified pericardium encases the heart: the ventricles fill abruptly in early diastole and then stop (dip-and-plateau), diastolic pressures rise and equalise, the sac keeps breathing's pressure swings from the heart so inspiration raises venous pressure (Kussmaul's sign), and fluid is retained. |
| Pericardial thickening | ○ visual | A thickened pericardium without constriction (after pericarditis, surgery or radiotherapy). Drawn only. |
| LV free-wall rupture | ◐ approximate | A tear through infarcted LV free wall (days after a lateral infarct) bleeds into the pericardium: sudden tamponade with blood. Modelled as the haemopericardium it leaves (a sealed or slowly oozing rupture). |

### Pericardial effusion / tamponade

Fluid in the pericardial sac. Accumulated slowly, the sac stretches and a litre is tolerated; accumulated fast, 200–300 mL fills it and its pressure rises to meet the atrial pressures — tamponade: equalised diastolic pressures, small underfilled ventricles, pulsus paradoxus, a swinging heart and low-voltage, alternating QRS complexes.

- **Where** Pericardium — fluid in the sac around the heart. Fluid collects in the pericardium, the thin sac around the heart. Gathered slowly, the sac stretches and copes; gathered fast, even a cupful squeezes the heart so it cannot fill (tamponade).
- **Affects** (default settings) Right ventricle, Left ventricle, Left atrium, Lungs and chest, Nervous system, Blood volume and content, The body's veins
- **Id** `pericardial-effusion` · **fidelity** full · **source** simulated
- **Controls** — Presentation: **Tamponade (acute)** / Large, chronic (tolerated) / Small · Volume 20–1500 mL (follows kind: tamponade 260, large 900, small 100) · Fluid: **Serous** / Blood (haemopericardium)
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *tamponade*: pericardialPressure 4–20; mean RA pressure 6–20 mmHg; diastolicPressureSpread 0–9; pulsusParadoxus 12–60; mitralEVariation 0.2–0.8; raInspiratoryChange -3–0.3; heart rate 74–130 bpm; LV end-diastolic volume 80–130 mL
  - *large, chronic*: pericardialPressure 0–4; cardiac output 4.4–6.5 L/min; pulsusParadoxus 0–12
  - *small*: pericardialPressure 0–1; LV end-diastolic volume 130–150 mL

### Constrictive pericarditis

A thick, stiff, often calcified pericardium encases the heart: the ventricles fill abruptly in early diastole and then stop (dip-and-plateau), diastolic pressures rise and equalise, the sac keeps breathing's pressure swings from the heart so inspiration raises venous pressure (Kussmaul's sign), and fluid is retained.

- **Where** Pericardium — a stiff shell around the heart. The pericardium has scarred into a thick, stiff shell (sometimes calcified), after infection, heart surgery or radiotherapy. The shell sets a hard limit on how full the heart can get.
- **Affects** (default settings) Left ventricle, Right ventricle, Left atrium, Right atrium, Lungs and chest, Nervous system, Blood volume and content, The body's veins
- **Id** `constrictive-pericarditis` · **fidelity** full · **source** simulated
- **Controls** — Severity: **Moderate** / Severe
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *moderate*: mean RA pressure 9–22 mmHg; LV end-diastolic pressure 15–32 mmHg; raInspiratoryChange 0.05–3; E-wave deceleration time 80–165 ms; mitralEVariation 0.15–0.6; diastolicPressureSpread 0–12

### Pericardial thickening

A thickened pericardium without constriction (after pericarditis, surgery or radiotherapy). Drawn only.

- **Where** Pericardium — thick but not tight. The pericardium is thicker than normal, scarred by earlier inflammation (pericarditis), heart surgery or radiotherapy, but still loose around the heart.
- **Affects** (default settings) Pericardium
- **Id** `pericardial-thickening` · **fidelity** ○ visual · **source** simulated
- **Controls** — Thickness 2–12 mm
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *drawn only*: LV ejection fraction 0.52–0.63

### LV free-wall rupture

A tear through infarcted LV free wall (days after a lateral infarct) bleeds into the pericardium: sudden tamponade with blood. Modelled as the haemopericardium it leaves (a sealed or slowly oozing rupture).

- **Where** Segment 5: basal inferolateral, Segment 6: basal anterolateral, Segment 11: mid inferolateral, Segment 12: mid anterolateral, Segment 16: apical lateral, Pericardium — torn LV wall bleeds into the sac. Days after a heart attack, the dead muscle of the LV's side (lateral) wall tears, and blood leaks into the pericardial sac. Most ruptures are fatal within minutes; this is the kind that seals or oozes slowly.
- **Affects** (default settings) Left ventricle, Right ventricle, Aorta, Lungs and chest, Nervous system
- **Id** `free-wall-rupture` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Blood in pericardium 100–400 mL
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *240 mL*: aortic systolic pressure 55–105 mmHg; pericardialPressure 2–20; heart rate 80–160 bpm; pulsusParadoxus 10–70

## Congenital & shunts

| Variability | Fidelity | What it does |
|---|---|---|
| Atrial septal defect | full | A hole between the atria. Blood crosses left to right in diastole into the more compliant right ventricle, which dilates with the extra volume (diastolic septal flattening); a primum defect comes with a cleft mitral valve. |
| Patent foramen ovale | full | A flap between the atria that stays shut while LA pressure exceeds RA — and opens right to left when RA pressure rises (strain, cough, pulmonary embolism, RV failure): the route of paradoxical embolism. |
| Ventricular septal defect | full | A hole in the ventricular septum. Small ones are loud and harmless; large ones shunt so much that the lungs are flooded, the LA and LV dilate, and pulmonary pressure approaches systemic. |
| Patent ductus arteriosus | full | The fetal channel from aorta to pulmonary artery stays open: blood runs from aorta to lungs throughout the cycle, so diastolic pressure falls (a wide pulse pressure) and the LA and LV carry the extra return. |
| Tetralogy of Fallot | ◐ approximate | A large VSD under an overriding aorta, with RV outflow obstruction and RV hypertrophy: RV pressure equals LV pressure, and blocked outflow sends RV blood through the VSD into the aorta — cyanosis. (The overriding aorta is not drawn.) |
| Ebstein anomaly | ◐ approximate | The tricuspid valve sits low in the RV: part of the RV becomes 'atrialised', the remaining RV is small and weak, the valve leaks badly and the RA becomes huge; an interatrial opening then shunts right to left. (The displaced valve is not drawn.) |
| Dextrocardia | ○ visual | A mirror-image heart in the right chest (with or without situs inversus). The physiology is normal; only the drawing mirrors. |

### Atrial septal defect

A hole between the atria. Blood crosses left to right in diastole into the more compliant right ventricle, which dilates with the extra volume (diastolic septal flattening); a primum defect comes with a cleft mitral valve.

- **Where** Atrial septum — a hole between the atria. A hole, present from birth, in the wall between the two atria (the atrial septum). It is often missed until adulthood.
- **Affects** (default settings) Right atrium, Right ventricle, Lung blood vessels, Blood volume and content, The body's veins
- **Id** `asd` · **fidelity** full · **source** simulated
- **Controls** — Type: **Secundum** / Primum (with cleft mitral) / Sinus venosus · Size: Small (restrictive) / **Moderate** / Large (non-restrictive) · Diameter 2–40 mm (follows size: small 6, moderate 14, large 26)
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *small*: Qp:Qs 1.1–1.6
  - *moderate*: Qp:Qs 1.5–2.5; RV end-diastolic volume 170–260 mL; paSat 80–92
  - *large*: Qp:Qs 1.9–3.6; septalShiftDia -15–-0.5

### Patent foramen ovale

A flap between the atria that stays shut while LA pressure exceeds RA — and opens right to left when RA pressure rises (strain, cough, pulmonary embolism, RV failure): the route of paradoxical embolism.

- **Where** Atrial septum — a flap that opens under strain. A small flap-valve between the atria, left over from before birth, that never sealed. About one adult in four has one.
- **Affects** (default settings) Left atrium, Blood volume and content
- **Id** `pfo` · **fidelity** full · **source** simulated
- **Controls** — Opening 2–15 mm
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *at rest*: Qp:Qs 0.98–1.02; saO2 96–99

### Ventricular septal defect

A hole in the ventricular septum. Small ones are loud and harmless; large ones shunt so much that the lungs are flooded, the LA and LV dilate, and pulmonary pressure approaches systemic.

- **Where** Segment 2: basal anteroseptal — a hole between the ventricles. A hole in the wall between the two ventricles (the ventricular septum), the commonest heart defect present at birth. Small ones are loud but harmless; large ones flood the lungs.
- **Affects** (default settings) Ventricular septum, Lung blood vessels, Left atrium, Left ventricle, Blood volume and content, The body's veins
- **Id** `vsd` · **fidelity** full · **source** simulated
- **Controls** — Site: **Perimembranous** / Muscular / Inlet / Apical muscular · Size: Small (restrictive) / **Moderate** / Large (non-restrictive) · Diameter 2–25 mm (follows size: small 4, moderate 8, large 15)
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *small*: Qp:Qs 1.2–1.9; paSat 77–96
  - *moderate*: Qp:Qs 1.7–3.2; LV end-diastolic volume 150–230 mL
  - *large*: Qp:Qs 2–4.5; PA systolic pressure 35–90 mmHg

### Patent ductus arteriosus

The fetal channel from aorta to pulmonary artery stays open: blood runs from aorta to lungs throughout the cycle, so diastolic pressure falls (a wide pulse pressure) and the LA and LV carry the extra return.

- **Where** Aortic isthmus, Pulmonary artery — aorta-to-lung channel left open. Before birth a short vessel, the ductus arteriosus, links the aorta to the pulmonary artery so blood can bypass the unused lungs. It normally closes within days of birth; here it stays open.
- **Affects** (default settings) Aorta, Lung blood vessels, Left atrium, Left ventricle, Blood volume and content, The body's veins
- **Id** `pda` · **fidelity** full · **source** simulated
- **Controls** — Size: Small (restrictive) / **Moderate** / Large (non-restrictive) · Diameter 2–12 mm (follows size: small 2.5, moderate 5, large 8)
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *small*: Qp:Qs 1.1–1.6
  - *moderate*: Qp:Qs 1.5–2.8; pulse pressure 45–90 mmHg; aortic diastolic pressure 35–65 mmHg

### Tetralogy of Fallot

A large VSD under an overriding aorta, with RV outflow obstruction and RV hypertrophy: RV pressure equals LV pressure, and blocked outflow sends RV blood through the VSD into the aorta — cyanosis. (The overriding aorta is not drawn.)

- **Where** Segment 2: basal anteroseptal, RV outflow tract, Pulmonary valve — four defects; blue blood to the body. A defect present from birth with four parts: a large VSD, a narrowed exit from the RV to the lungs, an aorta sitting astride the hole (overriding), and a thickened RV. It is the commonest cause of a 'blue baby'.
- **Affects** (default settings) Ventricular septum, Right ventricle, Lung blood vessels, Aorta, Blood volume and content
- **Id** `tetralogy-of-fallot` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Outflow obstruction: Moderate / **Severe**
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *severe obstruction*: saO2 55–85; Qp:Qs 0.5–0.98; RV systolic pressure 85–150 mmHg
  - *moderate obstruction*: saO2 75–94; RV systolic pressure 80–140 mmHg

### Ebstein anomaly

The tricuspid valve sits low in the RV: part of the RV becomes 'atrialised', the remaining RV is small and weak, the valve leaks badly and the RA becomes huge; an interatrial opening then shunts right to left. (The displaced valve is not drawn.)

- **Where** Tricuspid valve — low, leaky tricuspid valve. A rare defect present from birth: the tricuspid valve sits too far down inside the RV, with malformed leaflets stuck to the wall. Part of the RV ends up acting as atrium.
- **Affects** (default settings) Right atrium, Right ventricle, Atrial septum, Blood volume and content, The body's veins
- **Id** `ebstein` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Severity: Mild / Moderate / **Severe** · Interatrial opening: None / **PFO / ASD**
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *severe, with PFO*: tricuspid regurgitant fraction 0.35–0.85; mean RA pressure 5–16 mmHg; saO2 70–96
  - *moderate, no shunt*: tricuspid regurgitant fraction 0.3–0.8; saO2 97–99

### Dextrocardia

A mirror-image heart in the right chest (with or without situs inversus). The physiology is normal; only the drawing mirrors.

- **Where** Heart's position in the chest — a mirror-image heart. The heart lies in the right side of the chest, a mirror image of the usual heart. Sometimes all the organs are mirrored too (situs inversus).
- **Affects** (default settings) Heart's position in the chest
- **Id** `dextrocardia` · **fidelity** ○ visual · **source** simulated
- **Controls** — 
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *normal physiology*: LV ejection fraction 0.52–0.63

## Aorta & vessels

| Variability | Fidelity | What it does |
|---|---|---|
| Systemic vascular resistance | full | Arteriolar tone: high resistance raises mean pressure and LV afterload (hypertension); low resistance lowers it (vasodilation). |
| Aortic stiffness | full | Stiff large arteries (age, hypertension, diabetes) store less of each stroke: systolic pressure rises, diastolic falls — a wide pulse pressure. |
| Wave reflection | ◐ approximate | The pressure wave reflects back from the periphery; in stiff arteries it returns early, in late systole, boosting systolic pressure and LV load. |
| Aortic root size | ◐ approximate | A larger or smaller aortic root than the template's. An enlarged root (Marfan syndrome, bicuspid aortopathy, hypertension) pulls the cusps apart: central aortic regurgitation grows with the diameter. |
| Coarctation of the aorta | ◐ approximate | A narrowing just beyond the left subclavian artery: high pressure in the arms and head, low delayed pressure in the legs, and a hypertrophied LV. |
| Aortic dissection | ◐ approximate | A tear in the aortic intima lets blood split the wall into true and false lumens. Type A (from the root) can distort the valve (acute aortic regurgitation) and bleed into the pericardium; type B starts beyond the arch. |
| Venous capacitance | full | How much blood the veins hold at low pressure: more capacity (venodilation) lowers preload; less (venoconstriction) raises it. |

### Systemic vascular resistance

Arteriolar tone: high resistance raises mean pressure and LV afterload (hypertension); low resistance lowers it (vasodilation).

- **Where** The body's arteries — how tightly the small arteries clamp. The resistance of the body's smallest arteries (arterioles), set by how tightly their muscular walls squeeze. High resistance causes high blood pressure; low resistance (vasodilation) is seen in sepsis and with some drugs.
- **Affects** (default settings) Aorta, Left ventricle
- **Id** `systemic-vascular-resistance` · **fidelity** full · **source** simulated
- **Controls** — Resistance 40–250 % of normal
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *150 %*: mean aortic pressure 115–140 mmHg; svr 22–30
  - *60 %*: mean aortic pressure 60–80 mmHg

### Aortic stiffness

Stiff large arteries (age, hypertension, diabetes) store less of each stroke: systolic pressure rises, diastolic falls — a wide pulse pressure.

- **Where** Aorta — stiff arteries, wide pulse pressure. The aorta and large arteries lose their stretch, with age, high blood pressure or diabetes. A stiff aorta cushions each beat less.
- **Affects** (default settings) The body's arteries, Left ventricle
- **Id** `aortic-stiffness` · **fidelity** full · **source** simulated
- **Controls** — Compliance 20–150 % of normal
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *45 %*: pulse pressure 52–85 mmHg; aortic systolic pressure 122–150 mmHg

### Wave reflection

The pressure wave reflects back from the periphery; in stiff arteries it returns early, in late systole, boosting systolic pressure and LV load.

- **Where** Aorta — the pulse bounces back early. Each beat sends a pressure wave down the arteries, and part of it bounces back from branches and small arteries. When it returns matters: an early return adds to the LV's load.
- **Affects** (default settings) The body's arteries, Left ventricle
- **Id** `wave-reflection` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Reflection coefficient 0.1–0.8  · Return time 60–220 ms
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *early, strong*: aortic systolic pressure 119–140 mmHg; LV systolic pressure 115–145 mmHg

### Aortic root size

A larger or smaller aortic root than the template's. An enlarged root (Marfan syndrome, bicuspid aortopathy, hypertension) pulls the cusps apart: central aortic regurgitation grows with the diameter.

- **Where** Aortic root — widened aortic root. The first part of the aorta, the root that holds the aortic valve, is wider (or narrower) than usual. A wide root is typical of Marfan syndrome (an inherited weakness of connective tissue), a two-leaflet aortic valve, or long-standing high blood pressure.
- **Affects** (default settings) Aortic valve, Left ventricle, Mitral valve
- **Id** `aortic-root-dilation` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Root diameter change -10–35 mm · Cause: **Marfan syndrome** / Other
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *+18 mm, Marfan*: aortic regurgitant fraction 0.08–0.35

### Coarctation of the aorta

A narrowing just beyond the left subclavian artery: high pressure in the arms and head, low delayed pressure in the legs, and a hypertrophied LV.

- **Where** Aortic isthmus — narrowed aorta beyond the arch. A narrowing of the aorta just past the branch to the left arm (the isthmus), present from birth. It often comes with a two-leaflet aortic valve.
- **Affects** (default settings) Aorta, The body's arteries, Left ventricle
- **Id** `coarctation` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Severity: Mild / **Moderate** / Severe
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *mild*: armLegGradient 6–25
  - *moderate*: armLegGradient 20–55; aortic systolic pressure 130–180 mmHg
  - *severe*: armLegGradient 45–110; legSys 60–105

### Aortic dissection

A tear in the aortic intima lets blood split the wall into true and false lumens. Type A (from the root) can distort the valve (acute aortic regurgitation) and bleed into the pericardium; type B starts beyond the arch.

- **Where** Aortic root — torn aortic wall, two channels. A tear in the aorta's inner lining lets blood force its way into the wall and split it, making a false channel beside the true one. Type A involves the ascending aorta near the heart; type B starts beyond the arch.
- **Affects** (default settings) Aorta, Aortic valve, Left ventricle
- **Id** `aortic-dissection` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Type: **Type A (ascending)** / Type B (descending) · Haemopericardium: **No** / Yes
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *type A*: aortic regurgitant fraction 0.2–0.6; aortic diastolic pressure 35–65 mmHg
  - *type B*: aortic systolic pressure 120–150 mmHg

### Venous capacitance

How much blood the veins hold at low pressure: more capacity (venodilation) lowers preload; less (venoconstriction) raises it.

- **Where** The body's veins — how much blood the veins hold. The body's veins hold about two-thirds of the blood, as a reservoir. Widening them (venodilation: nitrate drugs, heat, sepsis) lets them hold more; tightening them (venoconstriction, as after blood loss) pushes blood back to the heart.
- **Affects** (default settings) Right atrium, Left ventricle, Aorta
- **Id** `venous-capacitance` · **fidelity** full · **source** simulated
- **Controls** — Unstressed volume change -600–800 mL
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *+400 mL (venodilation)*: LV end-diastolic volume 100–132 mL; mean RA pressure 0.5–2.1 mmHg

## Coronary perfusion

| Variability | Fidelity | What it does |
|---|---|---|
| Coronary artery stenosis | ◐ approximate | Narrowing of the LAD, circumflex or right coronary artery (dominance decides who feeds the inferior wall). A stenosis caps its territory's maximal flow; the territory becomes ischaemic only when demand outruns that cap — at rest for a critical lesion, with exertion or tachycardia for a significant one. |
| Coronary microvascular dysfunction | ◐ approximate | The small coronary vessels cannot dilate (diabetes, hypertrophy, syndrome X): flow reserve falls everywhere, so demand can outrun supply diffusely even with open arteries. |

### Coronary artery stenosis

Narrowing of the LAD, circumflex or right coronary artery (dominance decides who feeds the inferior wall). A stenosis caps its territory's maximal flow; the territory becomes ischaemic only when demand outruns that cap — at rest for a critical lesion, with exertion or tachycardia for a significant one.

- **Where** LAD territory — narrowed artery caps blood flow. A fatty plaque narrows a coronary artery: the LAD (front wall and apex), the circumflex (side wall) or the right coronary artery (RCA: inferior wall and RV). The narrowing is measured as a share of the artery's diameter.
- **Affects** (default settings) Left ventricle
- **Id** `coronary-stenosis` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — LAD 0–99 % diameter · Circumflex 0–99 % diameter · Right coronary 0–99 % diameter · Dominance: **Right (85 %)** / Left / Co-dominant
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *critical LAD (95 %) at rest*: ischaemia 0.15–0.5; LV ejection fraction 0.38–0.54
  - *significant LAD (75 %) at rest*: ischaemia 0–0.01; LV ejection fraction 0.55–0.62

### Coronary microvascular dysfunction

The small coronary vessels cannot dilate (diabetes, hypertrophy, syndrome X): flow reserve falls everywhere, so demand can outrun supply diffusely even with open arteries.

- **Where** LAD territory, Circumflex territory, RCA territory — small vessels can't widen. The tiny vessels inside the heart muscle cannot widen when the muscle needs more blood, although the large coronary arteries are open. Diabetes, high blood pressure, a thickened LV, or no known cause (cardiac syndrome X) can do this.
- **Affects** (default settings) LAD territory, Circumflex territory, RCA territory, Left ventricle
- **Id** `microvascular-dysfunction` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Flow reserve 1–4 ×
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *reserve 1.8 at rest*: ischaemia 0–0.01

## Whole body

| Variability | Fidelity | What it does |
|---|---|---|
| Breathing | full | Spontaneous breathing: pleural pressure falls on inspiration, drawing blood into the right heart and holding it in the lungs, so RV output rises and LV output dips a little (normal systolic pressure swing < 10 mmHg); heavy breathing exaggerates it. |
| Mechanical ventilation | full | Positive-pressure ventilation: raised intrathoracic pressure impedes venous return and inflated lungs squeeze the pulmonary vessels, so output falls with PEEP; in an underfilled patient each breath swings pulse pressure (pulse-pressure variation predicts fluid response). |
| Autonomic tone | ◐ approximate | Resting sympathetic and vagal tone. Sympathetic drive speeds the heart, strengthens and quickens contraction, constricts arteries and veins; vagal tone slows the sinus node and the AV node. |
| Baroreflex | ◐ approximate | The arterial baroreflex: a fall in mean pressure raises sympathetic drive (faster, stronger heart, tighter arteries and veins), a rise brings vagal slowing. Off by default so each condition shows its uncompensated haemodynamics. |
| Exercise | ◐ approximate | Dynamic exercise: sympathetic drive and vagal withdrawal raise heart rate and contractility, working muscle dilates its arterioles (resistance falls) and pumps blood back (the muscle pump), and oxygen use rises several-fold. |
| Posture | ◐ approximate | Gravity moves blood into (or out of) the legs and abdomen: standing pools ~500 mL, lowering preload and output until the baroreflex speeds the heart and tightens the vessels; lying head-down or raising the legs does the reverse. |
| Blood volume | ◐ approximate | Blood lost or gained. Losses follow the classic haemorrhage classes: to ~15 % little changes but the pulse, by 30 % the pressure falls, beyond 40 % shock — with the baroreflex and venous reservoir compensating as they can. Overload raises filling pressures. |
| Anaemia | ◐ approximate | Less haemoglobin carries less oxygen: thinner blood and hypoxic vasodilation lower resistance, and a faster, harder-working heart raises output — a high-output state; venous blood returns less saturated. |
| Pregnancy | ◐ approximate | Blood volume rises by up to half, heart rate by 10–20 bpm and output by 30–50 %, while resistance falls; late on, the supine uterus compresses the vena cava. |
| Thyrotoxicosis | ◐ approximate | Excess thyroid hormone: fast, forceful heart, dilated vessels, more blood and higher metabolic rate — a hyperdynamic, high-output circulation with a wide pulse pressure. |
| Sepsis | ◐ approximate | Inflammatory vasodilation of arteries and veins, capillary leak and septic myocardial depression: early, a warm high-output state; in septic shock, mean pressure falls below 65 mmHg despite the reflex. |
| Arteriovenous fistula | full | A direct artery-to-vein connection (dialysis access, trauma): blood bypasses the tissues, so the heart must pump the fistula flow on top of normal output — a high-output load that dilates the heart over time. |
| Fever | ◐ approximate | Each degree of fever adds ~10 beats per minute and ~10 % to oxygen use, with warm, dilated skin vessels. |
| Age | ◐ approximate | Ageing from the young-adult baseline: stiffer arteries (wider pulse pressure, earlier wave reflection), slower LV relaxation filled more by the atrium (E/A falls below 1 after ~60), a thicker septum and slightly stiffer ventricle. |
| Body size & sex | ◐ approximate | Height, weight and sex set the body surface area; chambers, vessels and blood volume scale with it (women's hearts are ~10 % smaller for their size, and their haemoglobin lower), so volumes and output follow the body while pressures stay normal. |
| Athlete's heart | ◐ approximate | Endurance training: all four chambers enlarge in proportion, the walls thicken a little, blood volume rises and vagal tone slows the resting heart — a large stroke volume at a low rate, with normal function. |
| Valsalva manoeuvre | ◐ approximate | Forced expiration against a closed airway, 15 s in every 45: pressure first rises (I), falls as venous return is choked off while the pulse quickens (II), dips on release (III), then overshoots with a reflex slowing (IV). Also the provocation that raises a PFO shunt or an HCM gradient. |

### Breathing

Spontaneous breathing: pleural pressure falls on inspiration, drawing blood into the right heart and holding it in the lungs, so RV output rises and LV output dips a little (normal systolic pressure swing < 10 mmHg); heavy breathing exaggerates it.

- **Where** Lungs and chest — chest pressure swings with each breath. Ordinary breathing. As you breathe in, the chest expands and the pressure around the heart and lungs (pleural pressure) falls a few mmHg; as you breathe out, it returns.
- **Affects** (default settings) The body's veins, Right atrium, Right ventricle, Lung blood vessels, Left ventricle, Aorta
- **Id** `breathing` · **fidelity** full · **source** simulated
- **Controls** — Rate 6–40 /min · Pleural pressure swing 2–25 mmHg
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *quiet breathing*: pulsusParadoxus 2–10; raInspiratoryChange -3–-0.05; LV ejection fraction 0.52–0.63
  - *laboured breathing (asthma)*: pulsusParadoxus 10–45

### Mechanical ventilation

Positive-pressure ventilation: raised intrathoracic pressure impedes venous return and inflated lungs squeeze the pulmonary vessels, so output falls with PEEP; in an underfilled patient each breath swings pulse pressure (pulse-pressure variation predicts fluid response).

- **Where** Lungs and chest — air pushed in raises chest pressure. A ventilator blows air into the lungs instead of the chest muscles drawing it in. That reverses normal breathing: chest pressure rises on each breath in, and stays a little raised between breaths (PEEP, positive end-expiratory pressure, which keeps the lungs open).
- **Affects** (default settings) The body's veins, Right atrium, Lung blood vessels, Right ventricle, Left ventricle, Aorta
- **Id** `mechanical-ventilation` · **fidelity** full · **source** simulated
- **Controls** — PEEP 0–20 cmH₂O · Driving pressure 5–30 cmH₂O · Rate 8–35 /min
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *PEEP 5*: cardiac output 4.5–6 L/min; pulsePressureVariation 0.03–0.15; mean RA pressure 2.5–7 mmHg
  - *PEEP 15*: cardiac output 3.8–5.3 L/min; mean RA pressure 4–10 mmHg

### Autonomic tone

Resting sympathetic and vagal tone. Sympathetic drive speeds the heart, strengthens and quickens contraction, constricts arteries and veins; vagal tone slows the sinus node and the AV node.

- **Where** Nervous system — nerves speed or slow heart and vessels. The steady background signal of the autonomic nervous system, which runs the body without conscious thought. It has two branches: sympathetic ('fight or flight') and vagal ('rest and digest').
- **Affects** (default settings) Sinus node, AV node, Left ventricle, Right ventricle, The body's arteries, The body's veins
- **Id** `autonomic-tone` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Sympathetic 0–1.5  · Vagal 0–1 
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *sympathetic 0.5*: heart rate 84–98 bpm; aortic systolic pressure 125–165 mmHg; cardiac output 6.2–8.5 L/min
  - *vagal 0.6*: heart rate 48–60 bpm; PR interval 180–260 ms

### Baroreflex

The arterial baroreflex: a fall in mean pressure raises sympathetic drive (faster, stronger heart, tighter arteries and veins), a rise brings vagal slowing. Off by default so each condition shows its uncompensated haemodynamics.

- **Where** Nervous system — the body's blood-pressure thermostat. The reflex that holds blood pressure steady. Stretch sensors (baroreceptors) in the aorta and the neck arteries report the pressure to the brainstem, which adjusts the heart and vessels within seconds to keep the mean pressure near a set point.
- **Affects** (default settings) Aorta, Sinus node, Left ventricle, The body's arteries, The body's veins
- **Id** `baroreflex` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Gain 0.2–2  · Set point (mean pressure) 70–120 mmHg
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *healthy at rest*: heart rate 66–76 bpm; mean aortic pressure 88–100 mmHg
  - *higher set point (hypertension)*: mean aortic pressure 98–125 mmHg; heart rate 72–110 bpm

### Exercise

Dynamic exercise: sympathetic drive and vagal withdrawal raise heart rate and contractility, working muscle dilates its arterioles (resistance falls) and pumps blood back (the muscle pump), and oxygen use rises several-fold.

- **Where** The body's tissues — working muscles demand more blood. Dynamic exercise such as walking, jogging or running. Working muscles need several times more oxygen, and the heart, vessels and lungs all change to deliver it.
- **Affects** (default settings) The body's tissues, Nervous system, Sinus node, AV node, Left ventricle, Right ventricle, The body's arteries, The body's veins, Lungs and chest
- **Id** `exercise` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Level: Light (walking) / **Moderate (jogging)** / Heavy (near-maximal)
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *light*: heart rate 80–105 bpm; cardiac output 6.5–10 L/min
  - *moderate*: heart rate 105–145 bpm; cardiac output 9–17 L/min; aortic systolic pressure 135–200 mmHg; aortic diastolic pressure 55–95 mmHg; svO2 35–65

### Posture

Gravity moves blood into (or out of) the legs and abdomen: standing pools ~500 mL, lowering preload and output until the baroreflex speeds the heart and tightens the vessels; lying head-down or raising the legs does the reverse.

- **Where** The body's veins — gravity shifts blood to or from legs. Changing body position. Gravity pulls blood down into the veins of the legs and belly when you stand or sit, and lets it run back to the chest when you lie flat, tip head-down or have your legs raised.
- **Affects** (default settings) The body's veins, Nervous system, Left ventricle, Sinus node, The body's arteries
- **Id** `posture` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Position: **Standing** / Sitting / Lying flat / Passive leg raise / Head-down tilt
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *standing*: heart rate 76–100 bpm; aortic systolic pressure 95–125 mmHg; LV end-diastolic volume 95–135 mL
  - *passive leg raise*: LV end-diastolic volume 145–175 mL; cardiac output 5.6–7.5 L/min

### Blood volume

Blood lost or gained. Losses follow the classic haemorrhage classes: to ~15 % little changes but the pulse, by 30 % the pressure falls, beyond 40 % shock — with the baroreflex and venous reservoir compensating as they can. Overload raises filling pressures.

- **Where** Blood volume and content — blood lost or fluid added. Blood lost (haemorrhage, bleeding) or extra fluid added (too much drip fluid, or kidneys that cannot clear salt and water).
- **Affects** (default settings) Blood volume and content, The body's veins, Nervous system, Sinus node, Left ventricle, The body's arteries
- **Id** `blood-volume` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — State: **Haemorrhage** / Fluid overload · Volume 100–2500 mL (follows state: haemorrhage 1500, overload 1000)
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *haemorrhage 750 mL*: heart rate 82–110 bpm; aortic systolic pressure 95–125 mmHg
  - *haemorrhage 1500 mL*: heart rate 115–155 bpm; aortic systolic pressure 70–100 mmHg; cardiac output 3–5 L/min
  - *overload 1000 mL*: LV end-diastolic pressure 11–25 mmHg; mean RA pressure 4–12 mmHg

### Anaemia

Less haemoglobin carries less oxygen: thinner blood and hypoxic vasodilation lower resistance, and a faster, harder-working heart raises output — a high-output state; venous blood returns less saturated.

- **Where** Blood volume and content — less haemoglobin to carry oxygen. Too little haemoglobin, the oxygen-carrying protein in red blood cells, so each litre of blood carries less oxygen. Normal is about 13–17 g/dL; the default here is 7.
- **Affects** (default settings) Blood volume and content, The body's tissues, The body's arteries, Nervous system, Sinus node, AV node, Left ventricle, Right ventricle, The body's veins
- **Id** `anaemia` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Haemoglobin 4–13 g/dL
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *Hb 7*: cardiac output 7–10.5 L/min; heart rate 75–95 bpm; svO2 52–72

### Pregnancy

Blood volume rises by up to half, heart rate by 10–20 bpm and output by 30–50 %, while resistance falls; late on, the supine uterus compresses the vena cava.

- **Where** The body's tissues, Blood volume and content — more blood, faster heart, open vessels. Pregnancy reshapes the circulation to supply the womb (uterus) and the placenta: more blood, a faster heart, relaxed vessels and a higher output, building up through the trimesters.
- **Affects** (default settings) Blood volume and content, The body's veins, The body's arteries, Sinus node, Left ventricle, The body's tissues
- **Id** `pregnancy` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Trimester: First / Second / **Third** · Position: **Left lateral** / Supine (caval compression)
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *third trimester*: cardiac output 6.5–9.5 L/min; heart rate 78–90 bpm; aortic diastolic pressure 55–80 mmHg
  - *third trimester, supine*: cardiac output 4.5–7.2 L/min

### Thyrotoxicosis

Excess thyroid hormone: fast, forceful heart, dilated vessels, more blood and higher metabolic rate — a hyperdynamic, high-output circulation with a wide pulse pressure.

- **Where** The body's tissues — excess thyroid hormone revs the body. Too much thyroid hormone, usually from an overactive thyroid gland (as in Graves' disease). The hormone speeds up the body's metabolism, and the circulation runs fast to keep up.
- **Affects** (default settings) The body's tissues, Sinus node, Left ventricle, Right ventricle, The body's arteries, Blood volume and content, The body's veins
- **Id** `thyrotoxicosis` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Severity: **Moderate** / Severe (storm)
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *moderate*: heart rate 95–125 bpm; cardiac output 7.5–12 L/min; pulse pressure 38–85 mmHg; LV ejection fraction 0.6–0.78

### Sepsis

Inflammatory vasodilation of arteries and veins, capillary leak and septic myocardial depression: early, a warm high-output state; in septic shock, mean pressure falls below 65 mmHg despite the reflex.

- **Where** The body's arteries, The body's veins — infection opens up the blood vessels. The body's overwhelming response to an infection. Inflammatory substances in the blood open up (dilate) the arteries and veins, make the smallest vessels (capillaries) leak, and weaken the heart muscle.
- **Affects** (default settings) The body's arteries, The body's veins, Blood volume and content, Left ventricle, Right ventricle, Sinus node, Nervous system, The body's tissues
- **Id** `sepsis` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Severity: **Sepsis** / Septic shock
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *sepsis*: cardiac output 5.5–10 L/min; mean aortic pressure 65–90 mmHg; heart rate 95–140 bpm; svr 5–13
  - *septic shock*: mean aortic pressure 40–66 mmHg; heart rate 110–170 bpm; svr 3–11

### Arteriovenous fistula

A direct artery-to-vein connection (dialysis access, trauma): blood bypasses the tissues, so the heart must pump the fistula flow on top of normal output — a high-output load that dilates the heart over time.

- **Where** The body's arteries, The body's veins — artery drains straight into a vein. A direct connection between an artery and a vein, made on purpose in the arm for kidney dialysis or caused by an injury. Blood takes the short cut and skips the tissues.
- **Affects** (default settings) The body's tissues, Blood volume and content, The body's veins, Left ventricle, Right ventricle, Nervous system
- **Id** `av-fistula` · **fidelity** full · **source** simulated
- **Controls** — Fistula flow 0.3–3 L/min
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *1.5 L/min*: cardiac output 6.3–8.5 L/min; Qp:Qs 0.97–1.03

### Fever

Each degree of fever adds ~10 beats per minute and ~10 % to oxygen use, with warm, dilated skin vessels.

- **Where** The body's tissues — heat speeds the heart. A raised body temperature, set by the brain in response to infection or inflammation. Normal is about 37 °C.
- **Affects** (default settings) The body's tissues, Sinus node, The body's arteries, Left ventricle
- **Id** `fever` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Temperature 37–41.5 °C
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *39 °C*: heart rate 84–98 bpm; cardiac output 5.8–8 L/min

### Age

Ageing from the young-adult baseline: stiffer arteries (wider pulse pressure, earlier wave reflection), slower LV relaxation filled more by the atrium (E/A falls below 1 after ~60), a thicker septum and slightly stiffer ventricle.

- **Where** Aorta, Left ventricle — stiffer arteries, slower-relaxing heart. Normal ageing of the heart and arteries, from a young-adult (30-year-old) baseline. The arteries stiffen, and the LV thickens a little and relaxes more slowly.
- **Affects** (default settings) Aorta, The body's arteries, Left ventricle, Ventricular septum, Left atrium
- **Id** `age` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Age 20–95 years
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *75 years*: aortic systolic pressure 125–165 mmHg; pulse pressure 50–90 mmHg; mitral E/A 0.6–1.25; LV relaxation τ 40–70 ms
  - *30 years (baseline)*: aortic systolic pressure 110–130 mmHg; mitral E/A 1.5–2.2

### Body size & sex

Height, weight and sex set the body surface area; chambers, vessels and blood volume scale with it (women's hearts are ~10 % smaller for their size, and their haemoglobin lower), so volumes and output follow the body while pressures stay normal.

- **Where** The body's tissues — heart and vessels scale with the body. Height, weight and sex. Together they set the body surface area (BSA), and the heart, vessels and blood volume scale with it: a bigger body has a bigger heart and more blood.
- **Affects** (default settings) The body's tissues, Left ventricle, Right ventricle, Left atrium, Right atrium, Aorta, The body's arteries, The body's veins, Lung blood vessels, Blood volume and content
- **Id** `body-size` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Sex: **Male** / Female · Height 140–210 cm · Weight 40–160 kg
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *average man*: LV end-diastolic volume 134–150 mL; cardiac output 5.2–6.2 L/min
  - *small woman*: LV end-diastolic volume 95–118 mL; cardiac output 3.8–4.8 L/min; aortic systolic pressure 105–125 mmHg

### Athlete's heart

Endurance training: all four chambers enlarge in proportion, the walls thicken a little, blood volume rises and vagal tone slows the resting heart — a large stroke volume at a low rate, with normal function.

- **Where** Left ventricle, Right ventricle, Left atrium, Right atrium — big, slow, efficient heart. The healthy heart of a trained endurance athlete (a runner, cyclist or rower). Years of training enlarge all four chambers in proportion and slow the resting heart, while function stays normal.
- **Affects** (default settings) Left ventricle, Right ventricle, Left atrium, Right atrium, Nervous system, Sinus node, AV node, Blood volume and content, The body's veins, Aorta, The body's arteries
- **Id** `athlete` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Training: Trained / **Elite endurance**
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *elite*: heart rate 40–56 bpm; LV end-diastolic volume 170–260 mL; LV stroke volume 95–150 mL; LV ejection fraction 0.5–0.65; aortic systolic pressure 105–140 mmHg

### Valsalva manoeuvre

Forced expiration against a closed airway, 15 s in every 45: pressure first rises (I), falls as venous return is choked off while the pulse quickens (II), dips on release (III), then overshoots with a reflex slowing (IV). Also the provocation that raises a PFO shunt or an HCM gradient.

- **Where** Lungs and chest — straining against a closed throat. Breathing out hard against a closed throat, as when lifting something heavy. Doctors use it as a bedside test. Here the strain is held for 15 s in every 45 s.
- **Affects** (default settings) The body's veins, Right ventricle, Left ventricle, Aorta, Nervous system, Sinus node
- **Id** `valsalva` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Strain 20–50 mmHg
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):

## Drugs

| Variability | Fidelity | What it does |
|---|---|---|
| β-blocker | ◐ approximate | Blocks cardiac β₁-receptors: slower sinus rate and AV conduction, less contractility, and a blunted sympathetic response. |
| Inotrope (dobutamine) | ◐ approximate | β₁-agonist: stronger contraction, somewhat faster rate, mild vasodilation — output and ejection fraction rise. |
| Vasodilator (nitrate) | ◐ approximate | Dilates veins more than arteries: preload falls (smaller heart, lower filling pressures), with some fall in resistance and pulmonary pressure. |
| Vasopressor (noradrenaline) | ◐ approximate | α-agonist with some β₁: constricts arteries and veins, raising pressure and preload, with a little more contractility. |
| Diuretic | ◐ approximate | Removes salt and water: blood volume falls, and with it filling pressures and preload. |
| Calcium-channel blocker (verapamil) | ◐ approximate | Non-dihydropyridine: slows the sinus and AV nodes, weakens contraction, dilates arteries. |
| Digoxin | ◐ approximate | Mildly positive inotrope and vagotonic: slows AV conduction (rate control in AF) with a small rise in contractility. |

### β-blocker

Blocks cardiac β₁-receptors: slower sinus rate and AV conduction, less contractility, and a blunted sympathetic response.

- **Where** Sinus node, AV node, Left ventricle, Right ventricle — slows and calms the heart. A β-blocker (such as bisoprolol or metoprolol) blocks the heart's β₁ receptors, the switches through which adrenaline and the 'fight or flight' (sympathetic) nerves make the heart beat faster and harder.
- **Affects** (default settings) Sinus node, AV node, Left ventricle, Right ventricle, Nervous system
- **Id** `beta-blocker` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Dose: Low / **Standard** / High
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *standard*: heart rate 54–64 bpm; PR interval 170–230 ms

### Inotrope (dobutamine)

β₁-agonist: stronger contraction, somewhat faster rate, mild vasodilation — output and ejection fraction rise.

- **Where** Left ventricle, Right ventricle — makes the heart pump harder. Dobutamine, given by drip in hospital, stimulates the heart's β₁ receptors, the switches adrenaline uses to make the heart beat harder. It supports a failing heart, or stresses a heart during a test.
- **Affects** (default settings) Left ventricle, Right ventricle, Sinus node, The body's arteries
- **Id** `inotrope` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Dose: Low / **Standard** / High
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *standard*: LV ejection fraction 0.62–0.78; cardiac output 6.3–9 L/min

### Vasodilator (nitrate)

Dilates veins more than arteries: preload falls (smaller heart, lower filling pressures), with some fall in resistance and pulmonary pressure.

- **Where** The body's veins, The body's arteries — widens veins, unloads the heart. A nitrate (such as glyceryl trinitrate, GTN) releases nitric oxide, which relaxes the muscle in blood-vessel walls. It widens the veins most and the arteries less.
- **Affects** (default settings) The body's veins, The body's arteries, Lung blood vessels, Left ventricle, Left atrium
- **Id** `vasodilator` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Dose: Low / **Standard** / High
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *standard*: LV end-diastolic volume 100–132 mL; aortic systolic pressure 85–108 mmHg; LV end-diastolic pressure 2–7 mmHg

### Vasopressor (noradrenaline)

α-agonist with some β₁: constricts arteries and veins, raising pressure and preload, with a little more contractility.

- **Where** The body's arteries, The body's veins — tightens vessels, raises pressure. Noradrenaline, given by drip in intensive care, stimulates α₁ receptors in blood-vessel walls, which squeeze the vessels narrower; it has a mild β₁ effect on the heart too. It raises a dangerously low blood pressure, as in septic shock.
- **Affects** (default settings) The body's arteries, The body's veins, Left ventricle, Right ventricle
- **Id** `vasopressor` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Dose: Low / **Standard** / High
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *standard*: aortic systolic pressure 130–175 mmHg; mean aortic pressure 105–135 mmHg

### Diuretic

Removes salt and water: blood volume falls, and with it filling pressures and preload.

- **Where** Blood volume and content — removes salt and water. A diuretic (such as furosemide) makes the kidneys pass more salt, and water follows it into the urine. Blood volume falls, so a congested heart and lungs are relieved.
- **Affects** (default settings) Blood volume and content, The body's veins, Left ventricle, Left atrium, Lung blood vessels
- **Id** `diuretic` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Dose: Low / **Standard** / High
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *standard*: LV end-diastolic pressure 3–8 mmHg; LV end-diastolic volume 110–138 mL

### Calcium-channel blocker (verapamil)

Non-dihydropyridine: slows the sinus and AV nodes, weakens contraction, dilates arteries.

- **Where** Sinus node, AV node — slows the nodes, relaxes arteries. Verapamil blocks the channels that let calcium into heart and artery muscle cells. The sinus and AV nodes need that calcium to fire and conduct, so they slow down most.
- **Affects** (default settings) Sinus node, AV node, Left ventricle, Right ventricle, The body's arteries
- **Id** `calcium-channel-blocker` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Dose: Low / **Standard** / High
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *standard*: heart rate 58–68 bpm; PR interval 180–260 ms

### Digoxin

Mildly positive inotrope and vagotonic: slows AV conduction (rate control in AF) with a small rise in contractility.

- **Where** AV node — slows the AV node, adds a little force. Digoxin, first taken from the foxglove plant, slows conduction through the AV node and gives a small boost to contraction. It is used mainly to slow the heart in atrial fibrillation.
- **Affects** (default settings) AV node, Nervous system, Left ventricle, Right ventricle, Sinus node, The body's arteries
- **Id** `digoxin` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Dose: Low / **Standard** / High
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *standard*: PR interval 175–250 ms; LV ejection fraction 0.55–0.66

## Tissue level

| Variability | Fidelity | What it does |
|---|---|---|
| Calcium transient | ◐ approximate | The myocyte calcium transient: its amplitude sets contractile force (→ ventricular contractility), its duration how long contraction lasts (→ contraction time). |
| Sarcomere length–tension | ◐ approximate | How steeply force rises with sarcomere stretch (myofilament length-dependent activation) → the Frank–Starling gain. |
| Titin / collagen stiffness | ◐ approximate | Passive stiffness of the myocardium (titin isoform and phosphorylation, collagen content) → the ventricles' filling curves. |
| Action potential duration | ◐ approximate | The ventricular action potential's length (repolarisation reserve) → the QT interval, which also sets how long contraction lasts. |
| Fibre helix angle | ○ visual | The transmural span of myofibre angles (normally ~120°, from +60° at the endocardium to −60° at the epicardium) → how much the LV twists and shortens along its axis. Drawn only. |
| Elastic recoil (diastolic suction) | ◐ approximate | Energy stored in compressed titin and the untwisting LV springs it open in early diastole, pulling pressure below the atrium's: a stronger early filling wave. |
| Blood inertance | ◐ approximate | The inertia of the blood columns through the valves and proximal aorta: more inertia slows flow acceleration and prolongs the filling waves. |
| Leaflet stiffness & inertia | ◐ approximate | How quickly the leaflets open and close under pressure: stiff, heavy leaflets lag, so flow starts later and a little leaks back before closure. |
| Epicardial fat | ○ visual | A fat layer over the ventricles (obesity, metabolic disease); it also damps the ECG voltage a little. Drawn only. |
| Heart position in the chest | ○ visual | Rotation of the heart's long axis in the frontal plane (a vertical heart in tall, thin people; horizontal in the obese or pregnant). Drawn only. |

### Calcium transient

The myocyte calcium transient: its amplitude sets contractile force (→ ventricular contractility), its duration how long contraction lasts (→ contraction time).

- **Where** Left ventricle, Right ventricle — the calcium pulse behind each beat. Each beat, a brief surge of calcium inside every heart muscle cell (the calcium transient) switches contraction on. How big the surge is sets how hard the cell squeezes; how long it lasts sets how long the squeeze lasts.
- **Affects** (default settings) Left ventricle, Right ventricle
- **Id** `calcium-handling` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Amplitude 30–180 % of normal · Duration 70–150 % of normal
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *amplitude 70 %*: LV ejection fraction 0.44–0.54
  - *duration 130 %*: LV ejection time 0.32–0.42 s

### Sarcomere length–tension

How steeply force rises with sarcomere stretch (myofilament length-dependent activation) → the Frank–Starling gain.

- **Where** Left ventricle, Right ventricle — stretch makes muscle pull harder. Heart muscle pulls harder when it is stretched further before a beat: the Frank–Starling law, which lets a fuller heart pump out more. This sets how steeply force rises with stretch, a property of the sarcomeres (the tiny contracting units in each muscle cell).
- **Affects** (default settings) Left ventricle, Right ventricle
- **Id** `length-tension` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Length dependence -0.5–2 
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *gain 1 at rest*: LV ejection fraction 0.52–0.64

### Titin / collagen stiffness

Passive stiffness of the myocardium (titin isoform and phosphorylation, collagen content) → the ventricles' filling curves.

- **Where** Left ventricle, Right ventricle — how stiff the relaxed muscle is. Even relaxed, heart muscle resists being stretched. The giant spring protein titin inside each cell and the collagen mesh between cells set this passive stiffness, which decides how easily the ventricles fill.
- **Affects** (default settings) Left ventricle, Right ventricle, Left atrium, Right atrium
- **Id** `titin-collagen-stiffness` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Stiffness 0.6–3 ×
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *×1.6*: LV end-diastolic pressure 10–22 mmHg; LV end-diastolic volume 100–135 mL

### Action potential duration

The ventricular action potential's length (repolarisation reserve) → the QT interval, which also sets how long contraction lasts.

- **Where** Left ventricle, Right ventricle — how long each electrical beat lasts. Each heart muscle cell fires an electrical pulse, the action potential, that holds it switched on for a while before it resets (repolarises). Its length shows on the ECG as the QT interval and sets how long each contraction lasts.
- **Affects** (default settings) Left ventricle, Right ventricle
- **Id** `action-potential-duration` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Duration 70–160 % of normal
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *125 %*: LV ejection time 0.3–0.4 s

### Fibre helix angle

The transmural span of myofibre angles (normally ~120°, from +60° at the endocardium to −60° at the epicardium) → how much the LV twists and shortens along its axis. Drawn only.

- **Where** Left ventricle — the spiral of fibres in the wall. The LV's muscle fibres wind around it in a spiral whose angle turns through the wall, from one direction on the inside to the opposite on the outside (about 120° in all). This setting changes that span, in the drawn motion only.
- **Affects** (default settings) Left ventricle, Right ventricle
- **Id** `fibre-architecture` · **fidelity** ○ visual · **source** simulated
- **Controls** — Helix angle span 60–160 °
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *90°*: LV ejection fraction 0.52–0.63

### Elastic recoil (diastolic suction)

Energy stored in compressed titin and the untwisting LV springs it open in early diastole, pulling pressure below the atrium's: a stronger early filling wave.

- **Where** Left ventricle — springs open to suck blood in. A contracting LV compresses springy titin in its muscle and winds up a twist. As it relaxes these spring back, so the LV opens by itself and briefly sucks blood in from the LA: diastolic suction.
- **Affects** (default settings) Left ventricle, Mitral valve, Left atrium
- **Id** `elastic-recoil` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Recoil 0–12 mmHg
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *6 mmHg*: mitral E velocity 1.05–1.5 m/s; LV ejection fraction 0.52–0.66

### Blood inertance

The inertia of the blood columns through the valves and proximal aorta: more inertia slows flow acceleration and prolongs the filling waves.

- **Where** Mitral valve, Aortic valve, Tricuspid valve, Pulmonary valve, Aorta — the mass of moving blood. Blood has mass, so it takes force to speed it up and to slow it down: this is inertance. It matters most in the columns of blood moving through the valves and the first part of the aorta.
- **Affects** (default settings) Mitral valve, Tricuspid valve, Aortic valve, Pulmonary valve, Aorta
- **Id** `blood-inertance` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Inertance 50–300 % of normal
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *200 %*: LV ejection fraction 0.5–0.63; E-wave deceleration time 150–280 ms

### Leaflet stiffness & inertia

How quickly the leaflets open and close under pressure: stiff, heavy leaflets lag, so flow starts later and a little leaks back before closure.

- **Where** Mitral valve, Aortic valve, Tricuspid valve, Pulmonary valve — how fast the leaflets swing. Valve leaflets have stiffness and mass, so they take a moment to swing open and shut once the pressure across them reverses. This sets how quickly all four valves respond.
- **Affects** (default settings) Mitral valve, Aortic valve, Tricuspid valve, Pulmonary valve
- **Id** `leaflet-dynamics` · **fidelity** ◐ approximate · **source** simulated
- **Controls** — Opening / closing speed 20–200 % of normal
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *40 %*: LV ejection fraction 0.48–0.64; aortic regurgitant fraction 0–0.1

### Epicardial fat

A fat layer over the ventricles (obesity, metabolic disease); it also damps the ECG voltage a little. Drawn only.

- **Where** Epicardial fat — a fat layer on the heart's surface. A layer of fat lies on the outside of the heart, inside the pericardium (the sac around it), mostly over the ventricles. It is thicker with obesity and metabolic disease such as diabetes.
- **Affects** (default settings) Epicardial fat
- **Id** `epicardial-fat` · **fidelity** ○ visual · **source** simulated
- **Controls** — Thickness 1–15 mm
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *drawn only*: LV ejection fraction 0.52–0.63

### Heart position in the chest

Rotation of the heart's long axis in the frontal plane (a vertical heart in tall, thin people; horizontal in the obese or pregnant). Drawn only.

- **Where** Heart's position in the chest — more upright or more lying down. The heart's long axis, from its base to its apex, points down and to the left, at an angle that varies between people. A tall, thin person tends to have a more upright (vertical) heart; obesity or pregnancy pushes it towards horizontal.
- **Affects** (default settings) Heart's position in the chest
- **Id** `heart-axis` · **fidelity** ○ visual · **source** simulated
- **Controls** — Axis rotation -45–45 °
- **Hallmarks** (each run to steady state and checked by `tests/variabilities.test.ts`):
  - *drawn only*: LV ejection fraction 0.52–0.63

## Presets

### Healthy adult

No conditions: the calibrated healthy adult at rest.

- **Conditions** — none
- **Hallmarks** — LV ejection fraction 0.52–0.63; aortic systolic pressure 110–130 mmHg; mean LA pressure 5–12 mmHg

### Rheumatic heart disease

Multivalve rheumatic disease in atrial fibrillation: severe mitral stenosis with mild rheumatic MR, moderate aortic and tricuspid regurgitation, all chronic, AF at ~100 bpm: the lesion and rhythm pattern of chronic rheumatic heart disease.

- **Conditions** — Mitral stenosis (severity severe) · Mitral regurgitation (severity mild, mechanism rheumatic) · Aortic regurgitation (severity moderate) · Tricuspid regurgitation (severity moderate) · Atrial fibrillation (rate 100)
- **Hallmarks** — mitral mean gradient 10–22 mmHg; mean LA pressure 15–35 mmHg; LA maximum volume 90–250 mL; PA systolic pressure 35–80 mmHg; aortic regurgitant fraction 0.3–0.55; pulse pressure 38–100 mmHg; effective (forward) output 3.2–6 L/min; mitral A velocity 0–0.01 m/s; RR variability (CV) 0.12–0.35

### Hypertensive heart

Long-standing hypertension: high, stiff arterial pressure, concentric LV hypertrophy, slow relaxation and an enlarging atrium, with preserved ejection fraction.

- **Conditions** — Hypertensive heart disease (severity moderate)
- **Hallmarks** — aortic systolic pressure 145–180 mmHg; LV ejection fraction 0.52–0.72; LV relaxation τ 40–70 ms

### Severe aortic stenosis

Calcific tricuspid aortic valve, severe, with compensated concentric hypertrophy.

- **Conditions** — Aortic stenosis (severity severe)
- **Hallmarks** — aortic peak velocity 4–5.5 m/s; aortic mean gradient 40–80 mmHg; LV systolic pressure 150–230 mmHg

### HFrEF · dilated cardiomyopathy

Heart failure with reduced ejection fraction: a dilated, spherical, weak LV with functional mitral regurgitation and LBBB — the patient a CRT device is built for (try adding Pacing · CRT).

- **Conditions** — Dilated cardiomyopathy (severity moderate, lbbb yes)
- **Hallmarks** — LV ejection fraction 0.16–0.32; LV end-diastolic volume 220–320 mL; QRS duration 130–190 ms; mitral regurgitant fraction 0.15–0.5; mean LA pressure 14–30 mmHg

### HFpEF · hypertensive heart

Heart failure with preserved ejection fraction: long-standing hypertension, a thick, stiff, slowly relaxing LV and raised filling pressure — normal EF, high E/e′, an enlarging atrium.

- **Conditions** — Hypertensive heart disease (severity moderate) · Diastolic dysfunction (grade ii)
- **Hallmarks** — LV ejection fraction 0.5–0.72; aortic systolic pressure 135–185 mmHg; mean LA pressure 14–28 mmHg; E/e′ (e′ estimated from τ) 13–30; LV end-diastolic pressure 16–34 mmHg

### Acute anterior MI

Acute transmural infarction from a proximal LAD occlusion: the anterior wall, septum and apex stop contracting; EF falls and LV filling pressure rises.

- **Conditions** — Myocardial infarction
- **Hallmarks** — LV ejection fraction 0.28–0.44; LV end-diastolic pressure 12–28 mmHg; aortic systolic pressure 80–112 mmHg

### Takotsubo syndrome

Stress cardiomyopathy with typical apical ballooning and a hypercontractile base.

- **Conditions** — Takotsubo syndrome
- **Hallmarks** — LV ejection fraction 0.25–0.45

### Obstructive HCM

Asymmetric septal hypertrophy (22 mm) with systolic anterior motion of the mitral leaflet: a dynamic outflow gradient and posteriorly directed mitral regurgitation in a stiff, hypercontractile LV.

- **Conditions** — Hypertrophic cardiomyopathy
- **Hallmarks** — peak LV–aortic gradient (valve + outflow tract) 30–110 mmHg; LV ejection fraction 0.62–0.85; mitral regurgitant fraction 0.05–0.4

### Chagas cardiomyopathy

Chronic Chagas heart disease: apical aneurysm, basal inferolateral hypokinesis and RBBB.

- **Conditions** — Chagas cardiomyopathy
- **Hallmarks** — LV ejection fraction 0.4–0.56; QRS duration 115–160 ms

### Peripartum cardiomyopathy

LV systolic failure late in pregnancy or after delivery, on an expanded blood volume.

- **Conditions** — Peripartum cardiomyopathy
- **Hallmarks** — LV ejection fraction 0.22–0.4; LV end-diastolic volume 180–270 mL

### Massive pulmonary embolism

Clot suddenly blocks most of the pulmonary tree: an acutely dilated, failing RV (McConnell's sign), the septum pushed into an underfilled LV, hypotension with reflex tachycardia, and hypoxaemia.

- **Conditions** — Acute pulmonary embolism (burden massive)
- **Hallmarks** — aortic systolic pressure 55–100 mmHg; heart rate 95–160 bpm; saO2 82–94; RV systolic pressure 35–60 mmHg; septalShiftSys -20–-1

### Cardiac tamponade

An acute pericardial effusion under pressure: equalised diastolic pressures, small ventricles, pulsus paradoxus, tachycardia and a swinging heart.

- **Conditions** — Pericardial effusion / tamponade (kind tamponade)
- **Hallmarks** — pericardialPressure 4–20; pulsusParadoxus 12–60; diastolicPressureSpread 0–9; heart rate 74–130 bpm

### Constrictive pericarditis

A thick, stiff pericardium: raised and equalised filling pressures, abrupt early filling, Kussmaul's sign and respiratory variation in mitral inflow.

- **Conditions** — Constrictive pericarditis
- **Hallmarks** — mean RA pressure 9–22 mmHg; raInspiratoryChange 0.05–3; E-wave deceleration time 80–165 ms

### Eisenmenger VSD

A large VSD left unrepaired: years of pulmonary overcirculation have driven the pulmonary resistance above the systemic, so the shunt has reversed — RV pressure equals LV pressure and deoxygenated blood crosses into the aorta (cyanosis).

- **Conditions** — Ventricular septal defect (size large) · Pulmonary arterial hypertension (severity severe)
- **Hallmarks** — saO2 65–90; Qp:Qs 0.3–0.95; RV systolic pressure 85–150 mmHg; mean PA pressure 60–130 mmHg

### Large secundum ASD

A large atrial septal defect in an adult: a big left-to-right shunt, a dilated volume-loaded RV and diastolic septal flattening.

- **Conditions** — Atrial septal defect (size large)
- **Hallmarks** — Qp:Qs 1.9–3.6; RV end-diastolic volume 200–380 mL; septalShiftDia -15–-0.5

### Tetralogy of Fallot (unrepaired)

VSD, RV outflow obstruction, overriding aorta and RVH: systemic RV pressure and right-to-left shunting — cyanosis.

- **Conditions** — Tetralogy of Fallot
- **Hallmarks** — saO2 55–85; RV systolic pressure 85–150 mmHg

### Septic shock

Vasodilatory shock: collapsed vascular resistance and venous tone, capillary leak and septic cardiomyopathy — hypotension despite a maximal reflex response.

- **Conditions** — Sepsis (severity shock)
- **Hallmarks** — mean aortic pressure 40–66 mmHg; heart rate 110–170 bpm; svr 3–11

### Endurance athlete

Balanced enlargement of all four chambers, mild wall thickening, resting bradycardia and a large stroke volume with normal function.

- **Conditions** — Athlete's heart (level elite)
- **Hallmarks** — heart rate 40–56 bpm; LV stroke volume 95–150 mL; LV ejection fraction 0.5–0.65

### Healthy older adult

A healthy 78-year-old: stiff arteries (isolated systolic hypertension, wide pulse pressure), slower relaxation with E/A below 1, and a thicker septum.

- **Conditions** — Age (years 78)
- **Hallmarks** — pulse pressure 55–95 mmHg; mitral E/A 0.55–1.2; aortic systolic pressure 128–170 mmHg
