/**
 * The guided tour: a welcome card that offers a quick or a full tour, and a
 * spotlight that walks through the screen step by step.
 *
 * Each step names an element to spotlight (or none, for a centred card), a
 * title and a short text, and may first do something to demonstrate it
 * (switch a condition on, open an echo view). The scrim dims everything
 * except the spotlit element; the card sits beside it and follows it if the
 * layout moves. Escape skips, the arrow keys step. A step whose element is
 * missing or hidden is skipped; in the compact layout the tab that holds it
 * is shown first.
 *
 * LightScope: flat white card, hairline border, 16 px radius, ink scrim, no
 * shadows; the step's Next is the screen's one pink action while the tour is
 * open (the scrim covers everything else).
 */
export interface TourStep {
  /** The element(s) to spotlight, as one box; none: a centred card. */
  target?: () => Target | null;
  title: string;
  text: string;
  /** Run before the step shows (may wait, e.g. for a simulation to settle). */
  before?: () => void | Promise<void>;
}

export type TourKind = "quick" | "full";

/** One element, or several spotlit together (a menu's title and its drop-down). */
export type Target = Element | readonly Element[];

const PAD = 6;
const GAP = 12;
const CARD_W = 320;

export class Tour {
  private readonly layer = document.createElement("div");
  private readonly scrim: HTMLElement[] = [];
  private readonly ring = document.createElement("div");
  private readonly card = document.createElement("div");
  private steps: TourStep[] = [];
  private index = 0;
  private frame = 0;
  private onEnd: (() => void) | null = null;
  private readonly keys = (e: KeyboardEvent) => {
    if (e.key === "Escape") this.end();
    else if (e.key === "ArrowRight") void this.go(this.index + 1, 1);
    else if (e.key === "ArrowLeft") void this.go(this.index - 1, -1);
  };

  /** `reveal` brings an element into view before it is spotlit (shows its tab in the compact layout). */
  constructor(private readonly reveal: (el: Element) => void = () => {}) {
    this.layer.className = "tour-layer";
    this.layer.hidden = true;
    for (let i = 0; i < 4; i++) {
      const s = document.createElement("div");
      s.className = "tour-scrim";
      this.scrim.push(s);
      this.layer.append(s);
    }
    this.ring.className = "tour-ring";
    this.card.className = "tour-card";
    this.card.setAttribute("role", "dialog");
    this.card.setAttribute("aria-live", "polite");
    this.layer.append(this.ring, this.card);
    document.body.append(this.layer);
  }

  get running(): boolean {
    return !this.layer.hidden;
  }

  /** Offer the tour: quick, full, or not now. */
  welcome(choose: (kind: TourKind | null) => void): void {
    this.open();
    this.card.replaceChildren(
      text("div", "tour-title", "Welcome to the heart simulator"),
      text("p", "tour-text", "A beating heart run on textbook physiology. Switch conditions on, or set a value such as an ejection fraction, and see what it does to the heart and why."),
      text("p", "tour-text", "Would you like a tour?"),
      buttons([
        ["Quick tour · 1 minute", "tour-primary", () => choose("quick")],
        ["Full tour · 5 minutes", "tour-secondary", () => choose("full")],
        ["Not now", "tour-quiet", () => {
          this.close();
          choose(null);
        }],
      ]),
    );
    (this.card.querySelector("button") as HTMLButtonElement | null)?.focus();
    this.follow(null);
  }

  start(steps: TourStep[], onEnd: () => void): void {
    this.steps = steps;
    this.onEnd = onEnd;
    this.open();
    void this.go(0, 1);
  }

  /** End the tour (finished or skipped). */
  end(): void {
    if (!this.running) return;
    this.close();
    const done = this.onEnd;
    this.onEnd = null;
    done?.();
  }

  private open(): void {
    this.layer.hidden = false;
    document.addEventListener("keydown", this.keys);
    cancelAnimationFrame(this.frame);
  }

  private close(): void {
    this.layer.hidden = true;
    document.removeEventListener("keydown", this.keys);
    cancelAnimationFrame(this.frame);
  }

  /** Show step `i`, skipping (in direction `dir`) any whose target is missing or hidden. */
  private async go(i: number, dir: 1 | -1): Promise<void> {
    if (i >= this.steps.length) return this.end();
    if (i < 0) return;
    const step = this.steps[i];
    this.index = i;
    this.card.replaceChildren(text("p", "tour-text", "…"));
    await step.before?.();
    if (!this.running || this.index !== i) return;
    const target = step.target?.() ?? null;
    if (target) this.reveal(first(target));
    if (step.target && (!target || !visible(target))) return this.go(i + dir, dir);
    if (target) first(target).scrollIntoView({ block: "nearest", inline: "nearest" });
    const n = this.steps.length;
    this.card.replaceChildren(
      text("div", "tour-step", `${i + 1} of ${n}`),
      text("div", "tour-title", step.title),
      text("p", "tour-text", step.text),
      buttons([
        ...(i > 0 ? ([["Back", "tour-secondary", () => void this.go(i - 1, -1)]] as const) : []),
        [i === n - 1 ? "Finish" : "Next", "tour-primary", () => void this.go(i + 1, 1)],
        ...(i < n - 1 ? ([["Skip tour", "tour-quiet", () => this.end()]] as const) : []),
      ]),
    );
    (this.card.querySelector(".tour-primary") as HTMLButtonElement | null)?.focus();
    this.follow(target);
  }

