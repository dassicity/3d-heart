/**
 * Live charts from the simulation recorder: a Wiggers-style pressure chart,
 * chamber volumes, and the LV pressure–volume loop.
 *
 * Pressure and volume get separate charts (never two y-scales on one). Series
 * colours follow the chamber where they can — LV orange and RV blue, as in the
 * 3-D side view — and every line is direct-labelled at its end, with a live
 * legend on hover. Text wears ink tokens; the series colour sits on a mark.
 */
import uPlot from "uplot";
import "uplot/dist/uPlot.min.css";
import type { Channel, Recorder } from "../sim/recorder";
import { token } from "../render/theme";

/** Seconds of history shown. */
const WINDOW = 3;
/** Plot every Nth 1 kHz sample. */
const DECIMATE = 4;
const ECG_H = 70;
const PRESSURE_H = 92;
const VOLUME_H = 70;
const PV_H = 112;

interface SeriesDef {
  channel: Channel;
  label: string;
  colourToken: string;
}

const PRESSURE: SeriesDef[] = [
  { channel: "pLV", label: "LV", colourToken: "--series-2" },
  { channel: "pAo", label: "Aorta", colourToken: "--series-1" },
  { channel: "pLA", label: "LA", colourToken: "--series-3" },
];

const VOLUME: SeriesDef[] = [
  { channel: "vLV", label: "LV", colourToken: "--series-2" },
  { channel: "vRV", label: "RV", colourToken: "--series-1" },
  { channel: "vLA", label: "LA", colourToken: "--series-3" },
];

const ECG: SeriesDef[] = [{ channel: "ecg", label: "ECG", colourToken: "--ink-body" }];

export class LiveCharts {
  private readonly ecg: uPlot;
  private readonly pressure: uPlot;
  private readonly volume: uPlot;
  private readonly pv: PvLoop;

