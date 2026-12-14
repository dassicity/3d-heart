// The tour's steps point at things that exist: page ids, control-panel
// folders and controls, card classes, conditions and vitals tiles. Run
// against a recording stand-in for the app (no DOM here); restoring your own
// settings after the tour is checked in the browser (FINDINGS.md M10).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { tourSteps, type TourApp } from "../src/ui/tourSteps";
import { byId } from "../src/variabilities/registry";

const web = resolve(import.meta.dirname, "..");
const read = (p: string) => readFileSync(resolve(web, p), "utf8");
const html = read("index.html");
const source = ["src/ui/panel.ts", "src/ui/conditions.ts", "src/ui/explainPanel.ts", "src/ui/overlay.ts"].map(read).join("\n");

function record() {
  const seen = { ids: new Set<string>(), folders: new Set<string>(), controls: new Set<string>(), selectors: new Set<string>(), conditions: new Set<string>(), tiles: new Set<string>(), modes: new Set<string>(), views: new Set<string>() };
  const app: TourApp = {
    byId: (id) => (seen.ids.add(id), null),
    folder: (t) => (seen.folders.add(t), null),
    control: (n) => (seen.controls.add(n), null),
    showCondition: (id) => void seen.conditions.add(id),
    setColourMode: (m) => void seen.modes.add(m),
    setEchoView: (v) => void seen.views.add(v),
    openEchoReport: () => {},
    explainTile: (id) => void seen.tiles.add(id),
    settle: async () => {},
  };
  return { seen, app };
}

async function walk(kind: "quick" | "full") {
  const { seen, app } = record();
  const g = globalThis as { document?: unknown };
  const had = g.document;
  g.document = { querySelector: (sel: string) => (seen.selectors.add(sel), null) };
  try {
    const steps = tourSteps(kind, app);
    for (const s of steps) {
      await s.before?.();
      s.target?.();
    }
    return { steps, seen };
  } finally {
    g.document = had;
  }
}

describe("the tour", () => {
  it("quick: six steps, a centred welcome first and the replay button last", async () => {
    const { steps } = await walk("quick");
    expect(steps).toHaveLength(6);
    expect(steps[0].target).toBeUndefined();
    expect(steps.at(-1)!.title).toMatch(/replay/i);
  });

  it("full: every quick step, and more", async () => {
    const quick = (await walk("quick")).steps.map((s) => s.title);
    const full = (await walk("full")).steps.map((s) => s.title);
    expect(full.length).toBeGreaterThan(quick.length);
    for (const t of quick) expect(full).toContain(t);
  });

  for (const kind of ["quick", "full"] as const) {
    it(`${kind}: every target and demonstration exists`, async () => {
      const { seen } = await walk(kind);
      expect(seen.ids.size).toBeGreaterThanOrEqual(kind === "full" ? 7 : 4);
      expect(seen.conditions.size + seen.tiles.size).toBeGreaterThanOrEqual(2);
      for (const id of seen.ids) expect(html, `#${id}`).toContain(`id="${id}"`);
      for (const f of seen.folders) expect(source, `folder ${f}`).toContain(`addFolder("${f}")`);
      for (const c of seen.controls) expect(source, `control ${c}`).toContain(`.name("${c}")`);
      for (const sel of seen.selectors) {
        const cls = sel.replace(/^\./, "");
        expect(html.includes(`class="${cls}"`) || source.includes(`"${cls}"`), `selector ${sel}`).toBe(true);
      }
      for (const c of seen.conditions) expect(() => byId(c)).not.toThrow();
      for (const t of seen.tiles) expect(source, `tile ${t}`).toContain(`["${t}"`);
    });
  }

  it("every step's text is short enough for the card", async () => {
    for (const s of (await walk("full")).steps) {
      expect(s.title.length, s.title).toBeLessThanOrEqual(40);
      expect(s.text.length, s.title).toBeLessThanOrEqual(320);
    }
  });
});
