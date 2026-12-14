// For writing explanations: each variability's controls, the parts the model
// changes under each setting case, and what the explanation still misses.
// Run: npx tsx scripts/explain-check.ts "Rhythm & conduction"   (a panel group)
//      npx tsx scripts/explain-check.ts atrial-fibrillation av-block   (ids)
import { EXPLANATIONS } from "../src/explain";
import { coverageProblems, settingCases } from "../src/explain/coverage";
import { modelParts } from "../src/explain/modelParts";
import { partInfo } from "../src/explain/parts";
import { REGISTRY } from "../src/variabilities/registry";

const args = process.argv.slice(2);
const chosen = REGISTRY.filter((v) => args.length === 0 || args.includes(v.id) || args.includes(v.group));
for (const v of chosen) {
  console.log(`\n=== ${v.id} · ${v.label} [${v.group}] (${v.fidelity})`);
  console.log(`    ${v.summary}`);
  for (const [k, c] of Object.entries(v.controls)) {
    console.log(`    control ${k}: ${c.kind === "choice" ? c.options.map((o) => o.value).join(" | ") : `${c.min}–${c.max} ${c.unit}`} (default ${String(c.default)})`);
  }
  const seen = new Map<string, string[]>();
  for (const { name, settings } of settingCases(v)) {
    const parts = modelParts(v, settings).map((p) => `${p} (${partInfo(p).label})`).join(", ") || "—";
    seen.set(parts, [...(seen.get(parts) ?? []), name]);
  }
  for (const [parts, cases] of seen) console.log(`    model parts [${cases.join("; ")}]: ${parts}`);
  const e = EXPLANATIONS[v.id];
  if (!e) console.log("    ✗ no explanation yet");
  else {
    const problems = coverageProblems(v, e);
    console.log(problems.length ? problems.map((p) => `    ✗ ${p.case}: ${p.message}`).join("\n") : "    ✓ explanation complete");
  }
}
