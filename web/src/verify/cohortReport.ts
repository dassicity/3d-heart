/**
 * COHORT.md: the cohort validation's results, aggregated. Built from the
 * stored per-participant results, so the test can rebuild it in an instant.
 */
import { CHECKS } from "./checks";
import { checkOrder, recordFacts, type ParticipantResult } from "./cohort";
import type { PatientRecord } from "./record";
import { FIT_DIMENSIONS } from "./shapeFit";

type Group = ParticipantResult["group"];

const median = (xs: number[]) => quantile(xs, 0.5);
function quantile(xs: number[], q: number): number {
  const s = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (s.length === 0) return NaN;
  const i = (s.length - 1) * q;
  const lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
}

/** Spearman rank correlation (ties share their mean rank). */
export function spearman(x: number[], y: number[]): number {
  const pairs = x.map((v, i) => [v, y[i]]).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
  if (pairs.length < 5) return NaN;
  const rank = (vals: number[]) => {
    const order = vals.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
    const r = new Array<number>(vals.length);
    for (let i = 0; i < order.length; ) {
      let j = i;
      while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++;
      for (let k = i; k <= j; k++) r[order[k][1]] = (i + j) / 2 + 1;
      i = j + 1;
    }
    return r;
  };
  const rx = rank(pairs.map((p) => p[0])), ry = rank(pairs.map((p) => p[1]));
  const n = rx.length, mx = (n + 1) / 2;
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    num += (rx[i] - mx) * (ry[i] - mx);
    dx += (rx[i] - mx) ** 2;
    dy += (ry[i] - mx) ** 2;
  }
  return num / Math.sqrt(dx * dy);
}

/** The 95th percentile of the distance from the centre for k independent standard normals (chi). */
function chi95(k: number): number {
  const z = 1.6449, a = 2 / (9 * k);
  return Math.sqrt(k * (1 - a + z * Math.sqrt(a)) ** 3);
}

const pct = (a: number, b: number) => (b === 0 ? "–" : `${Math.round((100 * a) / b)} %`);
const f = (x: number, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : "–");
const signed = (x: number, d = 1) => (Number.isFinite(x) ? `${x > 0 ? "+" : ""}${x.toFixed(d)}` : "–");
const GROUPS: Group[] = ["healthy", "pathological", "unlabelled"];

interface CheckStats {
  id: string;
  n: number;
  pass: number;
  byGroup: Record<Group, { n: number; pass: number }>;
  errMedian: number;
  errLo: number;
  errHi: number;
  rho: number;
  /** Median error over the tolerance: how systematic the miss is. */
  bias: number;
  /** Participants for whom the model gave no value (e.g. E/A with fused waves). */
  noValue: number;
}

function statsFor(results: readonly ParticipantResult[], id: string, role: "check" | "input"): CheckStats | null {
  const rows = results.flatMap((r) => r.checks.filter((c) => c.id === id && c.role === role).map((c) => ({ ...c, group: r.group })));
  if (rows.length === 0) return null;
  const err = rows.map((c) => c.simulated - c.measured);
  const spec = CHECKS.find((c) => c.id === id)!;
  const tol = spec.tol.abs ?? (spec.tol.rel !== undefined ? spec.tol.rel * median(rows.map((c) => Math.abs(c.measured))) : NaN);
  const byGroup = Object.fromEntries(GROUPS.map((g) => {
    const gr = rows.filter((c) => c.group === g);
    return [g, { n: gr.length, pass: gr.filter((c) => c.pass).length }];
  })) as CheckStats["byGroup"];
  return {
    id,
    n: rows.length,
    pass: rows.filter((c) => c.pass).length,
    byGroup,
    errMedian: median(err),
    errLo: quantile(err, 0.25),
    errHi: quantile(err, 0.75),
    rho: spearman(rows.map((c) => c.simulated), rows.map((c) => c.measured)),
    bias: median(err) / tol,
    noValue: rows.filter((c) => !Number.isFinite(c.simulated)).length,
  };
}

