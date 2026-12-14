/**
 * HTML overlays: the vitals of the last completed beat, and the colour legend.
 *
 * Values are ink with tabular numerals; units are secondary ink. The legend is
 * always present (more than one colour is on screen); its swatches carry the
 * colour and its text stays ink.
 */
import { OXYGEN_RAMP, RESTING, SIDE_LABEL, TISSUE, PRESSURE_RAMP, WALL_MOTION, activationBinLabels, oxygenBinLabels, pressureBinLabels, sideColour, type ColourMode } from "../render/colours";
import type { BeatMetrics } from "../sim/metrics";
import { VITAL_NORMAL, sideOf, type MeasurementId, type Side, type ValueRef } from "../explain/measurements";
import { JET_RAMP, jetBinLabels } from "../render/jets";

/**
 * @param rhythm   a short rhythm name ("Sinus", "AF", "Flutter 2:1", …)
 * @param averaged    true when `m` is a many-beat average (irregular rhythms, breathing)
 * @param respiratory true when a regular rhythm is modulated only by breathing (pulsus paradoxus is meaningful)
 * @param onPick      a tile was clicked: explain its value (Explain card, measurement mode)
 */
export function renderVitals(
  el: HTMLElement,
  m: BeatMetrics | undefined,
  rhythm: string,
  averaged: boolean,
  respiratory = false,
  onPick?: (ref: ValueRef) => void,
): ValueRef[] {
  const f0 = (x: number) => (Number.isFinite(x) ? x.toFixed(0) : "–");
  // [id, measurement, label, shown value, unit, value for the normal range]
  type Tile = [string, MeasurementId, string, string, string, number];
  const tiles: Tile[] = m
    ? [
        ["rhythm", "rhythm", "Rhythm", rhythm, "", NaN],
        ["qrsPr", "conduction", "QRS · PR", `${f0(m.qrsDuration)} · ${f0(m.prInterval)}`, "ms", m.qrsDuration],
        // No organised beats (VF): the analysis windows are not a heart rate.
        ["heartRate", "heartRate", "Heart rate", m.kind === "none" ? "–" : f0(m.heartRate), "bpm", m.heartRate],
        ["bloodPressure", "bloodPressure", "Blood pressure", `${f0(m.aoSys)}/${f0(m.aoDia)}`, "mmHg", m.aoSys],
        // Forward output: what reaches the body. LV output also counts any regurgitant volume.
        ["cardiacOutput", "cardiacOutput", "Cardiac output", m.effectiveCo.toFixed(1), "L/min", m.effectiveCo],
        ["lvEf", "ef", "LV EF", f0(m.lvEf * 100), "%", m.lvEf * 100],
        ["lvSv", "strokeVolume", "LV stroke volume", f0(m.lvSv), "mL", m.lvSv],
        ["lvEdvEsv", "lvSize", "LV EDV/ESV", `${f0(m.lvEdv)}/${f0(m.lvEsv)}`, "mL", m.lvEdv],
        ["rvsp", "rvsp", "RVSP", f0(m.rvsp), "mmHg", m.rvsp],
        ["laMean", "laPressure", "LA pressure", f0(m.laMean), "mmHg", m.laMean],
        ["eOverA", "mitralInflow", "Mitral E/A", Number.isFinite(m.eOverA) ? m.eOverA.toFixed(1) : m.mitralA < 0.01 ? "no A wave" : "fused", "", m.eOverA],
        ["saO2", "saO2", "SaO₂", f0(m.saO2), "%", m.saO2],
      ]
    : [];
  // Shown only when they carry news: a shunt, a respiratory swing in pressure, ischaemia.
  if (m && Math.abs(m.qpQs - 1) > 0.05) tiles.push(["qpQs", "qpQs", "Qp:Qs", m.qpQs.toFixed(1), "", m.qpQs]);
  const pulsus = (m as { pulsusParadoxus?: number } | undefined)?.pulsusParadoxus;
  // Only breathing's swing counts: an irregular rhythm varies the pressure beat to beat anyway.
  if (m && respiratory && pulsus !== undefined && pulsus >= 10) tiles.push(["pulsus", "pulsusParadoxus", "Pulsus paradoxus", f0(pulsus), "mmHg", pulsus]);
  if (m && m.ischaemia > 0.02) tiles.push(["ischaemia", "ischaemia", "Ischaemic LV", f0(m.ischaemia * 100), "%", m.ischaemia * 100]);
  if (m && m.pericardialPressure > 2) tiles.push(["pericardialPressure", "pericardialPressure", "Pericardial pressure", f0(m.pericardialPressure), "mmHg", m.pericardialPressure]);
  const grid = document.createElement("div");
  grid.className = "vitals-grid";
  const refs: ValueRef[] = [];
  for (const [id, measurement, label, value, unit, x] of tiles) {
    const tile = document.createElement(onPick ? "button" : "div");
    tile.className = onPick ? "vital pickable" : "vital";
    if (onPick) {
      (tile as HTMLButtonElement).type = "button";
      tile.title = "Explain this value";
    }
    const l = document.createElement("div");
    l.className = "vital-label";
    l.textContent = label;
    const v = document.createElement("div");
    v.className = "vital-value";
    v.textContent = value;
    const normal = VITAL_NORMAL[measurement];
    // QRS · PR: abnormal when the QRS is wide or the PR long, low when the PR is short; the rhythm: when not sinus.
    const side: Side =
      measurement === "conduction" && m
        ? m.qrsDuration > 120 || m.prInterval > 200 ? "high" : m.prInterval < 120 ? "low" : "normal"
        : measurement === "rhythm"
          ? rhythm === "Sinus" ? "normal" : "high"
          : sideOf(x, normal);
    if (side !== "normal") {
      const flag = document.createElement("span");
      flag.className = "vital-flag";
      flag.textContent = side === "low" ? " ↓" : " ↑";
      flag.title = side === "low" ? "Below the normal range" : "Above the normal range";
      v.append(flag);
    }
    if (unit) {
      const u = document.createElement("span");
      u.className = "vital-unit";
      u.textContent = ` ${unit}`;
      v.append(u);
    }
    tile.append(l, v);
    const ref: ValueRef = { id, measurement, label, unit, value: x, text: value, normal, side: measurement === "conduction" || measurement === "rhythm" ? side : undefined };
    refs.push(ref);
    if (onPick) tile.addEventListener("click", () => onPick(ref));
    grid.append(tile);
  }
  el.replaceChildren(heading(!m ? "Vitals · waiting for a beat" : averaged ? "Vitals · 20 s average" : "Vitals · last beat"), grid);
  return refs;
}

