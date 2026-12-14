/**
 * Render VARIABILITIES.md from the registry and presets, so the catalogue of
 * what the simulator can do is never out of step with what it does.
 * Written by `npm run docs`; tests/doc.test.ts fails if the file is stale.
 */
import type { Range } from "../sim/hallmarks";
import { PRESETS } from "./presets";
import { GROUPS, REGISTRY, byId } from "./registry";
import { resolveSettings, type ControlSpec, type Variability } from "./types";
import { EXPLANATIONS } from "../explain";
import { partInfo } from "../explain/parts";
import { resolveExplanation } from "../explain/types";

/** Readable names and units for hallmark metrics. */
const METRICS: Record<string, [string, string]> = {
  heartRate: ["heart rate", "bpm"],
  lvEdv: ["LV end-diastolic volume", "mL"],
  lvEsv: ["LV end-systolic volume", "mL"],
  lvEf: ["LV ejection fraction", ""],
  rvEf: ["RV ejection fraction", ""],
  laMax: ["LA maximum volume", "mL"],
  laMin: ["LA minimum volume", "mL"],
  co: ["cardiac output", "L/min"],
  effectiveCo: ["effective (forward) output", "L/min"],
  aoSys: ["aortic systolic pressure", "mmHg"],
  aoDia: ["aortic diastolic pressure", "mmHg"],
  aoMean: ["mean aortic pressure", "mmHg"],
  pulsePressure: ["pulse pressure", "mmHg"],
  lvsp: ["LV systolic pressure", "mmHg"],
  lvedp: ["LV end-diastolic pressure", "mmHg"],
  laMean: ["mean LA pressure", "mmHg"],
  laPeak: ["peak LA pressure (v-wave)", "mmHg"],
  raMean: ["mean RA pressure", "mmHg"],
  rvsp: ["RV systolic pressure", "mmHg"],
  paSys: ["PA systolic pressure", "mmHg"],
  paDia: ["PA diastolic pressure", "mmHg"],
  paMean: ["mean PA pressure", "mmHg"],
  ejectionTime: ["LV ejection time", "s"],
  mitralE: ["mitral E velocity", "m/s"],
  mitralA: ["mitral A velocity", "m/s"],
  qrsDuration: ["QRS duration", "ms"],
  prInterval: ["PR interval", "ms"],
  preEjectionPeriod: ["pre-ejection period", "ms"],
  rrCv: ["RR variability (CV)", ""],
  svCv: ["stroke-volume variability (CV)", ""],
  raPeak: ["peak RA pressure", "mmHg"],
  lvSv: ["LV stroke volume", "mL"],
  eOverA: ["mitral E/A", ""],
  rvEdv: ["RV end-diastolic volume", "mL"],
  ivrt: ["isovolumic relaxation time", "ms"],
  decelerationTime: ["E-wave deceleration time", "ms"],
  tau: ["LV relaxation τ", "ms"],
  eOverEPrime: ["E/e′ (e′ estimated from τ)", ""],
  aorticPeakGradient: ["peak LV–aortic gradient (valve + outflow tract)", "mmHg"],
  qpQs: ["Qp:Qs", ""],
};
const VALVE_METRICS: Record<string, [string, string]> = {
  peakVelocity: ["peak velocity", "m/s"],
  meanGradient: ["mean gradient", "mmHg"],
  regurgitantFraction: ["regurgitant fraction", ""],
  regurgitantVolume: ["regurgitant volume", "mL"],
};

function metric(key: string, [lo, hi]: Range): string {
  let name: string, unit: string;
  if (key.includes(".")) {
    const [valve, m] = key.split(".");
    [name, unit] = VALVE_METRICS[m] ?? [m, ""];
    name = `${valve} ${name}`;
  } else {
    [name, unit] = METRICS[key] ?? [key, ""];
  }
  return `${name} ${fmt(lo)}–${fmt(hi)}${unit ? ` ${unit}` : ""}`;
}

const fmt = (x: number) => (Number.isInteger(x) ? String(x) : String(Number(x.toFixed(3))));

