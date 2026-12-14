// The compact layout (phones): the tabs, the page and the stylesheet name the
// same panels, and the breakpoint is the same in the code and the styles. How
// it looks and scrolls is checked in the browser (FINDINGS.md, phone layout).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { COMPACT, TABS } from "../src/ui/sheet";

const web = resolve(import.meta.dirname, "..");
const html = readFileSync(resolve(web, "index.html"), "utf8");
const css = readFileSync(resolve(web, "src/style.css"), "utf8");

/** The compact rules: from their media query to the landscape one. */
const compact = css.slice(css.indexOf(`@media ${COMPACT} {`), css.indexOf("@media (max-width: 900px) and (orientation: landscape)"));

describe("the compact layout", () => {
  it("has one breakpoint: style.css uses the query in sheet.ts", () => {
    expect(css).toContain(`@media ${COMPACT} {`);
    expect(compact.length).toBeGreaterThan(0);
  });

  it("every tab shows a panel that is on the page", () => {
    for (const [id] of TABS) {
      expect(html, id).toContain(`id="${id}"`);
      expect(compact, id).toContain(`[data-tab="${id}"] #${id}`);
    }
  });

  it("every card on the page has a tab, so none is out of reach on a phone", () => {
    const tabs = new Set<string>(TABS.map(([id]) => id));
    const cards = [...html.matchAll(/<section id="([\w-]+)" class="overlay/g)].map((m) => m[1]);
    expect(cards.length).toBeGreaterThan(0);
    for (const id of cards) expect(tabs.has(id), id).toBe(true);
  });

  it("the value field is at least 16 px, or iPhone Safari zooms the page into it", () => {
    const size = /\.explain-set-field input \{[^}]*font-size: (\d+)px/.exec(compact);
    expect(Number(size?.[1])).toBeGreaterThanOrEqual(16);
  });
});
