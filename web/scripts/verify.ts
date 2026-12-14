// Verifies the simulator against a patient's record and writes VERIFICATION.md.
// Run: npm run verify              (patient 000034)
//      npm run verify -- 000049    (another patient, once their record exists)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadPatient } from "../src/verify/record";
import { KNOBS, renderReport, verify } from "../src/verify/verification";

const id = process.argv[2] ?? "000034";
const stored = resolve(import.meta.dirname, `../src/verify/calibrations/${id}.json`);
const previous = existsSync(stored) ? (JSON.parse(readFileSync(stored, "utf8")) as Record<string, number>) : undefined;

const t0 = Date.now();
const v = verify(loadPatient(id), previous, true);
const worst = Math.max(...v.calibration.residuals.map(Math.abs));
console.log(`calibration: ${v.calibration.iterations} step(s), largest residual ${worst.toFixed(2)} (in each target's scale)`);
for (const k of KNOBS) console.log(`  ${k.condition.padEnd(30)} ${k.describe(v.calibration.values[k.fields[0]]).padEnd(40)} ← ${k.fields.join(", ")}`);

// Store the solved values (each knob rounds its own settings), so the report and test rebuild it exactly.
const rounded = Object.fromEntries(KNOBS.map((k) => [k.fields[0], Math.round(v.calibration.values[k.fields[0]] * 1000) / 1000]));
writeFileSync(stored, JSON.stringify(rounded, null, 2) + "\n");
const report = resolve(import.meta.dirname, "../../VERIFICATION.md");
writeFileSync(report, renderReport(verify(loadPatient(id), rounded, false)));
console.log(`wrote ${report} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
