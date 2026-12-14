/**
 * The Explain card: for the condition in focus, where it acts, what happens
 * and why, which parts it affects, what changed in this simulation (the same
 * scenario run without it), and what to watch on screen. Part names are
 * buttons: hover one to light only that part, click to turn it toward you.
 *
 * A clicked or provided value (EF 35 %) gets the same treatment in
 * measurement mode: what the measurement is, where it is taken, the value
 * against its normal range, what a value like it does to the heart and why,
 * what sets it in this heart, and a control to set it.
 *
 * Collapsible (a <details> card), like the echo report.
 */
import type { Change } from "../explain/consequences";
import type { Measurement, Side, ValueRef } from "../explain/measurements";
import type { SetterInput } from "../explain/setters";
import { partInfo, type PartKey } from "../explain/parts";
import type { ResolvedExplanation } from "../explain/types";

export interface MeasureView {
  ref: ValueRef;
  text: Measurement;
  side: Side;
  /** A healthy heart's value and this one's (null while being simulated; absent when not comparable). */
  healthyNow?: { label: string; unit: string; digits: number; healthy: number; now: number } | null;
  /** Active conditions acting where this value is taken. */
  drivers: { id: string; label: string }[];
  setter?: { inputs: readonly SetterInput[]; values: number[] };
  /** Set by the user: what was matched and how. */
  provided?: string;
  /** While solving: what is being matched. */
  solving?: string;
  /** After a set: the outcome in words. */
  solved?: string;
}

export interface ExplainView {
  /** Conditions switched on, for the chips. */
  active: { id: string; label: string }[];
  /** "all": every active condition at once; "measure": a value. */
  mode: "one" | "all" | "none" | "measure";
  measure?: MeasureView;
  /** For a condition set from a value: "set to match EF 35 %". */
  provided?: string;
  id: string;
  label: string;
  status: string;
  /** Selected but not switched on: the card previews what switching it on would do. */
  preview: boolean;
  explanation: ResolvedExplanation | null;
  /** For "all": each active condition's site and tagline. */
  sites: { label: string; tagline: string; site: PartKey[] }[];
  /** null while the with/without pair is running. */
  changes: Change[] | null;
  dim: boolean;
}

export interface ExplainHandlers {
  select(id: string | "all"): void;
  /** Light only these parts while hovered (null: back to the explanation). */
  focus(parts: PartKey[] | null): void;
  /** Turn a part (default: the site) toward the camera. */
  showMe(part?: PartKey): void;
  setDim(dim: boolean): void;
  /** Set the measurement in view to these input values. */
  setValue(inputs: number[]): void;
}

const MAX_CHANGES = 8;

export class ExplainPanel {
  private readonly details: HTMLDetailsElement;
  private readonly summary: HTMLElement;
  private readonly body: HTMLElement;

  constructor(private readonly card: HTMLElement, private readonly on: ExplainHandlers) {
    this.details = document.createElement("details");
    this.details.className = "explain-details";
    this.summary = document.createElement("summary");
    this.summary.className = "overlay-heading explain-summary";
    this.body = document.createElement("div");
    this.body.className = "explain-body";
    this.details.append(this.summary, this.body);
    card.replaceChildren(this.details);
    this.details.open = true;
  }

  open(): void {
    this.details.open = true;
  }

  render(v: ExplainView): void {
    const heading =
      v.mode === "one" ? `Explain · ${v.label}` : v.mode === "all" ? "Explain · every condition" : v.mode === "measure" ? `Explain · ${v.measure!.text.label}` : "Explain";
    // A new subject starts at the top (the card scrolls by itself in the compact layout).
    const fresh = heading !== this.summary.textContent;
    this.summary.textContent = heading;
    const parts: HTMLElement[] = [];
    if (v.active.length > 1 || ((v.preview || v.mode === "measure") && v.active.length > 0)) parts.push(this.chips(v));
    if (v.mode === "measure") {
      parts.push(...this.measure(v, v.measure!));
    } else if (v.mode === "none") {
      parts.push(text("p", "explain-hint", "Switch a condition on, or open one under Conditions, to see where it acts on the heart and what it does. Click any value in the vitals or the echo report to see what it measures and what it does to the heart."));
    } else if (v.mode === "all") {
      parts.push(this.allSites(v));
      parts.push(this.actions(v, false));
    } else if (v.explanation) {
      parts.push(...this.one(v, v.explanation));
    }
    this.body.replaceChildren(...parts);
    if (fresh) this.card.scrollTop = 0;
  }

