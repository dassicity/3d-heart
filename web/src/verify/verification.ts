/**
 * The whole verification of one patient, and its report (VERIFICATION.md):
 *
 *  1. From the record: the scenario built by the rules alone, nothing tuned.
 *  2. Calibrated: measured anatomy drawn at its size, and a few physiological
 *     settings solved to named measurements (calibrate.ts).
 *  3. The atlas extrapolation test (shapeFit.ts).
 *
 * `npm run verify` re-solves the calibration and writes the report; the test
 * rebuilds the report from the stored calibration and checks it is current.
 */
import { ANATOMY_KNOBS, MS_KNOBS, calibrate, tunedSettings, type Calibration, type Knob } from "./calibrate";
import { compare, notCompared, type CheckRow } from "./checks";
import { patientScenario, type PatientScenario, type TemplateReadings } from "./patientScenario";
import { num, provenance, type PatientRecord } from "./record";
import { FIT_DIMENSIONS, FIT_MODES, fitShape, placeInPopulation, type Dimensions, type Population, type ShapeFit } from "./shapeFit";
import { loadAtlas, scenarioOf, simulate } from "./simulate";

export const KNOBS: readonly Knob[] = [...ANATOMY_KNOBS, ...MS_KNOBS];

export interface ScenarioResult {
  scenario: PatientScenario;
  rows: CheckRow[];
}

export interface Verification {
  record: PatientRecord;
  template: TemplateReadings;
  rules: ScenarioResult;
  calibrated: ScenarioResult;
  calibration: Calibration;
  shape: { target: Dimensions; free: ShapeFit; prior: ShapeFit; all: ShapeFit; population: Population };
}

export function templateReadings(): TemplateReadings {
  const h = simulate(scenarioOf({})).values;
  return { ivsd: h.ivsd, pwtd: h.pwtd, aorticRoot: h.aorticRoot };
}

function run(record: PatientRecord, scenario: PatientScenario): ScenarioResult {
  return { scenario, rows: compare(record, scenario.notes, simulate(scenarioOf(scenario.conditions)).values) };
}

/**
 * @param stored  solved values from a previous run: `solve` false uses them as they are
 *                (the test), true starts the solver from them (`npm run verify`).
 */
export function verify(record: PatientRecord, stored: Record<string, number> | undefined, solve: boolean): Verification {
  const template = templateReadings();
  const rules = patientScenario(record, template);
  const start = KNOBS.map((k) => stored?.[k.fields[0]] ?? k.start);
  const calibration = solve ? calibrate(record, template, KNOBS, start) : { values: Object.fromEntries(KNOBS.map((k, i) => [k.fields[0], start[i]])), residuals: [], iterations: 0 };
  const values = KNOBS.map((k) => calibration.values[k.fields[0]]);
  const calibrated = patientScenario(record, template, tunedSettings(KNOBS, values));

  const { atlas, measurer } = loadAtlas();
  const target = Object.fromEntries(FIT_DIMENSIONS.map((d) => [d.id, num(record, d.id) ?? NaN])) as Dimensions;
  return {
    record,
    template,
    rules: run(record, rules),
    calibrated: run(record, calibrated),
    calibration,
    shape: {
      target,
      free: fitShape(atlas, measurer, target, false),
      prior: fitShape(atlas, measurer, target, true),
      all: fitShape(atlas, measurer, target, false, atlas.nModes),
      population: placeInPopulation(atlas, measurer, target),
    },
  };
}

// ——— report ———

const fmt = (x: number | undefined, digits: number) => (x === undefined || !Number.isFinite(x) ? "–" : x.toFixed(digits));
const TAG: Record<CheckRow["role"], string> = { input: "input", calibration: "calibrated", derived: "derived", check: "" };

function cell(r: CheckRow): string {
  const v = fmt(r.simulated, r.spec.digits);
  if (r.role === "check") return `${v} ${r.pass ? "✓" : "**✗**"}`;
  return `${v} · ${TAG[r.role]}`;
}

function tolerance(r: CheckRow): string {
  const t = r.spec.tol;
  if (t.range) return `${t.range[0]}–${t.range[1]}${r.spec.unit ? ` ${r.spec.unit}` : ""}`;
  if (t.abs !== undefined) return `±${t.abs}${r.spec.unit ? ` ${r.spec.unit}` : ""}`;
  return `±${Math.round((t.rel ?? 0) * 100)} %`;
}

const counted = (rows: readonly CheckRow[]) => rows.filter((r) => r.role === "check");
const tally = (rows: readonly CheckRow[]) => `${counted(rows).filter((r) => r.pass).length} of ${counted(rows).length}`;
const failing = (rows: readonly CheckRow[]) => counted(rows).filter((r) => !r.pass).map((r) => r.spec.label);

