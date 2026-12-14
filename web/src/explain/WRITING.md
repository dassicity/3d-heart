# Writing explanations (Explain mode)

Each variability (condition or setting in the simulator) has an explanation in
`src/explain/text/<group>.ts`. The Explain card shows it when the condition is
selected, and the heart glows at its `site` and its `affects` parts.
[valves.ts](text/valves.ts) is the reference: match its tone, length and
structure.

## The fields (`src/explain/types.ts`)

- **tagline**: a few lowercase words for the label on the heart ("leaks back in
  diastole"). At most 40 characters.
- **site**: the parts where the condition *is*; these pulse. Use a function
  `(s) => [...]` when the site follows a setting (an infarct's territory, a
  PVC's origin, which atrium). Parts are in `src/explain/parts.ts`.
- **what**: one or two sentences saying what it is, in plain words.
- **how**: the chain of events as short steps. Each step is one idea, in order.
- **affects**: every part it affects, with *what* happens to the part and
  *why*. Use `when: { course: "chronic" }` (or any control and option values)
  for lines that apply only to some settings.
- **watch**: what to look at on screen (see "What the app shows" below).

## Style

- Write for a reader with no medical training, as in `3d-heart/PRIMER.md`.
  Explain each medical term the first time it appears, in a short parenthesis
  or clause: "diastole (when the heart relaxes and fills)".
- Use short sentences and active verbs. Lead with what happens; give the
  reason after.
- Describe textbook physiology, as this model represents it. Read the
  variability's definition (`src/variabilities/*.ts`: its summary, controls,
  effects and hallmarks) so the text matches what the model actually does.
  Don't claim things the model contradicts.
- Use numbers only where they help ("over 4 m/s; normal is about 1 m/s").
- Don't use the word "reconstruction". Avoid hype and filler.
- Use British spelling: haemoglobin, oedema, ischaemia, anaemia.

## Coverage rule (tested)

For every setting case (defaults, each hallmark case, each choice option),
`site` plus the matching `affects` must name, or contain, every part the model
changes for that case. A part containing another counts: `lv` covers its
segments, `septum` and `lvot`; `aorta` covers `aorticRoot` and
`aorticIsthmus`; `lungVessels` covers `pulmonaryArtery` and `pulmonaryVeins`.
You may name more parts than the model changes, when the physiology involves
them. The checker lists the model's parts per case and anything missing:

```bash
npx tsx scripts/explain-check.ts "Rhythm & conduction"
```
```bash
npx vitest run tests/explain.test.ts -t "Rhythm & conduction"
```

The "outside" parts (`bodyArteries`, `veins`, `lungVessels`, `lungs`, `blood`,
`nerves`, `body`, `chest`) appear on the card but are not drawn. When a
condition changes blood volume (`blood`), say why: usually the kidneys
retaining salt and water in a chronic condition.

## What the app shows (for "watch")

- **The 3D heart**, beating. Valve leaflets move; flow jets (particles) show
  flow through valves and shunts. A wall-opacity slider lets you see inside.
- **Colour modes**:
  - *side*: right heart blue, left orange, valves green;
  - *anatomical*;
  - *pressure*: chambers and vessels coloured by their pressure;
  - *activation*: the electrical wave spreading over the ventricles; the atria
    flash, or flicker in AF;
  - *wall motion*: segments coloured normal, hypokinetic, akinetic, dyskinetic
    or hyperkinetic;
  - *oxygen*: blood saturation.
- **Cuts and echo views**: long- and short-axis cut planes, and the echo views
  PLAX, PSAX (four levels), A4C, A2C and A3C as thin slices.
- **Drawn structures**:
  - the pericardium (sac) and effusion layer, epicardial fat;
  - LV and appendage thrombus, myxoma;
  - the septal D-shape, aneurysm bulges, trabeculation;
  - the dissection flap, the coarctation narrowing, shunt jets.
- **Vitals tiles**:
  - always: rhythm, QRS · PR, heart rate, blood pressure, cardiac output, LV
    EF, LV stroke volume, LV EDV/ESV, RVSP, LA pressure, mitral E/A, SaO₂;
  - when relevant: Qp:Qs, pulsus paradoxus, ischaemic LV share, pericardial
    pressure.
- **Charts**:
  - the ECG strip;
  - the pressure chart (LV, aorta, LA);
  - the volume chart (LV, RV, LA);
  - the LV pressure–volume loop.
- **The echo report card**: LVIDd/LVIDs, IVSd/PWTd, relative wall thickness, LV
  mass, EF, LA size and LA/Ao, aortic root, mitral E, A, E/A, DT and PHT, the
  mitral valve area, gradients and velocities, e′ and E/e′, TR velocity and
  gradient, RVSP, TAPSE and MAPSE. Any value can be clicked for its own
  explanation.

Name only things that exist in that list.
