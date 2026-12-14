// Cohort validation (M9, COHORT.md): the rules on real workbook records, the stored
// results reproduced for a few participants, and the report kept current. Skipped
// where the patient data is absent: it is never in the repository.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { COHORT_FILE, RESULTS_FILE, loadCohort, loadResults, validateParticipant } from "../src/verify/cohort";
import { renderCohortReport, spearman } from "../src/verify/cohortReport";
import { patientScenario } from "../src/verify/patientScenario";
import { list, num, text } from "../src/verify/record";
import { samplePopulation } from "../src/verify/shapeFit";
import { loadAtlas } from "../src/verify/simulate";
import { templateReadings } from "../src/verify/verification";

const here = existsSync(COHORT_FILE) && existsSync(RESULTS_FILE);
const records = here ? loadCohort() : [];
const results = here ? loadResults() : [];
const template = templateReadings();
const rules = (r: (typeof records)[number]) => patientScenario(r, template);

describe.skipIf(!here)("the cohort's records", () => {
  it("holds every workbook participant, workbook only", () => {
    expect(records.length).toBe(543);
    expect(records.every((r) => !("sr" in r.sources))).toBe(true);
    expect(records.filter((r) => num(r, "lvidd") !== undefined).length).toBeGreaterThan(300);
  });
});

describe.skipIf(!here)("the rules on real records", () => {
  it("adds no condition to a healthy participant with no graded lesion", () => {
    const r = records.find((x) => text(x, "healthy") === "Yes" && ["msGrade", "mrGrade", "asGrade", "arGrade", "trGrade"].every((g) => text(x, g) === "None") && list(x, "medications").length === 0)!;
    const c = Object.keys(rules(r).conditions);
    expect(c.filter((id) => !["body-size", "lv-geometry", "aortic-root-dilation"].includes(id))).toEqual([]);
  });

  it("reads AF from an ECG with no P wave or PR, and sets the sinus rate from the pulse otherwise", () => {
    const af = records.find((x) => x.workbook.ECG?.[0] && !("PR Interval (ms)" in x.workbook.ECG[0]) && !("P Wave Duration (ms)" in x.workbook.ECG[0]) && num(x, "heartRate") !== undefined)!;
    expect(rules(af).conditions["atrial-fibrillation"]).toBeDefined();
    const sinus = records.find((x) => Number(x.workbook.ECG?.[0]?.["PR Interval (ms)"]) > 100 && list(x, "medications").length === 0 && num(x, "heartRate")! > 50)!;
    expect(rules(sinus).heartRate).toBe(Math.round(num(sinus, "heartRate")!));
  });

  it("maps the workbook's medication spellings", () => {
    const acei = records.find((x) => list(x, "medications").includes("ACEI"))!;
    expect(rules(acei).conditions["systemic-vascular-resistance"]).toEqual({ resistance: 90 });
    const bb = records.find((x) => list(x, "medications").includes("Beta Blockers"))!;
    expect(rules(bb).conditions["beta-blocker"]).toBeDefined();
  });

  it("treats an implausible height as an entry error", () => {
    const odd = records.find((x) => num(x, "height")! < 100)!;
    expect(rules(odd).conditions["body-size"]).toBeUndefined();
  });
});

describe.skipIf(!here)("cohort results", () => {
  it("reproduce for a few participants (if not, run `npm run verify:cohort`)", () => {
    const { atlas, measurer } = loadAtlas();
    const population = samplePopulation(atlas, measurer);
    for (const id of [records[0].id, records[100].id, records[200].id]) {
      const stored = results.find((r) => r.id === id)!;
      const now = validateParticipant(records.find((r) => r.id === id)!, template, population);
      expect(now.conditions).toEqual(stored.conditions);
      expect(now.checks.length).toBe(stored.checks.length);
      now.checks.forEach((c, i) => {
        expect(c.id).toBe(stored.checks[i].id);
        // The LA's size is solved iteratively from wherever the last solve stopped: LA readings agree within solver tolerance.
        if (Number.isFinite(c.simulated)) expect(Math.abs(c.simulated - stored.checks[i].simulated), c.id).toBeLessThan(0.02);
        expect(c.pass).toBe(stored.checks[i].pass);
      });
    }
  });

  it("COHORT.md is up to date (run `npm run verify:cohort -- --report`)", () => {
    expect(readFileSync(resolve(__dirname, "../../COHORT.md"), "utf8")).toBe(renderCohortReport(records, results));
  });
});

describe("the cohort statistics", () => {
  it("rank correlation behaves", () => {
    expect(spearman([1, 2, 3, 4, 5], [2, 4, 6, 8, 10])).toBeCloseTo(1);
    expect(spearman([1, 2, 3, 4, 5], [5, 4, 3, 2, 1])).toBeCloseTo(-1);
    expect(spearman([1, 2, 3, 4], [1, 2, 3, 4])).toBeNaN(); // too few to say
  });
});
