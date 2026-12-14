/**
 * The echo report card: the simulated heart's echo measurements, grouped as a
 * structured report, each flagged when outside its normal range.
 *
 * Collapsed by default (a <details> card) so the charts stay in view.
 */
import { flag, groupRows, type EchoRow } from "../echo/report";
import { ECHO_ROW_MEASUREMENT, rowSide, type ValueRef } from "../explain/measurements";

const fmt = (x: number, digits: number) => (Number.isFinite(x) ? x.toFixed(digits) : "–");

export class EchoPanel {
  private readonly details: HTMLDetailsElement;
  private readonly body: HTMLElement;
  private readonly summary: HTMLElement;

  /** A row was clicked: explain its value. */
  onPick: ((ref: ValueRef) => void) | null = null;

  constructor(el: HTMLElement) {
    this.details = document.createElement("details");
    this.details.className = "echo-details";
    this.summary = document.createElement("summary");
    this.summary.className = "overlay-heading echo-summary";
    this.body = document.createElement("div");
    this.body.className = "echo-body";
    this.details.append(this.summary, this.body);
    el.replaceChildren(this.details);
    this.setTitle(false);
  }

  /** True while the card is open (measurements are only worth computing then). */
  get open(): boolean {
    return this.details.open;
  }

  /** Open or close the card (the tour opens it to show it). */
  setOpen(open: boolean): void {
    this.details.open = open;
  }

  onToggle(listener: () => void): void {
    this.details.addEventListener("toggle", listener);
  }

  render(rows: readonly EchoRow[], averaged: boolean): void {
    this.setTitle(averaged);
    const table = document.createElement("div");
    table.className = "echo-table";
    const cell = (text: string, cls: string) => {
      const d = document.createElement("div");
      d.className = cls;
      d.textContent = text;
      return d;
    };
    for (const [group, list] of groupRows(rows)) {
      table.append(cell(group, "echo-group"));
      for (const r of list) {
        const label = cell(r.label, this.onPick ? "echo-label pickable" : "echo-label");
        label.title = [r.normal ? `Normal ${r.normal[0]}–${r.normal[1]}${r.unit ? ` ${r.unit}` : ""}` : "", r.method].filter(Boolean).join(" · ");
        const value = document.createElement("div");
        value.className = "echo-value num";
        value.textContent = fmt(r.value, r.digits);
        const f = flag(r);
        if (f) {
          const mark = document.createElement("span");
          mark.className = "echo-flag";
          mark.textContent = ` ${f}`;
          mark.title = f === "↑" ? "Above the normal range" : "Below the normal range";
          value.append(mark);
        }
        if (r.unit) {
          const u = document.createElement("span");
          u.className = "vital-unit";
          u.textContent = ` ${r.unit}`;
          value.append(u);
        }
        table.append(label, value);
        const measurement = ECHO_ROW_MEASUREMENT[r.id];
        if (this.onPick && measurement) {
          const pick = () => this.onPick!({ id: r.id, measurement, label: r.label, unit: r.unit, value: r.value, text: fmt(r.value, r.digits), normal: r.normal, side: rowSide(r.id, r.value, r.normal) });
          for (const c of [label, value]) {
            c.classList.add("pickable");
            c.addEventListener("click", pick);
          }
          label.title += " · click to explain this value";
        }
      }
    }
    const note = document.createElement("div");
    note.className = "legend-note";
    note.textContent = "Measured on the simulated heart like a scanner: M-mode at the mitral leaflet tips (PLAX), Doppler from the flows. ↑↓ outside the adult normal range; hover a label for the range.";
    this.body.replaceChildren(table, note);
  }

  private setTitle(averaged: boolean): void {
    this.summary.textContent = `Echo report · ${averaged ? "20 s average" : "last beat"}`;
  }
}
