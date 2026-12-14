/**
 * Run a setter's solve: simulate the scenario (every other active condition
 * plus the setter's condition at control value x) to steady state, read the
 * value, and let solveSetting find x. Seconds of work: called from the
 * background worker in the app, directly in tests.
 */
import type { EchoGeometry } from "../geometry/echoMeasure";
import { SimulationRun } from "../sim/run";
import { compose } from "../variabilities/compose";
import { byId } from "../variabilities/registry";
import { resolveSettings, type Settings } from "../variabilities/types";
import type { Scenario } from "../variabilities/scenario";
import type { ActiveCondition, Summary } from "./consequences";
import type { MeasurementId } from "./measurements";
import { SETTERS, TOLERANCE, solveSetting, type SolveResult, type SolveSetter } from "./setters";

export interface SolveRequest {
  key: string;
  measurement: MeasurementId;
  inputs: number[];
  /** The other active conditions (the setter's own conditions, if active, are left out). */
  others: ActiveCondition[];
  /** The setter's condition's current settings, if it is active (kept where the setter allows). */
  current?: Settings;
  /** The second stage's condition's current settings, if it is active (kept in place unless the second stage is needed). */
  secondCurrent?: Settings;
  heartRate: number;
  /** Values set earlier, to read on the final heart: does each still hold? */
  check?: SetValue[];
}

/** A value set by the user (or a source): the measurement and the numbers typed. */
export interface SetValue {
  measurement: MeasurementId;
  inputs: number[];
}

export interface SolveResponse {
  key: string;
  measurement: MeasurementId;
  condition: string;
  settings: Settings;
  target: number;
  result: SolveResult;
  /** The second control, when it was needed. */
  second?: { condition: string; settings: Settings; target: number; result: SolveResult };
  /** The result as the value was typed (setter.report). */
  report?: string;
  /** Each checked value on the final heart: what it reads, and whether it still holds. */
  checks: (SetValue & { reads: string; holds: boolean })[];
}

/** Whether a simulated heart shows a set value (both numbers, for blood pressure), within twice the solve's tolerance. */
export function holds(v: SetValue, scenario: Scenario, m: Summary, echoOf?: EchoOf): { holds: boolean; reads: string } {
  const setter = SETTERS[v.measurement];
  if (!setter || setter.kind !== "solve") return { holds: true, reads: "" };
  const target = setter.targetOf(v.inputs);
  const reading = setter.reading.from === "summary" ? setter.reading.read(m) : echoOf ? setter.reading.read(echoOf(scenario, m)) : NaN;
  if (!Number.isFinite(reading)) return { holds: true, reads: "" }; // cannot be read here: not re-matched
  let ok = Math.abs(reading - target) <= 2 * (TOLERANCE[v.measurement] ?? 0.01 * Math.abs(target));
  if (setter.second) ok &&= Math.abs(setter.second.read(m) - setter.second.targetOf(v.inputs)) <= 2 * setter.second.tolerance;
  const reads = setter.report?.(m) ?? `${reading.toFixed(setter.targetUnit === "m/s" ? 2 : 1)} ${setter.targetUnit}`;
  return { holds: ok, reads };
}

/** Echo geometry of a simulated scenario (only for settings matched on a drawn reading, e.g. LA size). */
export type EchoOf = (scenario: Scenario, m: Summary) => EchoGeometry;

/** Rounds of first-then-second solving, for a setter with two numbers. */
const ROUNDS = 3;

export function runSolve(req: SolveRequest, echoOf?: EchoOf): SolveResponse {
  const setter = SETTERS[req.measurement] as SolveSetter;
  if (!setter || setter.kind !== "solve") throw new Error(`'${req.measurement}' is not solved`);
  const target = setter.targetOf(req.inputs);
  const second = setter.second;

  // One simulation to steady state per (first, second) control pair; y undefined: the second condition as it is.
  const runs = new Map<string, { scenario: Scenario; m: Summary }>();
  const sim = (x: number, y: number | undefined) => {
    const key = `${x}|${y}`;
    const hit = runs.get(key);
    if (hit) return hit;
    const active = [...req.others, { id: setter.condition, settings: setter.settings(x, req.current, req.inputs) }];
    if (second && y !== undefined) active.push({ id: second.condition, settings: second.settings(y, req.secondCurrent) });
    else if (second && req.secondCurrent) active.push({ id: second.condition, settings: req.secondCurrent });
    const scenario = compose(active.map((a) => ({ variability: byId(a.id), settings: resolveSettings(byId(a.id), a.settings) }))).scenario;
    scenario.circulation.heartRate = req.heartRate;
    const run = new SimulationRun(scenario.circulation);
    run.settle(60);
    const out = { scenario, m: run.summary() };
    runs.set(key, out);
    return out;
  };
  const read = (x: number, y: number | undefined) => {
    const { scenario, m } = sim(x, y);
    if (setter.reading.from === "summary") return setter.reading.read(m);
    if (!echoOf) throw new Error("a drawn reading needs the echo measurer");
    return setter.reading.read(echoOf(scenario, m));
  };
  const tolerance = TOLERANCE[req.measurement] ?? 0.01 * Math.abs(target);

  let y: number | undefined;
  let result = solveSetting((x) => read(x, y), setter.range, target, tolerance);
  let secondOut: SolveResponse["second"];
  if (second) {
    // The first control alone, then the second for its number with the first fixed, and again, until both match.
    const secondTarget = second.targetOf(req.inputs);
    let secondResult: SolveResult | null = null;
    for (let round = 0; round < ROUNDS; round++) {
      const got = second.read(sim(result.x, y).m);
      if (Math.abs(got - secondTarget) <= second.tolerance) break;
      const x = result.x;
      secondResult = solveSetting((yy) => second.read(sim(x, yy).m), second.range, secondTarget, second.tolerance);
      y = secondResult.x;
      result = solveSetting((xx) => read(xx, y), setter.range, target, tolerance);
    }
    if (secondResult && y !== undefined) {
      const achieved = second.read(sim(result.x, y).m);
      secondOut = {
        condition: second.condition,
        settings: second.settings(y, req.secondCurrent),
        target: secondTarget,
        result: { ...secondResult, x: y, achieved, reached: Math.abs(achieved - secondTarget) <= 2 * second.tolerance },
      };
    }
  }
  const final = sim(result.x, y);
  return {
    key: req.key,
    measurement: req.measurement,
    condition: setter.condition,
    settings: setter.settings(result.x, req.current, req.inputs),
    target,
    result,
    second: secondOut,
    report: setter.report?.(final.m),
    checks: (req.check ?? []).map((v) => ({ ...v, ...holds(v, final.scenario, final.m, echoOf) })),
  };
}