/** Lesion groups for the by-lesion table: a predicate over a participant's lesions. */
const LESION_GROUPS: { label: string; test: (r: ParticipantResult) => boolean }[] = [
  { label: "No graded lesion", test: (r) => r.lesions.length === 0 },
  { label: "Severe MS", test: (r) => r.lesions.includes("MS severe") },
  { label: "Moderate MS", test: (r) => r.lesions.includes("MS moderate") },
  { label: "Severe AS", test: (r) => r.lesions.includes("AS severe") },
  { label: "Moderate–severe AR", test: (r) => r.lesions.some((l) => l === "AR moderate" || l === "AR severe") },
  { label: "Moderate–severe MR", test: (r) => r.lesions.some((l) => l === "MR moderate" || l === "MR severe") },
  { label: "AF (any lesion)", test: (r) => r.af },
];
const LESION_CHECKS = ["bpSys", "bpDia", "lvidd", "lvids", "laAp", "mitralMeanGradient", "mitralPeakVelocity", "aorticPeakVelocity", "trVelocity"];

export function renderCohortReport(records: readonly PatientRecord[], results: readonly ParticipantResult[]): string {
  const out: string[] = [];
  const line = (s = "") => out.push(s);
  const name = (id: string) => {
    const c = CHECKS.find((x) => x.id === id)!;
    // "Peak velocity" belongs to more than one valve: name the valve.
    return CHECKS.filter((x) => x.label === c.label).length > 1 ? `${c.group.replace(/ valve$/, "")} ${c.label.toLowerCase()}` : c.label;
  };
  const label = (id: string) => {
    const c = CHECKS.find((x) => x.id === id)!;
    return `${name(id)}${c.unit ? ` (${c.unit})` : ""}`;
  };
  const simulated = results.filter((r) => !r.excluded);
  const facts = recordFacts(records);
  const order = checkOrder(simulated);
  const checkStats = order.map((id) => statsFor(simulated, id, "check")).filter((s): s is CheckStats => s !== null);
  const inputStats = order.map((id) => statsFor(simulated, id, "input")).filter((s): s is CheckStats => s !== null);
  const allChecks = simulated.flatMap((r) => r.checks.filter((c) => c.role === "check"));
  const groupCount = (g: Group) => simulated.filter((r) => r.group === g).length;

  line("# Cohort validation");
  line();
  line("*Generated by `npm run verify:cohort` from `patients/cohort.json` (the clinical workbook, via `prep/extract_patient.py --all`). Do not edit by hand; interpretation is in FINDINGS.md (M9).*");
  line();
  line("Per-participant results: `patients/cohort-results.json`.");
  line();
  line("The unchanged simulator, built from each participant's workbook record by the M7 rules alone (lesion grades, measured valve area, rhythm and pulse, medications, body size, wall thickness and aortic root; nothing tuned), compared with what was measured. This is validation only: no new model, and nothing fitted across participants. Tolerances are a repeat-measurement difference, as in VERIFICATION.md.");
  line();

  // ---- summary
  const shapes = simulated.filter((r) => r.shape);
  const outside = (rs: ParticipantResult[]) => rs.filter((r) => r.shape!.mahalanobis > chi95(r.shape!.dims.length)).length;
  const healthyShapes = shapes.filter((r) => r.group === "healthy");
  const worst = [...checkStats].filter((s) => s.n >= 20).sort((a, b) => Math.abs(b.bias) - Math.abs(a.bias)).slice(0, 3);
  const best = [...checkStats].filter((s) => s.n >= 20).sort((a, b) => b.pass / b.n - a.pass / a.n).slice(0, 3);
  line("## Summary");
  line();
  line(`- **${simulated.length} of ${results.length} participants simulated** (${groupCount("healthy")} healthy, ${groupCount("pathological")} with heart disease, ${groupCount("unlabelled")} unlabelled); ${results.length - simulated.length} had no echo or blood-pressure values.`);
  line(`- **Held-out checks within tolerance: ${pct(allChecks.filter((c) => c.pass).length, allChecks.length)}** of ${allChecks.length} comparisons.`);
  line(`- **Closest:** ${best.map((s) => `${label(s.id)} ${pct(s.pass, s.n)}`).join("; ")}.`);
  line(`- **Most systematic misses** (median error over the tolerance): ${worst.map((s) => `${label(s.id)} ${signed(s.errMedian)} (${pct(s.pass, s.n)} within)`).join("; ")}.`);
  line(`- **Atlas test:** ${pct(outside(shapes), shapes.length)} of participants lie outside the atlas's 95 % range on their LV dimensions, **including ${pct(outside(healthyShapes), healthyShapes.length)} of the healthy ones**.`);
  line();

  // ---- the cohort
  line("## The cohort");
  line();
  const lesionCount = (name: string) => ["mild", "moderate", "severe"].map((g) => simulated.filter((r) => r.lesions.includes(`${name} ${g}`)).length);
  line("| | count |");
  line("|---|---|");
  line(`| Participants in the workbook | ${results.length} |`);
  line(`| Healthy · with heart disease · unlabelled | ${groupCount("healthy")} · ${groupCount("pathological")} · ${groupCount("unlabelled")} |`);
  line(`| In atrial fibrillation (no P wave or PR on the ECG sheet) | ${simulated.filter((r) => r.af).length} |`);
  for (const name of ["MS", "MR", "AS", "AR", "TR"]) {
    const [m, mo, s] = lesionCount(name);
    line(`| ${name}: mild · moderate · severe | ${m} · ${mo} · ${s} |`);
  }
  line();
  line("**Data notes.**");
  line();
  line(`- ${facts.implausibleSize} participants have an implausible height or weight (e.g. 34 cm): treated as an entry error, the template's body size used.`);
  line(`- The JVP is recorded "Normal" and ankle oedema "None" for every participant, which reads as a default rather than an examination: the JVP is not compared.`);
  line(`- Medications are written in ${facts.medicationSpellings} different spellings; the rules recognise all but ${new Set(simulated.flatMap((r) => r.unrecognised)).size} (${[...new Set(simulated.flatMap((r) => r.unrecognised))].join(", ") || "none"}).`);
  line("- ACE inhibitors, ARBs, ARNIs and dihydropyridine CCBs have no counterpart in the model: they are set as an SVR of 90 % of normal (assumed). Doses are never recorded: drugs run at the standard dose (assumed).");
  line();

  // ---- per measurement
  line("## Measurement by measurement");
  line();
  line("Held-out checks only (nothing was set from them). Error is simulated − measured: its median, and the middle half of participants in brackets. ρ is the rank correlation between simulated and measured across participants: whether the simulator orders participants the way their measurements do, regardless of the offset.");
  line();
  line("| measurement | n | within tolerance | healthy | with disease | median error [middle half] | ρ |");
  line("|---|---|---|---|---|---|---|");
  for (const s of checkStats) {
    const g = (k: Group) => (s.byGroup[k].n ? `${pct(s.byGroup[k].pass, s.byGroup[k].n)} (${s.byGroup[k].n})` : "–");
    line(`| ${label(s.id)} | ${s.n} | **${pct(s.pass, s.n)}** | ${g("healthy")} | ${g("pathological")} | ${signed(s.errMedian)} [${signed(s.errLo)}, ${signed(s.errHi)}] | ${f(s.rho, 2)} |`);
  }
  line();
  const noValue = checkStats.filter((s) => s.noValue > 0);
  if (noValue.length) {
    line(`The model gave no value for ${noValue.map((s) => `${name(s.id)} in ${s.noValue} participants`).join(", ")} (for E/A: the E and A waves fused, or no A wave in AF); these count as outside tolerance and are left out of the error and ρ.`);
    line();
  }
  if (inputStats.length) {
    line("**Inputs**: values the rules read (shown for consistency: the drawn heart reading back what it was given).");
    line();
    line("| input | n | reads back within tolerance | median error |");
    line("|---|---|---|---|");
    for (const s of inputStats) line(`| ${label(s.id)} | ${s.n} | ${pct(s.pass, s.n)} | ${signed(s.errMedian)} |`);
    line();
  }

  // ---- by lesion
  line("## By lesion");
  line();
  line("Share of participants within tolerance, per lesion group (n in brackets).");
  line();
  const present = LESION_CHECKS.filter((id) => checkStats.some((s) => s.id === id));
  line(`| group | n | ${present.map((id) => name(id)).join(" | ")} |`);
  line(`|---|---|${present.map(() => "---").join("|")}|`);
  for (const lg of LESION_GROUPS) {
    const members = simulated.filter(lg.test);
    if (members.length === 0) continue;
    const cells = present.map((id) => {
      const rows = members.flatMap((r) => r.checks.filter((c) => c.id === id && c.role === "check"));
      return rows.length ? `${pct(rows.filter((c) => c.pass).length, rows.length)} (${rows.length})` : "–";
    });
    line(`| ${lg.label} | ${members.length} | ${cells.join(" | ")} |`);
  }
  line();
  line("Median error (simulated − measured) in the same groups:");
  line();
  line(`| group | ${present.map((id) => label(id)).join(" | ")} |`);
  line(`|---|${present.map(() => "---").join("|")}|`);
  for (const lg of LESION_GROUPS) {
    const members = simulated.filter(lg.test);
    if (members.length === 0) continue;
    const cells = present.map((id) => {
      const err = members.flatMap((r) => r.checks.filter((c) => c.id === id && c.role === "check").map((c) => c.simulated - c.measured));
      return err.length ? signed(median(err)) : "–";
    });
    line(`| ${lg.label} | ${cells.join(" | ")} |`);
  }
  line();

  // ---- atlas
  line("## Atlas test across the cohort");
  line();
  line(`Each participant's LVIDd, LVIDs and LV wall thickness (the workbook's single wall value, taken as the posterior wall), measured on the atlas the same way as on the simulated heart, against 400 shapes sampled from the atlas (healthy UK Biobank adults). The Mahalanobis distance counts standard deviations from the atlas centre, allowing for how the three dimensions move together; 95 % of atlas shapes lie within ${f(chi95(3), 1)}. ‖b‖ is the free fit over the first three modes, with how far it still misses (RMS, mm): a large ‖b‖ with a large miss means the modes cannot reach the dimensions at all.`);
  line();
  line("| group | n | Mahalanobis, median [middle half] | outside the 95 % range | beyond every sampled shape | ‖b‖ median | fit miss median (mm) |");
  line("|---|---|---|---|---|---|---|");
  for (const g of [...GROUPS, "all"] as const) {
    const rs = g === "all" ? shapes : shapes.filter((r) => r.group === g);
    if (rs.length === 0) continue;
    const m = rs.map((r) => r.shape!.mahalanobis);
    line(`| ${g} | ${rs.length} | ${f(median(m))} [${f(quantile(m, 0.25))}, ${f(quantile(m, 0.75))}] | ${pct(outside(rs), rs.length)} | ${pct(rs.filter((r) => r.shape!.beyond === 0).length, rs.length)} | ${f(median(rs.map((r) => r.shape!.norm)))} | ${f(median(rs.map((r) => r.shape!.misfit)))} |`);
  }
  line();
  line("Which dimension sets the distance (median z-score against the atlas shapes):");
  line();
  const dims = FIT_DIMENSIONS.filter((d) => shapes.some((r) => Number.isFinite(r.shape!.z[d.id])));
  line(`| group | ${dims.map((d) => d.label).join(" | ")} |`);
  line(`|---|${dims.map(() => "---").join("|")}|`);
  for (const g of [...GROUPS, "all"] as const) {
    const rs = g === "all" ? shapes : shapes.filter((r) => r.group === g);
    if (rs.length === 0) continue;
    line(`| ${g} | ${dims.map((d) => signed(median(rs.map((r) => r.shape!.z[d.id])))).join(" | ")} |`);
  }
  line();
  return out.join("\n");
}