/** Expected ‖b‖ over k modes for a shape drawn from the atlas itself (a chi distribution). */
function chi(k: number): { mean: number; p95: number } {
  // Mean of chi(k) and its 95th percentile by the Wilson–Hilferty cube-root approximation.
  const mean = Math.SQRT2 * Math.exp(lgamma((k + 1) / 2) - lgamma(k / 2));
  const z = 1.6449, a = 2 / (9 * k);
  return { mean, p95: Math.sqrt(k * (1 - a + z * Math.sqrt(a)) ** 3) };
}
function lgamma(x: number): number {
  // Stirling series; accurate to ~1e-8 for x ≥ 0.5 after shifting.
  let s = 0;
  while (x < 7) s -= Math.log(x++);
  return s + (x - 0.5) * Math.log(x) - x + 0.5 * Math.log(2 * Math.PI) + 1 / (12 * x) - 1 / (360 * x ** 3);
}

export function renderReport(v: Verification): string {
  const r = v.record;
  const out: string[] = [];
  const line = (s = "") => out.push(s);
  const { free, prior, all, population: pop } = v.shape;
  const expected = chi(FIT_MODES);

  line(`# Verification against patient ${r.id}`);
  line();
  line("*Generated by `npm run verify` from `patients/" + r.id + ".json` (written by `prep/extract_patient.py`). Do not edit by hand; interpretation is in FINDINGS.md (M7).*");
  line();
  line("The simulator is checked against the one patient whose data is on this machine. His record is read from the source files. His scenario is built from it by stated rules, and each simulated reading is compared with his measured one, taken the same way (the virtual echo: M-mode at the leaflet tips, Doppler from the flows).");
  line();
  line("## Summary");
  line();
  line(`- **From the record alone** (rules, nothing tuned): ${tally(v.rules.rows)} held-out checks within tolerance. Outside: ${failing(v.rules.rows).join(", ") || "none"}.`);
  const tunedNames = v.calibrated.scenario.notes.filter((n) => n.basis === "tuned").map((n) => n.condition.replace(/-/g, " "));
  line(`- **Calibrated** (${tunedNames.join(", ")} tuned; walls, root and LA drawn at their measured sizes): ${tally(v.calibrated.rows)} held-out checks within tolerance. Outside: ${failing(v.calibrated.rows).join(", ") || "none"}.`);
  const far = free.norm > expected.p95;
  line(`- **Atlas extrapolation test:** reproducing his LV dimensions needs ‖b‖ = ${free.norm.toFixed(1)} SD over the first ${FIT_MODES} modes (${all.norm.toFixed(1)} SD with all ${all.b.length} free); a shape drawn from the atlas itself has ‖b‖ ≈ ${expected.mean.toFixed(1)} (95 % below ${expected.p95.toFixed(1)}). ${far ? "**He lies far outside the atlas: morphing the template to his LV is extrapolation.**" : "He lies within the atlas."}`);
  line();

  line("## The record");
  line();
  for (const [k, s] of Object.entries(r.sources)) line(`- **${k}**: ${s}`);
  line();

  const fromKnob = (n: PatientScenario["notes"][number]) => KNOBS.find((k) => k.condition === n.condition && k.why === n.why);
  const settings = (title: string, s: PatientScenario, solvedOnly: boolean) => {
    line(`### ${title}`);
    line();
    line("| condition | setting | basis | from the record |");
    line("|---|---|---|---|");
    for (const n of s.notes) {
      const knob = fromKnob(n);
      if (solvedOnly && !knob) continue;
      const outside = knob ? panelNote(knob, v.calibration.values[knob.fields[0]]) : "";
      line(`| ${n.condition} | ${n.setting}${outside} | ${n.basis} | ${n.why}${n.fields.length ? ` (${n.fields.join(", ")})` : ""} |`);
    }
    line();
  };
  line("## How his scenario is built");
  line();
  line("Basis: **data**, read from a field by a stated rule (or drawn at a measured size); **assumed**, not in the record; **tuned**, solved so that one named measurement matches, which then stops being a check.");
  line();
  settings("From the record (rules)", v.rules.scenario, false);
  settings("Calibration: solved settings added to the rules", v.calibrated.scenario, true);

  line("## Comparison");
  line();
  line("Simulated readings: **✓/✗** a held-out check within / outside tolerance. *input*: a setting was read from this measurement. *calibrated*: a setting was solved to it. *derived*: computed from other readings (not counted). Tolerances are about a repeat-measurement difference.");
  line();
  let group = "";
  for (let i = 0; i < v.rules.rows.length; i++) {
    const a = v.rules.rows[i], b = v.calibrated.rows[i];
    if (a.spec.group !== group) {
      group = a.spec.group;
      line(`### ${group}`);
      line();
      line("| measurement | measured | from the record | calibrated | tolerance | source · note |");
      line("|---|---|---|---|---|---|");
    }
    const measured = a.measuredText ?? `${fmt(a.measured, a.spec.digits)}${a.spec.unit ? ` ${a.spec.unit}` : ""}`;
    const source = [...new Set(a.spec.fields.map((f) => provenance(r, f)).filter(Boolean))].join("; ");
    line(`| ${a.spec.label} | ${measured} | ${cell(a)} | ${cell(b)} | ${tolerance(a)} | ${[source, a.spec.note].filter(Boolean).join(" · ")} |`);
    if (i + 1 === v.rules.rows.length || v.rules.rows[i + 1].spec.group !== group) line();
  }

  line("## Atlas extrapolation test (Stage2_Brief §3, task 9)");
  line();
  line(`His four M-mode LV dimensions, against the same dimensions measured on ${pop.n} shapes drawn from the atlas prior (b ~ N(0, 1) on all ${all.b.length} modes), and the shape weights that reproduce them. Free: least squares on the dimensions alone. Prior: with the atlas prior (the most probable atlas shape given his numbers). Weights in SD.`);
  line();
  line(`| dimension | measured | atlas population | z | free fit (${FIT_MODES} modes) | prior fit | all ${all.b.length} modes free |`);
  line("|---|---|---|---|---|---|---|");
  for (const d of FIT_DIMENSIONS) {
    const mis = (f: ShapeFit) => `${f.fitted[d.id].toFixed(1)} (${f.misfit[d.id] >= 0 ? "+" : ""}${f.misfit[d.id].toFixed(1)})`;
    line(`| ${d.label} (mm) | ${v.shape.target[d.id]} | ${pop.mean[d.id].toFixed(1)} ± ${pop.sd[d.id].toFixed(1)} | ${pop.z[d.id] >= 0 ? "+" : ""}${pop.z[d.id].toFixed(1)} | ${mis(free)} | ${mis(prior)} | ${mis(all)} |`);
  }
  line(`| **‖b‖** (SD) | | | | **${free.norm.toFixed(1)}** | ${prior.norm.toFixed(1)} | ${all.norm.toFixed(1)} |`);
  line(`| b | | | | ${free.b.map((x) => x.toFixed(1)).join(", ")} | ${prior.b.map((x) => x.toFixed(1)).join(", ")} | ${all.b.map((x) => x.toFixed(1)).join(", ")} |`);
  line();
  line(`- Distance from the atlas population over all four dimensions (Mahalanobis): **${pop.mahalanobis.toFixed(1)}**; ${pop.beyond === 0 ? `none of the ${pop.n} sampled shapes lies further out` : `${(pop.beyond * 100).toFixed(1)} % of sampled shapes lie further out`}.`);
  line(`- For a shape drawn from the atlas, ‖b‖ over ${FIT_MODES} modes averages ${expected.mean.toFixed(1)} and is below ${expected.p95.toFixed(1)} in 95 % of shapes.`);
  const worst = FIT_DIMENSIONS.reduce((a, d) => (Math.abs(pop.z[d.id]) > Math.abs(pop.z[a.id]) ? d : a));
  line(`- Largest single departure: ${worst.label}, ${pop.z[worst.id] >= 0 ? "+" : ""}${pop.z[worst.id].toFixed(1)} SD from the atlas population.`);
  line(`- With the prior, the fit stays near the atlas (‖b‖ ${prior.norm.toFixed(1)}) and gives up on the dimensions instead: ${FIT_DIMENSIONS.filter((d) => Math.abs(prior.misfit[d.id]) > 2 * d.sd).map((d) => `${d.label} misses by ${Math.abs(prior.misfit[d.id]).toFixed(1)} mm`).join(", ") || "all within twice their measurement SD"}.`);
  line();

  line("## Not compared");
  line();
  line("| field | value | why |");
  line("|---|---|---|");
  for (const n of notCompared(r)) line(`| ${n.field} | ${n.value.replace(/\n/g, " ")} | ${n.why} |`);
  line();
  return out.join("\n");
}

function panelNote(k: Knob, x: number): string {
  return x < k.panel[0] || x > k.panel[1] ? " (beyond the panel's range)" : "";
}