  private chips(v: ExplainView): HTMLElement {
    const row = el("div", "explain-chips");
    for (const a of v.active) row.append(this.conditionChip(a.label, v.mode === "one" && v.id === a.id, () => this.on.select(a.id)));
    if (v.active.length > 1) row.append(this.conditionChip("All", v.mode === "all", () => this.on.select("all")));
    return row;
  }

  private conditionChip(label: string, selected: boolean, onClick: () => void): HTMLElement {
    const b = document.createElement("button");
    b.type = "button";
    b.className = selected ? "condition-chip selected" : "condition-chip";
    b.textContent = label;
    b.setAttribute("aria-pressed", String(selected));
    b.addEventListener("click", onClick);
    return b;
  }

  private one(v: ExplainView, e: ResolvedExplanation): HTMLElement[] {
    const out: HTMLElement[] = [];
    const title = el("div", "explain-title");
    title.append(text("span", "explain-name", v.label), text("span", "explain-status", v.preview ? "not switched on" : v.status));
    out.push(title);
    if (v.provided) out.push(text("p", "explain-provided", `Set by you: ${v.provided.replace(/^set to match /, "matching ")}`));
    out.push(text("p", "explain-what", e.what));

    const where = el("div", "explain-where");
    where.append(text("span", "explain-key", "Where"), ...this.siteChips(e.site));
    out.push(where);

    out.push(text("div", "explain-section", "What happens"));
    const how = el("ol", "explain-how");
    for (const step of e.how) how.append(text("li", "", step));
    out.push(how);

    out.push(text("div", "explain-section", "What it affects, and why"));
    const affects = el("ul", "explain-affects");
    for (const a of e.affects) {
      const li = el("li", "");
      li.append(this.partChip(a.part, false), text("span", "explain-effect", ` ${a.what}`), text("span", "explain-why", `Why: ${a.why}`));
      affects.append(li);
    }
    out.push(affects);

    out.push(text("div", "explain-section", v.preview ? "If you switch it on" : "In this simulation"));
    out.push(this.changes(v));

    out.push(text("div", "explain-section", "Watch"));
    const watch = el("ul", "explain-watch");
    for (const w of e.watch) watch.append(text("li", "", w));
    out.push(watch, this.actions(v, true), text("p", "explain-note", "On the heart: the site pulses; what it acts on is in full colour; knock-on parts (numbers that moved) are half-faded."));
    return out;
  }

  private measure(v: ExplainView, m: MeasureView): HTMLElement[] {
    const out: HTMLElement[] = [];
    const t = m.text;
    const title = el("div", "explain-title");
    const sideWord = m.side === "normal" ? (m.ref.normal ? "normal" : "") : m.side;
    title.append(text("span", "explain-name", t.label), text("span", "explain-status", [`${m.ref.label} ${m.ref.text}${m.ref.unit ? ` ${m.ref.unit}` : ""}`, sideWord].filter(Boolean).join(" · ")));
    out.push(title);
    if (m.provided) out.push(text("p", "explain-provided", `Set by you: ${m.provided.replace(/^set to match /, "matching ")}`));
    if (m.ref.normal && Number.isFinite(m.ref.value)) out.push(rangeBar(m.ref.value, m.ref.normal, m.ref.unit));
    out.push(text("p", "explain-what", t.what));
    const where = el("div", "explain-where");
    where.append(text("span", "explain-key", "Where"), ...this.siteChips(t.site));
    out.push(where);

    const side = m.side === "low" ? t.low : m.side === "high" ? t.high : undefined;
    out.push(text("div", "explain-section", m.side === "normal" ? "This value" : `What a ${m.side} value means`));
    out.push(text("p", "explain-what", side ? side.meaning : m.ref.normal ? `Within the normal range (${m.ref.normal[0]}–${m.ref.normal[1]}${m.ref.unit ? ` ${m.ref.unit}` : ""}): it puts no extra load on the heart.` : "Click a value outside its normal range to see what it does to the heart."));
    // At a normal value, show what a low (or high) one would do, so the card still teaches.
    const shown = side ?? t.low ?? t.high;
    if (shown) {
      out.push(text("div", "explain-section", side ? "What it does, and why" : `If it were ${t.low ? "low" : "high"}`));
      const affects = el("ul", "explain-affects");
      for (const a of shown.affects) {
        const li = el("li", "");
        li.append(this.partChip(a.part, false), text("span", "explain-effect", ` ${a.what}`), text("span", "explain-why", `Why: ${a.why}`));
        affects.append(li);
      }
      out.push(affects);
    }

    out.push(text("div", "explain-section", "In this heart"));
    const here = el("div", "explain-changes");
    if (m.healthyNow === null) here.append(text("p", "explain-pending", "Simulating a healthy heart for comparison…"));
    else if (m.healthyNow) {
      const h = m.healthyNow;
      const table = el("div", "explain-table");
      table.append(text("div", "explain-change-label", h.label), text("div", "explain-change-value num", `healthy ${fmt(h.healthy, h.digits)} → here ${fmt(h.now, h.digits)}${h.unit ? ` ${h.unit}` : ""}`));
      here.append(table);
    }
    if (m.drivers.length) {
      const row = el("div", "explain-chips");
      row.append(text("span", "explain-key", "Acting on it here"));
      for (const d of m.drivers) row.append(this.conditionChip(d.label, false, () => this.on.select(d.id)));
      here.append(row);
    } else if (v.active.length === 0) here.append(text("p", "explain-note", "No condition is switched on: this is the healthy model's value."));
    if (v.changes && v.changes.length && m.provided) {
      here.append(text("p", "explain-note", "Without the value you set, and with it:"));
      const table = el("div", "explain-table");
      for (const c of v.changes.slice(0, MAX_CHANGES)) {
        const label = el("div", "explain-change-label");
        if (c.part) label.append(this.partChip(c.part, false, c.label));
        else label.textContent = c.label;
        table.append(label, text("div", "explain-change-value num", `${fmt(c.before, c.digits)} → ${fmt(c.after, c.digits)}${c.unit ? ` ${c.unit}` : ""} ${c.after > c.before ? "↑" : "↓"}`));
      }
      here.append(table);
    }
    out.push(here);

    if (m.setter) out.push(...this.setControl(m));

    const watch = [...(side?.watch ?? []), ...t.watch];
    out.push(text("div", "explain-section", "Watch"));
    const list = el("ul", "explain-watch");
    for (const w of watch) list.append(text("li", "", w));
    out.push(list, this.actions(v, true));
    return out;
  }

