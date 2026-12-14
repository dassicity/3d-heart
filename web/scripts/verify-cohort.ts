// Cohort validation (M9): every workbook participant, simulated from their record alone,
// compared with what was measured; writes patients/cohort-results.json and COHORT.md.
// Run: npm run verify:cohort            (all participants, a few minutes)
//      npm run verify:cohort -- --report (rebuild COHORT.md from the stored results)
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { RESULTS_FILE, loadCohort, loadResults, validateParticipant, type ParticipantResult } from "../src/verify/cohort";
import { renderCohortReport } from "../src/verify/cohortReport";
import { loadAtlas } from "../src/verify/simulate";
import { samplePopulation } from "../src/verify/shapeFit";
import { templateReadings } from "../src/verify/verification";

const report = resolve(import.meta.dirname, "../../COHORT.md");
const records = loadCohort();
let results: ParticipantResult[];
if (process.argv.includes("--report")) {
  results = loadResults();
} else {
  const t0 = Date.now();
  const template = templateReadings();
  const { atlas, measurer } = loadAtlas();
  const population = samplePopulation(atlas, measurer);
  results = records.map((r, i) => {
    if (i % 25 === 0) process.stdout.write(`\r${i}/${records.length} participants…`);
    return validateParticipant(r, template, population);
  });
  writeFileSync(RESULTS_FILE, JSON.stringify(results) + "\n");
  console.log(`\rsimulated ${results.length} participants in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
writeFileSync(report, renderCohortReport(records, results));
console.log(`wrote ${report}`);
