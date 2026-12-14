// Setting a measured value: the solver finds the condition setting that
// reproduces it, with the other active conditions in place.
import { describe, expect, it } from "vitest";
import { measureScenario } from "../src/echo/measureScenario";
import { SETTERS, cuffMap, solveSetting, type SolveSetter } from "../src/explain/setters";
import { runSolve, type SetValue, type SolveResponse } from "../src/explain/solve";
import type { Settings } from "../src/variabilities/types";
import { loadAtlas, scenarioOf, simulate } from "../src/verify/simulate";
import { resolveSettings } from "../src/variabilities/types";
import { byId } from "../src/variabilities/registry";

const { atlas, measurer } = loadAtlas();
const echoOf = (scenario: Parameters<typeof measureScenario>[2], m: Parameters<typeof measureScenario>[3]) => measureScenario(atlas, measurer, scenario, m);

describe("the solver", () => {
  it("finds a crossing on a rising or a falling reading, and reports an unreachable target", () => {
    expect(solveSetting((x) => 2 * x, [0, 10], 7, 0.01).x).toBeCloseTo(3.5, 1);
    expect(solveSetting((x) => 10 - x, [0, 10], 4, 0.01).x).toBeCloseTo(6, 1);
    const out = solveSetting((x) => x, [0, 10], 20, 0.01);
    expect(out.reached).toBe(false);
    expect(out.x).toBe(10);
  });
});

describe("setting a measured value reproduces it", () => {
  it("EF 35 %: a weaker LV", () => {
    const r = runSolve({ key: "ef", measurement: "ef", inputs: [35], others: [], heartRate: 70 });
    expect(r.result.reached).toBe(true);
    expect(Math.abs(r.result.achieved - 35)).toBeLessThan(1);
    expect(r.condition).toBe("lv-systolic-function");
    expect(r.settings.contractility as number).toBeLessThan(70);
  });

  it("EF 35 % on top of severe aortic regurgitation: solved with the other condition in place", () => {
    const ar = { id: "aortic-regurgitation", settings: resolveSettings(byId("aortic-regurgitation"), { severity: "severe" }) };
    const r = runSolve({ key: "ef-ar", measurement: "ef", inputs: [35], others: [ar], heartRate: 70 });
    const check = simulate(scenarioOf({ "aortic-regurgitation": ar.settings, [r.condition]: r.settings })).summary;
    expect(Math.abs(100 * check.lvEf - 35)).toBeLessThan(1.5);
  });

  it("LA diameter 55 mm: matched on the drawn heart, as an echo reads it", () => {
    const r = runSolve({ key: "la", measurement: "laSize", inputs: [55], others: [], heartRate: 70 }, echoOf);
    expect(r.result.reached).toBe(true);
    expect(Math.abs(r.result.achieved - 55)).toBeLessThan(1);
  });

  it("blood pressure 150/95: the mean through vascular tone, the pulse pressure through aortic stiffness", () => {
    const r = runSolve({ key: "bp", measurement: "bloodPressure", inputs: [150, 95], others: [], heartRate: 70 });
    expect(Math.abs(r.result.achieved - cuffMap(150, 95))).toBeLessThan(1.5);
    expect(r.settings.resistance as number).toBeGreaterThan(100);
    expect(r.second?.condition).toBe("aortic-stiffness");
    const check = simulate(scenarioOf({ [r.condition]: r.settings, [r.second!.condition]: r.second!.settings })).summary;
    expect(Math.abs(check.aoSys - 150)).toBeLessThan(4);
    expect(Math.abs(check.aoDia - 95)).toBeLessThan(4);
    expect(r.report).toMatch(/^\d+\/\d+ mmHg$/);
  });

  it("blood pressure 120/80: vascular tone alone, no stiffness added", () => {
    const r = runSolve({ key: "bp-n", measurement: "bloodPressure", inputs: [120, 80], others: [], heartRate: 70 });
    expect(r.result.reached).toBe(true);
    expect(r.second).toBeUndefined();
  });

  it("a pulse pressure out of the model's reach is reported, not faked", () => {
    const r = runSolve({ key: "bp-x", measurement: "bloodPressure", inputs: [100, 85], others: [], heartRate: 70 });
    expect(r.result.reached).toBe(true); // the mean still matches
    expect(r.second?.result.reached).toBe(false);
  });

  it("EF 35 % then BP 150/95: the later value moves the earlier one, and matching in turn makes both hold", () => {
    // As the app does: each solve reads the values set earlier on its final heart; any that moved is matched again.
    const conds = new Map<string, Settings>();
    const done: SetValue[] = [];
    const solve = (v: SetValue): SolveResponse => {
      const s = SETTERS[v.measurement] as SolveSetter;
      const mine = [s.condition, s.second?.condition];
      const r = runSolve({
        key: v.measurement,
        measurement: v.measurement,
        inputs: v.inputs,
        heartRate: 70,
        others: [...conds].filter(([id]) => !mine.includes(id)).map(([id, settings]) => ({ id, settings })),
        current: conds.get(s.condition),
        secondCurrent: s.second && conds.get(s.second.condition),
        check: done.filter((d) => d.measurement !== v.measurement),
      });
      conds.set(r.condition, r.settings);
      if (r.second) conds.set(r.second.condition, r.second.settings);
      if (!done.some((d) => d.measurement === v.measurement)) done.push(v);
      return r;
    };
    solve({ measurement: "ef", inputs: [35] });
    let last = solve({ measurement: "bloodPressure", inputs: [150, 95] });
    expect(last.checks.find((c) => c.measurement === "ef")?.holds).toBe(false); // the higher load lowered the EF
    for (let i = 0; i < 4 && last.checks.some((c) => !c.holds); i++) last = solve(last.checks.find((c) => !c.holds)!);
    expect(last.checks.every((c) => c.holds)).toBe(true);
    const m = simulate(scenarioOf(Object.fromEntries(conds))).summary;
    expect(Math.abs(100 * m.lvEf - 35)).toBeLessThan(2);
    expect(Math.abs(m.aoSys - 150)).toBeLessThan(5);
    expect(Math.abs(m.aoDia - 95)).toBeLessThan(5);
  }, 120_000);

  it("every solved setter's condition and range are valid", () => {
    for (const s of Object.values(SETTERS)) {
      if (!s || s.kind !== "solve") continue;
      const v = byId(s.condition);
      for (const x of s.range) resolveSettings(v, s.settings(x, undefined));
      if (s.second) for (const y of s.second.range) resolveSettings(byId(s.second.condition), s.second.settings(y, undefined));
    }
  });
});
