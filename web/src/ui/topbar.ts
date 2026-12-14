/**
 * The top bar, above the heart: the simulation strip (play/pause, heart rate,
 * speed, reset) always open, and the view settings (Display, Surfaces, Cut
 * plane & echo views, View) as a row of menus, each dropping its controls
 * below it, one open at a time.
 *
 * They stay folders of the one control panel, moved in the page rather than
 * rebuilt, so everything that reads, opens or restores them works unchanged.
 * In the compact layout (sheet.ts) they go back into the panel.
 */
import type GUI from "lil-gui";
import { COMPACT } from "./sheet";

export const SIMULATION = "Simulation";
export const VIEW_MENUS = ["Display", "Surfaces", "Cut plane & echo views", "View"] as const;

export interface TopBar {
  /** The view-setting menus (closed by a reset). */
  menus: GUI[];
  /** What to spotlight for a folder: a menu's title and its open drop-down together. */
  spotlight(folder: GUI): Element | Element[];
}

export function mountTopBar(bar: HTMLElement, gui: GUI, app: HTMLElement): TopBar {
  const find = (title: string) => {
    const f = gui.folders.find((g) => g._title === title);
    if (!f) throw new Error(`no '${title}' folder`);
    return f;
  };
  const sim = find(SIMULATION);
  const menus = VIEW_MENUS.map(find);

  const strip = document.createElement("div");
  strip.className = "topbar-sim";
  strip.setAttribute("aria-label", "Simulation");
  const row = document.createElement("div");
  row.className = "topbar-menus";
  row.setAttribute("aria-label", "View settings");
  bar.append(strip, row);

  const compact = window.matchMedia(COMPACT);
  const inBar = (f: GUI) => bar.contains(f.domElement);
  // The panel starts below the bar (CSS reads --topbar-h).
  const offset = () => app.style.setProperty("--topbar-h", compact.matches ? "0px" : `${bar.offsetHeight + 8}px`);
  const place = () => {
    if (!compact.matches) {
      sim.open();
      strip.append(sim.domElement);
      row.append(...menus.map((m) => m.domElement));
    } else {
      // Back into the panel, in their places: Simulation first, the view settings last.
      gui.$children.prepend(sim.domElement);
      gui.$children.append(...menus.map((m) => m.domElement));
      gui.open(); // its title bar is hidden there: the Controls tab opens it
    }
    bar.hidden = compact.matches;
    offset();
  };

  for (const m of menus) {
    m.close();
    m.onOpenClose((g) => {
      if (g === m && !m._closed && inBar(m)) for (const o of menus) if (o !== m) o.close();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") for (const m of menus) if (inBar(m)) m.close();
  });
  compact.addEventListener("change", place);
  new ResizeObserver(offset).observe(bar);
  place();

  return {
    menus,
    spotlight: (f) => (menus.includes(f) && inBar(f) && !f._closed ? [f.domElement, f.$children] : f.domElement),
  };
}