  constructor(container: HTMLElement) {
    container.replaceChildren();
    // Content width: the card's padding is not drawable.
    const width = () => {
      const cs = getComputedStyle(container);
      // Zero while the card is hidden (another tab of the compact layout): it is sized when shown.
      return Math.max(0, container.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    };
    // One trace: the title names it, so no legend box and no end label.
    this.ecg = strip(section(container, "ECG", "synthetic, lead II-like"), ECG, width(), ECG_H, 0, { fixed: [-0.6, 1.4], single: true });
    this.pressure = strip(section(container, "Pressure", "mmHg"), PRESSURE, width(), PRESSURE_H, 20);
    this.volume = strip(section(container, "Volume", "mL"), VOLUME, width(), VOLUME_H, 50);
    this.pv = new PvLoop(section(container, "LV pressure–volume loop", ""), width(), PV_H);
    new ResizeObserver(() => {
      const w = width();
      this.ecg.setSize({ width: w, height: ECG_H });
      this.pressure.setSize({ width: w, height: PRESSURE_H });
      this.volume.setSize({ width: w, height: VOLUME_H });
      this.pv.resize(w);
    }).observe(container);
  }

  update(rec: Recorder): void {
    const now = rec.latestTime;
    if (!Number.isFinite(now)) return;
    const w = rec.window(now - WINDOW, now + 1e-9, ["ecg", "pLV", "pAo", "pLA", "vLV", "vRV", "vLA"]);
    const n = Math.ceil(w.t.length / DECIMATE);
    const pick = (a: Float64Array) => {
      const out = new Float64Array(n);
      for (let i = 0; i < n; i++) out[i] = a[i * DECIMATE];
      return out;
    };
    const x = pick(w.t).map((t) => t - now);
    // The ECG keeps full 1 kHz resolution: its QRS is only ~80 ms wide.
    this.ecg.setData([w.t.map((t) => t - now), w.ecg]);
    this.pressure.setData([x, ...PRESSURE.map((s) => pick(w[s.channel as "pLV"]))]);
    this.volume.setData([x, ...VOLUME.map((s) => pick(w[s.channel as "vLV"]))]);

    // PV loop: the last two beats' worth of samples.
    const pvWindow = rec.window(now - 2, now + 1e-9, ["pLV", "vLV"]);
    this.pv.draw(pvWindow.vLV, pvWindow.pLV);
  }
}

function section(parent: HTMLElement, title: string, unit: string): HTMLElement {
  const box = document.createElement("div");
  box.className = "chart";
  const h = document.createElement("div");
  h.className = "chart-title";
  h.textContent = title;
  if (unit) {
    const u = document.createElement("span");
    u.className = "chart-unit";
    u.textContent = ` · ${unit}`;
    h.append(u);
  }
  const plot = document.createElement("div");
  box.append(h, plot);
  parent.append(box);
  return plot;
}

/**
 * A scrolling time strip: x is seconds before now; y auto-ranged in `step`
 * units from 0, or `fixed`. A `single`-series strip has no legend or end labels.
 */
function strip(el: HTMLElement, series: SeriesDef[], width: number, height: number, step: number, opt: { fixed?: [number, number]; single?: boolean } = {}): uPlot {
  const ink = token("--ink-body");
  const muted = token("--ink-secondary");
  const grid = token("--border-light");
  const font = `11px ${token("--font")}`; // whole pixels: uPlot misreads "10.5px" on high-density screens
  const colours = series.map((s) => token(s.colourToken));

  const opts: uPlot.Options = {
    width,
    height,
    padding: [6, opt.single ? 14 : 44, 0, 0], // right padding holds the end labels (and half of "now")
    scales: {
      x: { time: false, range: [-WINDOW, 0] },
      y: { range: opt.fixed ? () => opt.fixed! : (_u, _min, max) => [0, Math.max(step, Math.ceil(max / step) * step)] },
    },
    axes: [
      {
        stroke: muted, font, size: 22, gap: 4,
        grid: { show: false }, ticks: { show: false },
        values: (_u, vals) => vals.map((v) => (v === 0 ? "now" : `${v.toFixed(0)} s`)),
        incrs: [1],
      },
      {
        stroke: muted, font, size: 30, gap: 4,
        grid: { stroke: grid, width: 1 }, ticks: { show: false },
      },
    ],
    series: [
      { label: "t", value: (_u, v) => (v == null ? "–" : `${v.toFixed(2)} s`) },
      ...series.map((s, i) => ({ label: s.label, stroke: colours[i], width: opt.single ? 1.5 : 2, points: { show: false } })),
    ],
    legend: { show: !opt.single, live: true },
    cursor: { drag: { x: false, y: false }, points: { size: 7 } },
    hooks: {
      // Direct labels at each line's end: a colour dot, then ink text.
      draw: [
        (u) => {
          if (opt.single) return;
          const ctx = u.ctx;
          const dpr = devicePixelRatio;
          ctx.save();
          ctx.font = `${11 * dpr}px ${token("--font")}`;
          ctx.textBaseline = "middle";
          ctx.textAlign = "left"; // the axes leave it at "right"
          const xEnd = u.bbox.left + u.bbox.width;
          const placed: number[] = [];
          series.forEach((s, i) => {
            const data = u.data[i + 1] as number[];
            if (!data || data.length === 0) return;
            let y = u.valToPos(data[data.length - 1], "y", true);
            for (const p of placed) if (Math.abs(y - p) < 12 * dpr) y = p + 12 * dpr; // nudge overlaps
            placed.push(y);
            ctx.fillStyle = colours[i];
            ctx.beginPath();
            ctx.arc(xEnd + 7 * dpr, y, 3 * dpr, 0, 2 * Math.PI);
            ctx.fill();
            ctx.fillStyle = ink;
            ctx.fillText(s.label, xEnd + 13 * dpr, y);
          });
          ctx.restore();
        },
      ],
    },
  };
  return new uPlot(opts, [[], ...series.map(() => [])], el);
}

/** The LV pressure–volume loop on a plain canvas, with a nearest-point readout on hover. */
class PvLoop {
  private readonly canvas = document.createElement("canvas");
  private readonly tip = document.createElement("div");
  private v: Float64Array = new Float64Array(0);
  private p: Float64Array = new Float64Array(0);
  private hover: number | null = null;
  private box = { x0: 0, y0: 0, x1: 0, y1: 0, vMax: 1, pMax: 1 };

