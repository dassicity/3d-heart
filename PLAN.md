# 3D heart simulator — plan

A browser app: a beating 3D heart plus a panel of **variabilities** (conditions
and physiological settings). Switch one on — "Aortic stenosis: severe" — and the
heart's anatomy, motion, pressures, flows and colours change the way that
condition changes a real heart. Conditions combine, and their interactions come
out of the physiology instead of being scripted.

How to derive each variability from patient data is deliberately out of scope
for now. Every variability carries a `source` field — `simulated` today,
`data-driven` later — which is the socket the data plugs into without touching
the engine.

Task tracking: [tasks.md](tasks.md). Stage 2 atlas findings: [FINDINGS.md](FINDINGS.md).

---

## Decisions (2026-09-27)

1. **Geometry base: the verified UK Biobank biventricular atlas**, with atria,
   great vessels, leaflets, pericardium and coronaries attached procedurally at
   the atlas's real labelled valve annuli. Fast, reuses verified code, and the
   ventricles are real anatomy with real ED→ES motion. The Rodero four-chamber
   mesh (CC-BY) remains the upgrade path if schematic atria prove inadequate.
2. **Order: valves first** (M2), because the cohort is rheumatic.
3. **UI design language: LightScope App, light only** (2026-09-28). Flat white
   surfaces, navy ink ladder, hairline borders, 16 px cards, blue for focus and
   interactive state, pink reserved for the one primary action per screen, no
   dark mode, no gradients. Heart region colours are data encoding: brand blue
   `#2563EB` as slot 1 plus `#EB6834` and `#1BAF7A`, validated all-pairs on the
   white render frame; valve names are direct labels (required relief for the
   aqua's sub-3:1 contrast). **Typeface: Red Hat Text 400/700,
   with Red Hat Display 700 at 20 px and up** (2026-12-14, on the user's
   go-ahead, to clear the app for hosting), bundled in `web/public/fonts` under
   the SIL OFL 1.1. It replaced Product Sans, which the LightScope handoff
   (`source/tokens/fonts.css`) calls proprietary and deprecated; don't
   reintroduce it.
4. **Earlier Stage 2 flags.** AF becomes a toggle with a synthetic irregular-RR
   generator; an RR-interval array stays an input so real sequences can be fed
   later. Ejection time becomes a simulation *output*, not a required input.
   EF-is-not-independent-evidence is parked until patient fitting.

---

## Architecture

```
VARIABILITIES   toggles, severities, sliders (~150, grouped)
     │  each one = rules: severity → parameter changes
     │                    chronicity → remodelling (dilation, hypertrophy)
     ▼
PARAMETERS      ~100 physiological knobs, each also directly editable
     │
     ├──► RHYTHM ENGINE    RR sequence, activation time per wall segment
     ├──► 0-D CIRCULATION  4 chambers · 4 valves · systemic + pulmonary
     │                     circulation · pericardium · shunts
     └──► GEOMETRY         atlas ventricles + attached atria/vessels/leaflets,
                           remodelling fields, per-frame motion
                 │
                 ▼  pressures, volumes, flows, activation — every millisecond
RENDERER (three.js)
     beating mesh · pressure/velocity/activation colour maps · moving leaflets
     · flow jets · echo-style cut planes · live ECG, Wiggers diagram, PV loop
```

The circulation is a 0-D lumped model — a set of ODEs, cheap enough to run live
in the browser. No CFD or FEM anywhere.

### How one variability works — "AS = yes, severe, chronic"

1. **Parameters:** aortic valve orifice → 0.8 cm². Chronic remodelling: LV walls
   thicken ~35 % (concentric hypertrophy), relaxation slows, LV stiffens.
2. **Simulation — emerges, not scripted:** LV systolic ~175 mmHg against aortic
   ~120, mean gradient ~45 mmHg, jet ~4.3 m/s, slow-rising aortic pulse, longer
   ejection, raised LV filling pressure.
3. **You see:** thick LV walls, leaflets that barely open, a narrow
   high-velocity jet into the aorta, the LV hot on the pressure map, a tall
   narrow PV loop.
4. **Interactions for free:** add AF → CO drops sharply (stiff LV loses the
   atrial kick). Raise HR → filling suffers. Drop contractility → low-flow
   low-gradient AS.

Every variability is one definition file following this pattern, plus a
**hallmark test** (e.g. severe AS must give mean gradient 40–80 mmHg, Vmax
4–5.5 m/s). Those tests keep the simulation honest as conditions multiply.

### Geometry

- **Ventricles:** UK Biobank atlas (630 healthy subjects, 5810 vertices/phase,
  ED + ES in correspondence). Its first 10 population shape modes become
  sliders.
- **Attached procedurally at the real labelled annuli:** LA (appendage, 4
  pulmonary-vein stubs) at the mitral annulus; RA (appendage, SVC/IVC) at the
  tricuspid; aortic root + ascending aorta + arch at the aortic; PA trunk +
  branches at the pulmonic. Plus animated parametric leaflets on all four
  valves, a pericardial sac, and coronary arteries over the epicardium.
- **Motion:** the atlas's own ED→ES displacement per vertex, scaled each frame
  so mesh volume matches simulated volume. Weighting that displacement per AHA
  segment gives hypokinesis (0.5), akinesis (0) and dyskinesis (<0).

### Stack and layout

Vite + TypeScript + three.js; control panel generated from the variability
registry (lil-gui, restyled to LightScope); uPlot for live charts; vitest for
hallmark tests. Run with `npm run dev` in `web/` (or the `heart-sim` launch
config); `npm test` runs the cross-language atlas checks. The existing Python
(`src/`) only exports the atlas to a compact browser file.

```
3d-heart/
  PLAN.md · tasks.md · VARIABILITIES.md (generated from the registry)
  src/                        Stage 2 Python: atlas.py, landmarks.py, render.py
  prep/export_atlas.py        atlas → web/public/atlas/*.bin + *.json
  web/src/sim/                circulation, valves, rhythm, pericardium, shunts
  web/src/variabilities/      one file per group + compose + remodel
  web/src/geometry/           atlas loader, attached parts, deformation, motion
  web/src/render/             materials, colour maps, jets, leaflets, cut planes
  web/src/ui/                 generated panel, charts, presets
  web/tests/                  hallmark tests
```

### Milestones

| # | Build | You see |
|---|---|---|
| M0 | Atlas export + app scaffold | Static mean heart in the browser, orbit/zoom, coloured by surface |
| M1 | Closed-loop healthy circulation, volume-driven motion, attached atria/vessels | Healthy four-chamber heart beating, HR slider, live Wiggers + PV loop; BP ~120/80, EF ~60 %, CO ~5 L/min |
| M2 | Variability framework + **all valve lesions** | AS/AR/MS/MR/TS/TR/PS/PR with severity + acute/chronic, moving leaflets, jets, pressure colours |
| M3 | Rhythm & conduction | AF, flutter, ectopy, AV blocks, BBB, pacing; activation wave on the mesh; synthetic ECG strip |
| M4 | Myocardium | Shape-mode sliders, 17-segment wall motion, ischaemia/MI, cardiomyopathies, HCM with LVOT obstruction |
| M5 | Right heart, pericardium, shunts, whole body | PH/PE with septal D-shape, tamponade/constriction, ASD/VSD/PDA with SaO₂, exercise/posture/breathing/drugs |
| M6 | Echo views + presets | PLAX/PSAX/A4C cut planes, virtual echo measurements matching the SR fields, RHD preset |
| M7 | Verification against patient 000034 | No patient in the app; `npm run verify` → VERIFICATION.md: his record against the simulated readings (input / calibration / held-out check), and the atlas extrapolation test (‖b‖) |
| M8 | Explain mode | Switch on (or open) a condition: its site pulses on the heart in every colour mode and view, the parts it affects light up, the rest fades; an Explain card says what happens, why, and what changed in this simulation |
| M9 | Cohort validation | `npm run verify:cohort` → COHORT.md: the unchanged simulator, built from each of 529 workbook participants' records, against their measurements; and the atlas test across the cohort (healthy participants as the control) |
| M10 | Guided tour and measurement explain | First open: a welcome card offers a quick (6-step) or full (17-step) tour, replayed from a Tour button. Click any vitals tile or echo row: the card explains it and the heart lights where it is and what it does. Set a value (EF 35 %, BP 150/95): the simulator finds the setting that gives it, adds it as a condition labelled "set to match", and keeps values set earlier holding |

M6's virtual echo measurements are the bridge to patient data: the simulator
reports the same numbers the echo reports contain, so fitting it to a patient
becomes a matching problem.

---

## The variabilities

No mark = changes the simulated physiology *and* shows on the beating heart.
**◐** = approximated (right direction and size, simplified mechanism).
**○** = visual cue only.

### 1. Rate, rhythm & conduction
| Variability | Control | Effect |
|---|---|---|
| Heart rate | 30–220 bpm | Diastole shortens far more than systole |
| HRV | SDNN 0–200 ms | Beat-to-beat RR scatter |
| Respiratory sinus arrhythmia | amplitude, breath rate | RR speeds/slows with breathing |
| Sinus pause / arrest | frequency, length | Long diastoles, bigger next beat |
| Sick sinus (tachy-brady) | on | Alternating fast runs and pauses |
| PACs | burden %, coupling | Early atrial beat, less filling |
| PVCs | burden, origin (RVOT/LV/apex), bigeminy/trigeminy/couplets | Contraction spreads from origin, weak beat, compensatory pause, stronger next beat |
| Atrial fibrillation | ventricular rate, irregularity | No atrial contraction, quivering atrial walls, irregular RR, SV varies beat to beat |
| Atrial flutter | atrial rate, 2:1–4:1 / variable | Fast regular atrial motion, fixed ventricular ratio |
| SVT (AVNRT/AVRT) | rate | Atria contract against closed valves |
| Junctional rhythm | rate | Atrial kick lost or reversed |
| Ventricular tachycardia | rate, origin | Dyssynchronous contraction, CO collapses at high rates |
| Ventricular fibrillation ◐ | on | Chaotic wall shimmer, no ejection |
| 1st-degree AV block | PR 120–400 ms | Mistimed atrial kick, E/A fusion, diastolic MR |
| 2nd-degree Mobitz I / II | ratio | Progressive PR lengthening / dropped beats |
| Complete heart block | escape rate, site | AV dissociation, random cannon waves |
| LBBB | QRS width | Septal flash, late lateral wall, lower EF, functional MR |
| RBBB | on | Late RV contraction |
| Fascicular block | anterior / posterior | Small regional delay |
| WPW pre-excitation ◐ | pathway site | One basal region contracts early |
| RV pacing | rate | LBBB-like dyssynchrony from the apex |
| CRT | AV delay, VV delay | Resynchronisation |
| Long QT ◐ | QTc | Longer contraction, delayed relaxation |
| Conduction velocity | scale | Speed of the activation wave |
| Electromechanical delay | ms | Lag between activation and contraction |

### 2. Whole-body & autonomic state
| Variability | Control | Effect |
|---|---|---|
| Sympathetic tone | slider | HR, contractility, faster relaxation, vascular tone |
| Vagal tone | slider | HR, slower AV conduction |
| Exercise | rest → max | HR, contractility, venous return ↑; SVR ↓ |
| Posture | supine ↔ standing | Venous pooling, preload ↓ |
| Breathing | rate, depth | Intrathoracic pressure swings shift RV vs LV filling |
| Mechanical ventilation / PEEP | cmH₂O | Preload ↓, RV afterload ↑ |
| Valsalva ◐ | trigger | Four-phase BP/HR response |
| Blood volume | hypo ↔ hyper | Filling pressures, SV |
| Anaemia ◐ | Hb | High-output state |
| Pregnancy | trimester | Volume, HR, CO ↑; SVR ↓ |
| Thyrotoxicosis | severity | High output, tachycardia |
| Sepsis / vasodilatory shock | severity | SVR collapse |
| AV fistula | flow | High-output load |
| Fever ◐ | °C | HR |
| Age | years | Stiffer arteries, slower relaxation, thicker septum |
| Sex, height, weight | — | Chambers scaled to body surface area |
| Athlete's heart | on | Balanced dilation, mild LVH, bradycardia, large SV |
| Drugs ◐ | β-blocker, inotrope, vasodilator, vasopressor, diuretic, CCB, digoxin — dose | Each maps to parameter shifts |

### 3. Left ventricle — function
| Variability | Control | Effect |
|---|---|---|
| Contractility | Ees | EF, SV, pressure rise |
| Diastolic stiffness | EDPVR | Filling pressures |
| Active relaxation | τ | IVRT, filling pattern; diastolic dysfunction grades I–III |
| Longitudinal vs radial shortening | ratio | Base descent (MAPSE) vs wall thickening |
| Twist / untwist ◐ | degrees | Wringing motion |
| Frank–Starling gain | slider | How strongly SV follows preload |
| Force–frequency (Bowditch) | slider | Contractility vs HR; blunted in heart failure |
| Post-extrasystolic potentiation | slider | Stronger beat after a pause |
| Anrep effect ◐ | slider | Slow contractility response to afterload |
| Regional wall motion | 17 segments: normal / hypo / akinetic / dyskinetic / hyper | Local motion |
| Ischaemia by territory | LAD / LCx / RCA, severity | That territory's segments hypokinetic |
| Myocardial infarction | territory, transmurality, acute / healed | Akinesis; healed = thin scarred wall |
| LV aneurysm | site, size | Thin wall bulging outward in systole |
| LV thrombus ○ | size | Mass in an akinetic apex |
| Takotsubo | on | Apical ballooning, hyperkinetic base |
| Papillary muscle dysfunction / rupture | mild → rupture | Acute MR |
| Post-MI VSD | size | Left-to-right shunt |
| Free-wall rupture | on | Acute tamponade |

### 4. Ventricular structure & cardiomyopathies
| Variability | Control | Effect |
|---|---|---|
| Population shape modes | atlas PC1–PC10, ±3 SD | Real UK Biobank variation (size, sphericity, …) |
| LV dilation | EDV | Cavity size |
| Septal thickness | mm | IVS |
| Posterior wall thickness | mm | PW |
| Concentric vs eccentric remodelling | relative wall thickness | Thick-small vs thin-large |
| Sphericity | index | Rounder LV |
| Hypertensive heart | severity | Concentric LVH + stiffness |
| HCM — septal | thickness, LVOT obstruction on/off | Asymmetric septum, SAM, dynamic LVOT gradient rising with inotropes / low preload |
| HCM — apical / mid-ventricular | on | Spade-shaped LV / mid-cavity obstruction |
| Dilated cardiomyopathy | severity | Large, spherical, weak LV; functional MR |
| Restrictive / amyloid | severity | Thick stiff walls, small cavity, big atria |
| LV non-compaction ○ | on | Trabeculated inner surface |
| ARVC | severity | RV dilation, regional RV bulges, weak RV |
| Myocarditis | global / regional | Dysfunction, wall oedema |
| Peripartum cardiomyopathy | on | DCM pattern |
| Chagas ◐ | on | Apical aneurysm |
| Diffuse fibrosis ◐ | extent | Stiffer, weaker |

### 5. Right ventricle & pulmonary circulation
| Variability | Control | Effect |
|---|---|---|
| RV size, wall thickness | — | Dilation / RVH |
| RV contractility | TAPSE / FAC | RV output |
| RV stiffness | — | RV filling |
| Pulmonary vascular resistance | Wood units | Pulmonary hypertension, RVSP |
| Pulmonary artery compliance | — | PA pulse pressure |
| PAH (pre-capillary) | severity | RVH, D-shaped septum, RA dilation |
| Acute PE | clot burden | Sudden PVR rise, RV dilation, McConnell sign, septal shift |
| Cor pulmonale | severity | Chronic RV pressure overload |
| RV infarction | extent | Weak RV, low LV filling |

Post-capillary PH is not a switch — it **emerges** when left-sided pressures
rise (MS, LV failure). So does septal flattening: in systole under pressure
overload, in diastole under volume overload.

### 6. Atria
| Variability | Control | Effect |
|---|---|---|
| LA / RA size | diameter or volume | Dilation |
| Atrial contractility | booster | Atrial kick (A-wave) |
| Atrial compliance | reservoir | LA pressure swings |
| Atrial fibrosis ◐ | extent | Stiffer, weaker atria |
| Post-cardioversion stunning | on | Sinus rhythm, no atrial contraction |
| LA appendage thrombus ○ | size | Mass in appendage |
| LA myxoma ◐ | size | Prolapses into the mitral valve in diastole, obstructs like MS |
| Interatrial septal aneurysm ○ | size | Septum swinging between atria |

### 7. Valves
Stenosis: Bernoulli orifice with inertance. Regurgitation: back-flow orifice.
The **acute/chronic** switch decides whether remodelling applies: AS →
concentric LVH; AR → large, eccentrically hypertrophied LV; MR → LA + LV
dilation; MS → LA dilation and PH; TR → RA + RV dilation.

| Variability | Control | Effect |
|---|---|---|
| Aortic stenosis | orifice area, calcification | Gradient, jet, LVH (chronic) |
| Bicuspid aortic valve ◐ | on, raphe | Two-leaflet opening, eccentric jet |
| Sub/supravalvular AS ◐ | level, severity | Obstruction below / above the valve |
| Aortic regurgitation | regurgitant orifice, acute / chronic | Diastolic backflow, wide pulse pressure |
| Mitral stenosis | orifice area, rheumatic morphology | Doming "hockey-stick" leaflets, LA pressure ↑, gradient rises steeply with HR |
| MR — primary | prolapse / flail by scallop (A1–P3) | Eccentric jet, directed away from the diseased leaflet |
| MR — secondary | annular dilation, tethering | Central jet, varies with LV size |
| Mitral prolapse (Barlow) ◐ | extent | Billowing leaflets, late-systolic MR |
| Mitral annular calcification ◐ | extent | Stiff annulus, mild MS |
| Tricuspid stenosis | orifice area | RA pressure ↑ |
| Tricuspid regurgitation | primary / functional, severity | Systolic RA / hepatic backflow |
| Pulmonary stenosis | orifice area | RVH |
| Pulmonary regurgitation | severity | RV volume load |
| Prosthetic valve ◐ | mechanical / bio, size mismatch, paravalvular leak, thrombosis | Per-type opening and leaks |
| Endocarditis ◐ | vegetation site / size | Mass on leaflet + regurgitation |
| Leaflet thickening / stiffness | extent | Slower opening / closing |
| Chordal rupture ◐ | site | Flail segment |

Multi-valve disease is several switches on at once — which is how the RHD
preset works.

### 8. Aorta & vessels
| Variability | Control | Effect |
|---|---|---|
| Systemic vascular resistance | slider | Hypertension / vasodilation |
| Aortic stiffness | compliance | Pulse pressure, systolic peak |
| Wave reflection ◐ | augmentation | Late systolic peak |
| Aortic root dilation / Marfan | diameter | Root enlarges → AR |
| Coarctation ◐ | severity | Upper-body hypertension, LVH |
| Aortic dissection ◐ | extent | Intimal flap ± AR |
| Venous capacitance | slider | Preload reserve |

### 9. Congenital & shunts
Shunt flow follows the pressure difference every millisecond, so direction and
size are emergent. An oxygen-mixing model gives Qp:Qs and arterial saturation,
shown as colour.

| Variability | Control | Effect |
|---|---|---|
| ASD | type, size | L→R shunt, RA/RV dilation |
| PFO | size | Opens R→L when RA pressure > LA |
| VSD | site, size | Shunt, LV volume load, PA pressure ↑ |
| PDA | size | Aorto-pulmonary shunt, LA/LV volume load |
| Eisenmenger | — | Emerges: shunt reverses once PVR > SVR; cyanosis |
| Tetralogy of Fallot ◐ | preset | VSD + RVOT obstruction + overriding aorta + RVH |
| Ebstein anomaly ◐ | displacement | Low tricuspid, atrialised RV, TR |
| Dextrocardia ○ | on | Mirror image |

### 10. Pericardium
| Variability | Control | Effect |
|---|---|---|
| Effusion | volume | Fluid layer, swinging heart |
| Tamponade | pericardial pressure | RA/RV diastolic collapse, pulsus paradoxus |
| Constrictive pericarditis | stiffness | Septal bounce, equalised diastolic pressures, Kussmaul sign |
| Pericardial thickness ○ | mm | Visual thickening |

### 11. Coronaries & perfusion ◐
| Variability | Control | Effect |
|---|---|---|
| Stenosis per vessel (LAD, LCx, RCA + branches) | % | Territory perfusion → wall motion, worse with exercise |
| Dominance | right / left / co | Which vessel feeds the inferior wall |
| Microvascular dysfunction | CFR | Diffuse ischaemia under stress |
| Supply–demand ischaemia | — | Emerges: e.g. AS + tachycardia → subendocardial ischaemia |

### 12. Tissue & micro-level
In a lumped model, most of these map onto the same few knobs (contractility,
relaxation, stiffness). They show their effect, but the model cannot tell two
mechanisms apart if they act through the same knob.

| Variability | Acts through |
|---|---|
| Fibre helix angle ◐ | twist |
| Calcium transient amplitude / duration ◐ | contractility / relaxation |
| Sarcomere length–tension ◐ | Frank–Starling gain |
| Titin / collagen stiffness ◐ | diastolic stiffness |
| Action potential duration, refractoriness ◐ | contraction duration, ectopy timing |
| Leaflet stiffness & inertia | valve opening / closing speed, click timing |
| Blood inertance | flow acceleration, E-wave shape |
| Elastic recoil / diastolic suction ◐ | early filling |
| Heart axis in the chest ○ | orientation |
| Epicardial fat ○ | visual layer |

### Presets
One click, all editable afterwards: healthy adult · athlete · elderly ·
hypertensive heart · HFrEF · HFpEF · **rheumatic heart disease** (MS + MR + AR +
TR, AF, LA dilation, PH) · severe AS · acute anterior MI ·
massive PE · tamponade.

### Live outputs (computed, not set)
Pressures and volumes in every chamber, EF, SV, CO, valve gradients and
velocities, regurgitant volume / fraction, E/A, E/e′, deceleration time, IVRT,
RVSP, LA pressure, Qp:Qs, SaO₂, myocardial work, and virtual echo measurements
(LVIDd, LVIDs, IVSd, PWTd, LA AP diameter, aortic root).

---

## Limits

- Reproduces the **textbook physiology** of each condition on a template heart.
  A simulator, not a patient model — everything is labelled "simulated" until
  real data drives it.
- Topology-heavy congenital lesions (ToF, Ebstein) are approximations. The
  ventricles are real anatomy; atria, vessels and leaflets are parametric.
- Patient data is for verification, not presets: patient 000034 is checked in
  M7 (VERIFICATION.md), including the Stage 2 extrapolation test (‖b‖ = 8 SD:
  far outside the atlas). The mode sweep was done in M4.
- Atlas licence: topology is Apache-2.0 (biv-me). The Cardiac Atlas Project
  states no licence for `UKBRVLV.h5` (checked 2026-12-14): get their written
  permission before public hosting or publishing any rendered figure. Findings
  and a request to send: [HOSTING.md](HOSTING.md).