export function renderLegend(el: HTMLElement, mode: ColourMode, jets: boolean): void {
  const rows: [string, string][] =
    mode === "side"
      ? (["RIGHT", "LEFT", "VALVE", "RIM"] as const).map((s) => [sideColour(s), SIDE_LABEL[s]])
      : mode === "anatomical"
        ? [
            [TISSUE.ventricleOuter, "Myocardium"],
            [TISSUE.atrium, "Atrial wall"],
            [TISSUE.artery, "Great arteries"],
            [TISSUE.vein, "Veins"],
            [TISSUE.valvePlane, "Valve leaflets"],
          ]
        : mode === "pressure"
          ? [
              ...pressureBinLabels().map((label, i): [string, string] => [PRESSURE_RAMP[i], label]),
              [sideColour("VALVE"), "Valve leaflets"],
            ]
          : mode === "activation"
            ? [
                ...activationBinLabels().map((label, i): [string, string] => [PRESSURE_RAMP[i], label]),
                [RESTING, "Not activated (resting)"],
              ]
            : mode === "wallMotion"
              ? WALL_MOTION.map((c): [string, string] => [c.colour, c.label])
              : // Highest saturation first, as a saturation readout is read.
                oxygenBinLabels()
                  .map((label, i): [string, string] => [OXYGEN_RAMP[i], label])
                  .reverse();
  const title = {
    side: "Colour: side of the heart",
    anatomical: "Colour: anatomical",
    pressure: "Colour: chamber pressure",
    activation: "Colour: activation time after QRS onset",
    wallMotion: "Colour: regional wall motion",
    oxygen: "Colour: blood oxygen saturation",
  }[mode];
  const list = document.createElement("div");
  list.className = "legend-rows";
  for (const [colour, label] of rows) {
    const row = document.createElement("div");
    row.className = "legend-row";
    const swatch = document.createElement("span");
    swatch.className = "swatch";
    swatch.style.background = colour;
    row.append(swatch, document.createTextNode(label));
    list.append(row);
  }
  const note = document.createElement("div");
  note.className = "legend-note";
  note.textContent = "Ventricles from the UK Biobank atlas; atria, vessels and leaflets are parametric.";
  const parts: HTMLElement[] = [heading(title), list];
  if (jets) {
    const jetList = document.createElement("div");
    jetList.className = "legend-rows";
    jetBinLabels().forEach((label, i) => {
      const row = document.createElement("div");
      row.className = "legend-row";
      const dot = document.createElement("span");
      dot.className = "swatch dot";
      dot.style.background = JET_RAMP[i];
      row.append(dot, document.createTextNode(label));
      jetList.append(row);
    });
    parts.push(heading("Flow jet speed · lower wall opacity or cut to see inside"), jetList);
  }
  el.replaceChildren(...parts, note);
}

function heading(text: string): HTMLElement {
  const h = document.createElement("div");
  h.className = "overlay-heading";
  h.textContent = text;
  return h;
}