  /** "Set a value": the inputs, a Set button, and the solve's progress or outcome. */
  private setControl(m: MeasureView): HTMLElement[] {
    const heading = text("div", "explain-section", "Set a value");
    const out: HTMLElement[] = [heading];
    const row = el("div", "explain-set");
    const fields = m.setter!.inputs.map((inp, i) => {
      const label = document.createElement("label");
      label.className = "explain-set-field";
      const input = document.createElement("input");
      input.type = "number";
      input.inputMode = "decimal"; // a phone shows its number pad
      input.min = String(inp.min);
      input.max = String(inp.max);
      input.step = String(inp.step);
      input.value = String(m.setter!.values[i]);
      input.setAttribute("aria-label", `${inp.label} (${inp.unit})`);
      // In the compact layout, bring the row to the top of the card: clear of a phone's keyboard and the
      // browser's floating address bar, which otherwise swallows taps on Set. (The wide layout's card does not scroll.)
      input.addEventListener("focus", () => {
        this.card.scrollTop += heading.getBoundingClientRect().top - this.card.getBoundingClientRect().top - 4;
      });
      label.append(text("span", "explain-set-label", inp.label), input, text("span", "vital-unit", inp.unit));
      row.append(label);
      return input;
    });
    const go = document.createElement("button");
    go.type = "button";
    go.className = "explain-button";
    go.textContent = m.solving ? "Setting…" : "Set";
    go.disabled = !!m.solving;
    const submit = () => {
      const values = fields.map((f) => Number(f.value));
      if (values.every(Number.isFinite)) this.on.setValue(values);
    };
    go.addEventListener("click", submit);
    for (const f of fields) f.addEventListener("keydown", (e) => e.key === "Enter" && submit());
    row.append(go);
    out.push(row);
    out.push(
      text(
        "p",
        m.solving ? "explain-pending" : "explain-note",
        m.solving ?? m.solved ?? "The simulator finds the setting that gives this value and adds it as a condition, labelled as set by you, that you can change or switch off.",
      ),
    );
    return out;
  }

  private changes(v: ExplainView): HTMLElement {
    const box = el("div", "explain-changes");
    const caption = v.preview ? `The current heart, and the same heart with ${v.label.toLowerCase()} added:` : `The same heart without ${v.label.toLowerCase()}, and with it:`;
    if (v.changes === null) {
      box.append(text("p", "explain-pending", "Simulating the heart with and without it…"));
      return box;
    }
    if (v.changes.length === 0) {
      box.append(text("p", "explain-note", "No measure moved by a noticeable amount: its effect is in timing, rhythm or the picture, not in these numbers."));
      return box;
    }
    box.append(text("p", "explain-note", caption));
    const table = el("div", "explain-table");
    for (const c of v.changes.slice(0, MAX_CHANGES)) {
      const label = el("div", "explain-change-label");
      if (c.part) label.append(this.partChip(c.part, false, c.label));
      else label.textContent = c.label;
      const value = el("div", "explain-change-value num");
      const arrow = c.after > c.before ? "↑" : "↓";
      value.textContent = `${fmt(c.before, c.digits)} → ${fmt(c.after, c.digits)}${c.unit ? ` ${c.unit}` : ""} ${arrow}`;
      table.append(label, value);
    }
    box.append(table);
    return box;
  }