  /** Keep the card and the spotlight in place while the layout moves (panels open, the page scrolls, the phone turns). */
  private follow(target: Target | null): void {
    cancelAnimationFrame(this.frame);
    const step = () => {
      this.place(target);
      this.frame = requestAnimationFrame(step);
    };
    step();
  }

  /** Spotlight `target` (or nothing) and put the card beside it, inside the window. */
  private place(target: Target | null): void {
    const W = window.innerWidth, H = window.innerHeight;
    const cardW = Math.min(CARD_W, W - 2 * GAP);
    this.card.style.width = `${cardW}px`;
    const cardH = this.card.offsetHeight;
    if (!target) {
      this.setScrim(null);
      this.ring.hidden = true;
      this.card.style.left = `${(W - cardW) / 2}px`;
      this.card.style.top = `${Math.max(GAP, (H - cardH) / 2)}px`;
      return;
    }
    const r = rectOf(target);
    const box = { left: r.left - PAD, top: r.top - PAD, right: r.right + PAD, bottom: r.bottom + PAD };
    this.setScrim(box);
    this.ring.hidden = false;
    Object.assign(this.ring.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.right - box.left}px`, height: `${box.bottom - box.top}px` });
    // Right of the target if it fits, else left, else below, else above; clamped to the window.
    let x: number, y: number;
    if (box.right + GAP + cardW <= W) [x, y] = [box.right + GAP, box.top];
    else if (box.left - GAP - cardW >= 0) [x, y] = [box.left - GAP - cardW, box.top];
    else if (box.bottom + GAP + cardH <= H) [x, y] = [box.left, box.bottom + GAP];
    else [x, y] = [box.left, box.top - GAP - cardH];
    this.card.style.left = `${clamp(x, GAP, W - cardW - GAP)}px`;
    this.card.style.top = `${clamp(y, GAP, H - cardH - GAP)}px`;
  }

  /** Four rectangles around the hole (or one covering everything). */
  private setScrim(hole: { left: number; top: number; right: number; bottom: number } | null): void {
    const W = window.innerWidth, H = window.innerHeight;
    const rects = hole
      ? [
          [0, 0, W, Math.max(0, hole.top)],
          [0, hole.bottom, W, Math.max(0, H - hole.bottom)],
          [0, hole.top, Math.max(0, hole.left), hole.bottom - hole.top],
          [hole.right, hole.top, Math.max(0, W - hole.right), hole.bottom - hole.top],
        ]
      : [[0, 0, W, H], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    rects.forEach(([x, y, w, h], i) => Object.assign(this.scrim[i].style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` }));
  }
}

const all = (t: Target): readonly Element[] => (t instanceof Element ? [t] : t);
const first = (t: Target): Element => all(t)[0];

function visible(t: Target): boolean {
  return all(t).some((e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden";
  });
}

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The part of an element that its scrolling ancestors let show. */
function shownRect(e: Element): Box {
  const r = e.getBoundingClientRect();
  const box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
    if (getComputedStyle(p).overflowY === "visible") continue;
    const c = p.getBoundingClientRect();
    box.left = Math.max(box.left, c.left);
    box.top = Math.max(box.top, c.top);
    box.right = Math.min(box.right, c.right);
    box.bottom = Math.min(box.bottom, c.bottom);
  }
  return box;
}

/** The box around what shows of every element of the target. */
function rectOf(t: Target): Box {
  const shown = all(t).map(shownRect).filter((r) => r.right > r.left && r.bottom > r.top);
  const rects = shown.length > 0 ? shown : all(t).map((e) => e.getBoundingClientRect());
  return {
    left: Math.min(...rects.map((r) => r.left)),
    top: Math.min(...rects.map((r) => r.top)),
    right: Math.max(...rects.map((r) => r.right)),
    bottom: Math.max(...rects.map((r) => r.bottom)),
  };
}

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

function text(tag: string, cls: string, content: string): HTMLElement {
  const e = document.createElement(tag);
  e.className = cls;
  e.textContent = content;
  return e;
}

function buttons(list: readonly (readonly [string, string, () => void])[]): HTMLElement {
  const row = document.createElement("div");
  row.className = "tour-buttons";
  for (const [label, cls, onClick] of list) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.textContent = label;
    b.addEventListener("click", onClick);
    row.append(b);
  }
  return row;
}