  constructor(parent: HTMLElement, width: number, private readonly height: number) {
    parent.classList.add("pv-loop");
    this.tip.className = "pv-tip";
    parent.append(this.canvas, this.tip);
    this.resize(width);
    this.canvas.addEventListener("mousemove", (e) => {
      const r = this.canvas.getBoundingClientRect();
      this.hover = this.nearest(e.clientX - r.left, e.clientY - r.top);
      this.render();
    });
    this.canvas.addEventListener("mouseleave", () => {
      this.hover = null;
      this.render();
    });
  }

  resize(width: number): void {
    const dpr = devicePixelRatio;
    this.canvas.width = width * dpr;
    this.canvas.height = this.height * dpr;
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.render();
  }

  draw(v: Float64Array, p: Float64Array): void {
    this.v = v;
    this.p = p;
    this.render();
  }

  private render(): void {
    const ctx = this.canvas.getContext("2d")!;
    const dpr = devicePixelRatio;
    const W = this.canvas.width, H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);
    const vMax = Math.max(50, Math.ceil(Math.max(...this.v, 0) / 50) * 50);
    const pMax = Math.max(20, Math.ceil(Math.max(...this.p, 0) / 20) * 20);
    const x0 = 34 * dpr, y0 = H - 18 * dpr, x1 = W - 8 * dpr, y1 = 6 * dpr;
    this.box = { x0, y0, x1, y1, vMax, pMax };
    const X = (v: number) => x0 + ((x1 - x0) * v) / vMax;
    const Y = (p: number) => y0 - ((y0 - y1) * p) / pMax;

    ctx.font = `${10.5 * dpr}px ${token("--font")}`;
    ctx.fillStyle = token("--ink-secondary");
    ctx.strokeStyle = token("--border-light");
    ctx.lineWidth = dpr;
    for (const p of [0, pMax / 2, pMax]) {
      ctx.beginPath();
      ctx.moveTo(x0, Y(p));
      ctx.lineTo(x1, Y(p));
      ctx.stroke();
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(p.toFixed(0), x0 - 4 * dpr, Y(p));
    }
    ctx.textBaseline = "top";
    ([[0, "left"], [vMax / 2, "center"], [vMax, "right"]] as const).forEach(([v, align]) => {
      ctx.textAlign = align;
      ctx.fillText(`${v.toFixed(0)} mL`, X(v), y0 + 4 * dpr);
    });

    if (this.v.length > 1) {
      ctx.strokeStyle = token("--series-2");
      ctx.lineWidth = 2 * dpr;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(X(this.v[0]), Y(this.p[0]));
      for (let i = 1; i < this.v.length; i++) ctx.lineTo(X(this.v[i]), Y(this.p[i]));
      ctx.stroke();
      // Current state: a marker with a surface ring.
      const k = this.v.length - 1;
      ctx.fillStyle = token("--series-2");
      ctx.strokeStyle = token("--surface");
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath();
      ctx.arc(X(this.v[k]), Y(this.p[k]), 4 * dpr, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }

    if (this.hover !== null && this.hover < this.v.length) {
      const i = this.hover;
      this.tip.textContent = `${this.v[i].toFixed(0)} mL · ${this.p[i].toFixed(0)} mmHg`;
      this.tip.style.display = "block";
      ctx.fillStyle = token("--ink");
      ctx.beginPath();
      ctx.arc(X(this.v[i]), Y(this.p[i]), 3.5 * dpr, 0, 2 * Math.PI);
      ctx.fill();
    } else {
      this.tip.style.display = "none";
    }
  }

  private nearest(cx: number, cy: number): number | null {
    const dpr = devicePixelRatio;
    const { x0, y0, x1, y1, vMax, pMax } = this.box;
    let best = -1, bestD = 18 * dpr; // hit radius larger than the mark
    for (let i = 0; i < this.v.length; i++) {
      const x = x0 + ((x1 - x0) * this.v[i]) / vMax, y = y0 - ((y0 - y1) * this.p[i]) / pMax;
      const d = Math.hypot(x - cx * dpr, y - cy * dpr);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best < 0 ? null : best;
  }
}