  private allSites(v: ExplainView): HTMLElement {
    const list = el("ul", "explain-affects");
    for (const s of v.sites) {
      const li = el("li", "");
      li.append(text("span", "explain-name-small", `${s.label}: `), ...this.siteChips(s.site), text("span", "explain-why", ` ${s.tagline}`));
      list.append(li);
    }
    return list;
  }

  private actions(v: ExplainView, showMe: boolean): HTMLElement {
    const row = el("div", "explain-actions");
    if (showMe) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "explain-button";
      b.textContent = "Show me";
      b.title = "Inner parts open in the echo view that cuts through them; outer parts turn to face you";
      b.addEventListener("click", () => this.on.showMe());
      row.append(b);
    }
    const label = document.createElement("label");
    label.className = "explain-toggle";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = v.dim;
    box.addEventListener("change", () => this.on.setDim(box.checked));
    label.append(box, document.createTextNode(" Dim the rest"));
    row.append(label);
    return row;
  }

  /** Site chips, with wall segments folded into one chip (an infarct names a dozen). */
  private siteChips(site: readonly PartKey[]): HTMLElement[] {
    const segments = site.filter((p) => p.startsWith("seg"));
    const chips = site.filter((p) => !p.startsWith("seg")).map((p) => this.partChip(p, true));
    if (segments.length === 1) chips.push(this.partChip(segments[0], true));
    if (segments.length > 1) {
      const b = this.partChip(segments[0], true, `${segments.length} wall segments`, segments);
      b.title = segments.map((p) => partInfo(p).label).join("\n");
      chips.push(b);
    }
    return chips;
  }

  /** A part's name as a button: hover lights only it (or `group`), click turns it toward you. */
  private partChip(part: PartKey, site: boolean, label?: string, group?: PartKey[]): HTMLElement {
    const info = partInfo(part);
    const b = document.createElement("button");
    b.type = "button";
    b.className = `part-chip ${info.kind}${site ? " site" : ""}`;
    if (site) b.append(text("span", "site-dot", ""));
    b.append(document.createTextNode(label ?? info.label));
    if (info.kind === "outside") {
      b.title = "Outside the drawn heart";
      b.disabled = label === undefined;
    } else {
      b.title = "Hover to light only this part; click to show it";
      const lit = group ?? [part];
      b.addEventListener("mouseenter", () => this.on.focus(lit));
      b.addEventListener("mouseleave", () => this.on.focus(null));
      b.addEventListener("focus", () => this.on.focus(lit));
      b.addEventListener("blur", () => this.on.focus(null));
      b.addEventListener("click", () => this.on.showMe(part));
    }
    return b;
  }
}

/** The value against its normal range: a track with the normal band and a marker. */
function rangeBar(value: number, normal: readonly [number, number], unit: string): HTMLElement {
  const [lo, hi] = normal;
  const span = hi - lo || Math.abs(hi) || 1;
  const min = Math.min(lo - 0.8 * span, value), max = Math.max(hi + 0.8 * span, value);
  const pos = (x: number) => `${(100 * (x - min)) / (max - min)}%`;
  const bar = el("div", "range-bar");
  const track = el("div", "range-track");
  const band = el("div", "range-band");
  band.style.left = pos(lo);
  band.style.width = `${(100 * (hi - lo)) / (max - min)}%`;
  const mark = el("div", "range-mark");
  mark.style.left = pos(value);
  track.append(band, mark);
  const labels = el("div", "range-labels");
  labels.append(text("span", "", "low"), text("span", "range-normal", `normal ${lo}–${hi}${unit ? ` ${unit}` : ""}`), text("span", "", "high"));
  bar.append(track, labels);
  bar.setAttribute("role", "img");
  bar.setAttribute("aria-label", `${value} against a normal range of ${lo} to ${hi}`);
  return bar;
}

function el(tag: string, cls: string): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  return e;
}

function text(tag: string, cls: string, content: string): HTMLElement {
  const e = el(tag, cls);
  e.textContent = content;
  return e;
}

const fmt = (x: number, d: number) => (Number.isFinite(x) ? x.toFixed(d) : "–");
