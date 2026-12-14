/**
 * The compact layout (phones, small tablets, short windows): the heart keeps
 * an area of its own that nothing floats over, and everything else sits beside
 * it as one scrolling panel at a time, picked from a row of tabs.
 *
 * The panels are the same elements as in the wide layout, shown one at a time
 * by CSS (`#app[data-tab]`); nothing is rebuilt or moved, so whatever writes to
 * them works unchanged. In the wide layout the tabs are hidden and every panel
 * shows.
 */

/** When the compact layout applies. style.css repeats this query: change both together. */
export const COMPACT = "(max-width: 900px), (max-height: 500px)";

/** The tabs, in order: the id of the panel each one shows, and its label. */
export const TABS = [
  ["panel", "Controls"],
  ["explain", "Explain"],
  ["vitals", "Vitals"],
  ["echo", "Echo"],
  ["charts", "Charts"],
  ["legend", "Legend"],
] as const;

export type TabId = (typeof TABS)[number][0];

export interface Sheet {
  readonly current: TabId;
  show(id: TabId): void;
  /** Show the tab that holds this element, if one does (the heart and the title are always in view). */
  reveal(el: Element): void;
}

/** `onShow` runs whenever a tab is shown, and when the window becomes compact. */
export function mountSheet(bar: HTMLElement, app: HTMLElement, onShow: (id: TabId) => void): Sheet {
  const compact = window.matchMedia(COMPACT);
  let current: TabId = "panel";
  const buttons = new Map<TabId, HTMLButtonElement>();

  const show = (id: TabId) => {
    current = id;
    app.dataset.tab = id;
    for (const [t, b] of buttons) {
      b.setAttribute("aria-selected", String(t === id));
      b.tabIndex = t === id ? 0 : -1; // one tab stop; the arrow keys move along the row
    }
    if (compact.matches) onShow(id);
  };

  for (const [id, label] of TABS) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tab";
    b.textContent = label;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-controls", id);
    b.addEventListener("click", () => show(id));
    buttons.set(id, b);
    bar.append(b);
  }
  bar.addEventListener("keydown", (e) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const i = TABS.findIndex(([id]) => id === current);
    const next = TABS[(i + step + TABS.length) % TABS.length][0];
    show(next);
    buttons.get(next)!.focus();
  });
  compact.addEventListener("change", () => compact.matches && onShow(current));
  show(current);

  return {
    get current() {
      return current;
    },
    show,
    reveal: (el) => {
      const tab = TABS.find(([id]) => document.getElementById(id)?.contains(el));
      if (tab && tab[0] !== current) show(tab[0]);
    },
  };
}