/** Controls, with runs of identical choice controls (e.g. one per wall segment) folded into one entry. */
function controls(list: ControlSpec[]): string {
  const out: string[] = [];
  for (let i = 0; i < list.length; ) {
    const c = list[i];
    let j = i + 1;
    const same = (d: ControlSpec) => c.kind === "choice" && d.kind === "choice" && d.default === c.default && JSON.stringify(d.options) === JSON.stringify(c.options);
    while (j < list.length && same(list[j])) j++;
    if (j - i >= 4) {
      out.push(`${j - i} controls, ${list[i].label} … ${list[j - 1].label}, each: ${control(c).split(": ").slice(1).join(": ")}`);
    } else for (let k = i; k < j; k++) out.push(control(list[k]));
    i = j;
  }
  return out.join(" · ");
}

function control(c: ControlSpec): string {
  if (c.kind === "choice") {
    const opts = c.options.map((o) => (o.value === c.default ? `**${o.label}**` : o.label)).join(" / ");
    return `${c.label}: ${opts}`;
  }
  const follows = c.follows ? ` (follows ${c.follows.control}: ${Object.entries(c.follows.values).map(([k, v]) => `${k} ${v}`).join(", ")})` : "";
  return `${c.label} ${c.min}–${c.max} ${c.unit}${follows}`;
}

const FIDELITY = { full: "full", approximate: "◐ approximate", visual: "○ visual" } as const;

/** The Explain card's where and what, at the default settings (all settings: the app). */
function explanationLines(v: Variability): string[] {
  const e = EXPLANATIONS[v.id];
  if (!e) return [];
  const r = resolveExplanation(e, resolveSettings(v));
  const names = (parts: readonly string[]) => [...new Set(parts.map((p) => partInfo(p as never).label))].join(", ");
  return [
    `- **Where** ${names(r.site)} — ${r.tagline}. ${r.what}`,
    `- **Affects** (default settings) ${names(r.affects.map((a) => a.part))}`,
  ];
}

function variabilitySection(v: Variability): string {
  const lines = [
    `### ${v.label}`,
    "",
    v.summary,
    "",
    ...explanationLines(v),
    `- **Id** \`${v.id}\` · **fidelity** ${FIDELITY[v.fidelity]} · **source** ${v.source}`,
    `- **Controls** — ${controls(Object.values(v.controls))}`,
    `- **Hallmarks** (each run to steady state and checked by \`tests/variabilities.test.ts\`):`,
    ...v.hallmarks.map((h) => `  - *${h.name}*: ${Object.entries(h.spec).map(([k, r]) => metric(k, r)).join("; ")}`),
    "",
  ];
  return lines.join("\n");
}

export function renderVariabilitiesDoc(): string {
  const out: string[] = [
    "# Variabilities",
    "",
    "> Generated from `web/src/variabilities/` by `npm run docs` — do not edit by hand.",
    "> `tests/doc.test.ts` fails when this file is out of date.",
    "",
    `The simulator currently offers **${REGISTRY.length} variabilities** in ${GROUPS.length} group${GROUPS.length === 1 ? "" : "s"}` +
      ` and **${PRESETS.length} presets**. Every variability is \`simulated\` today; its \`source\` becomes` +
      " `data-driven` once it is bound to patient features. The full planned catalogue is in [PLAN.md](PLAN.md).",
    "",
    "Default settings are **bold**. Numeric controls that follow a choice jump to that choice's value when it changes and stay editable.",
    "",
  ];
  for (const group of GROUPS) {
    out.push(`## ${group}`, "", "| Variability | Fidelity | What it does |", "|---|---|---|");
    for (const v of REGISTRY.filter((x) => x.group === group)) out.push(`| ${v.label} | ${FIDELITY[v.fidelity]} | ${v.summary} |`);
    out.push("");
    for (const v of REGISTRY.filter((x) => x.group === group)) out.push(variabilitySection(v));
  }
  out.push("## Presets", "");
  for (const p of PRESETS) {
    const conds = Object.entries(p.conditions).map(([id, s]) => {
      const detail = Object.entries(s).map(([k, v]) => `${k} ${v}`).join(", ");
      return `${byId(id).label}${detail ? ` (${detail})` : ""}`;
    });
    out.push(
      `### ${p.label}`,
      "",
      p.description,
      "",
      `- **Conditions** — ${conds.length ? conds.join(" · ") : "none"}`,
      `- **Hallmarks** — ${Object.entries(p.hallmarks).map(([k, r]) => metric(k, r)).join("; ")}`,
      "",
    );
  }
  return out.join("\n");
}
