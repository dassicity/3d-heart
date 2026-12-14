// Explain mode: every variability has a plain-language explanation that names
// every part the model changes, under every setting worth checking.
import { describe, expect, it } from "vitest";
import { EXPLANATIONS } from "../src/explain";
import { coverageProblems } from "../src/explain/coverage";
import { modelParts, partsOfPath } from "../src/explain/modelParts";
import { covers, partInfo } from "../src/explain/parts";
import { changes, runPair, type Change } from "../src/explain/consequences";
import { explainLevels } from "../src/explain/levels";
import { lineText } from "../src/explain/types";
import { GROUPS, REGISTRY, byId } from "../src/variabilities/registry";
import { resolveSettings } from "../src/variabilities/types";

describe("explanations", () => {
  it("exist for every variability, and only for them", () => {
    const ids = new Set(REGISTRY.map((v) => v.id));
    expect(Object.keys(EXPLANATIONS).filter((id) => !ids.has(id))).toEqual([]);
    expect(REGISTRY.filter((v) => !EXPLANATIONS[v.id]).map((v) => v.id)).toEqual([]);
  });

  for (const group of GROUPS) {
    describe(group, () => {
      for (const v of REGISTRY.filter((x) => x.group === group)) {
        it(`${v.label}: complete, plain, and names every part the model changes`, () => {
          const e = EXPLANATIONS[v.id];
          expect(e, "missing explanation").toBeDefined();
          expect(e.tagline.length, "tagline").toBeLessThanOrEqual(40);
          expect(e.what.length, "what").toBeGreaterThan(30);
          expect(e.how.length, "how").toBeGreaterThanOrEqual(2);
          expect(e.affects.length, "affects").toBeGreaterThanOrEqual(1);
          expect(e.watch.length, "watch").toBeGreaterThanOrEqual(1);
          const text = [e.tagline, e.what, ...e.how.map(lineText), ...e.watch.map(lineText), ...e.affects.flatMap((a) => [a.what, a.why])].join(" ");
          expect(text).not.toMatch(/reconstruct/i);
          expect(coverageProblems(v, e).map((p) => `${p.case}: ${p.message}`)).toEqual([]);
        });
      }
    });
  }
});

describe("parts the model changes", () => {
  it("maps parameters to the parts they belong to", () => {
    expect(partsOfPath("circulation.valves.aortic.areaClosed", 0.5)).toEqual(["aortic"]);
    expect(partsOfPath("circulation.segments.contractility.12", 0)).toEqual(["seg13"]);
    expect(partsOfPath("circulation.rhythm.conduction", "lbbb")).toEqual(["leftBundle"]);
    expect(partsOfPath("circulation.rhythm.wpwSite", "ap-left-lateral")).toEqual(["site:ap-left-lateral"]);
    expect(partsOfPath("circulation.resistances.systemic", 1.2)).toEqual(["bodyArteries"]);
  });

  it("follows the settings: chronic remodelling reaches the LV, an infarct its territory", () => {
    const ar = byId("aortic-regurgitation");
    expect(modelParts(ar, resolveSettings(ar, { course: "acute" }))).toEqual(["aortic"]);
    expect(modelParts(ar, resolveSettings(ar))).toEqual(expect.arrayContaining(["aortic", "lv", "blood"]));
    const mi = byId("myocardial-infarction");
    const parts = modelParts(mi, resolveSettings(mi));
    expect(parts.some((p) => p.startsWith("seg"))).toBe(true);
  });

  it("knows which parts contain which", () => {
    expect(covers(["lv"], "seg7")).toBe(true);
    expect(covers(["septum"], "seg8")).toBe(true);
    expect(covers(["rv"], "seg7")).toBe(false);
    expect(covers(["aorta"], "aorticIsthmus")).toBe(true);
    expect(partInfo("seg17").label).toMatch(/apex/);
  });
});

describe("what changed in this simulation (with vs without)", () => {
  const change = (id: string, settings = {}) => {
    const v = byId(id);
    const r = runPair({ key: id, without: [], with: [{ id, settings: resolveSettings(v, settings) }], heartRate: 70 });
    return changes(r.before, r.after);
  };
  const find = (cs: Change[], label: string) => cs.find((c) => c.label === label);

  it("aortic regurgitation: wider pulse pressure, lower diastolic pressure, a bigger LV", () => {
    const cs = change("aortic-regurgitation", { severity: "severe" });
    expect(find(cs, "Pulse pressure")!.after).toBeGreaterThan(find(cs, "Pulse pressure")!.before + 20);
    expect(find(cs, "Diastolic pressure")!.after).toBeLessThan(find(cs, "Diastolic pressure")!.before);
    expect(find(cs, "LV end-diastolic volume")!.after).toBeGreaterThan(find(cs, "LV end-diastolic volume")!.before + 50);
    expect(find(cs, "Aortic leak (share of each beat)")).toBeDefined();
  });

  it("mitral stenosis: a higher LA pressure and gradient, and pulmonary hypertension", () => {
    const cs = change("mitral-stenosis", { severity: "severe" });
    expect(find(cs, "LA pressure")!.after).toBeGreaterThan(find(cs, "LA pressure")!.before + 8);
    expect(find(cs, "Mitral mean gradient")!.after).toBeGreaterThan(8);
    expect(find(cs, "Pulmonary artery pressure (mean)")).toBeDefined();
  });

  it("left bundle branch block: a wide QRS and a later start to ejection", () => {
    const cs = change("bundle-branch-block", { type: "lbbb" });
    expect(find(cs, "QRS width (ventricular activation)")!.after).toBeGreaterThan(130);
    expect(find(cs, "Delay from QRS to ejection")!.after).toBeGreaterThan(find(cs, "Delay from QRS to ejection")!.before);
  });

  it("lists only noticeable changes, largest first", () => {
    const cs = change("aortic-stenosis", { severity: "severe" });
    expect(cs.every((c) => c.size >= 1)).toBe(true);
    for (let i = 1; i < cs.length; i++) expect(cs[i - 1].size).toBeGreaterThanOrEqual(cs[i].size);
  });
});

describe("what glows", () => {
  const settings = (id: string, s = {}) => resolveSettings(byId(id), s);

  it("pulses the site and lights what it affects, including knock-on parts", () => {
    const levels = explainLevels(["aortic-regurgitation"], (id) => settings(id), ["la"]);
    expect(levels.get("aortic")).toBe(2);
    expect(levels.get("lv")).toBe(1);
    expect(levels.get("la")).toBe(0.5); // a knock-on part, drawn half-faded
  });

  it("follows the settings: a left bundle branch block lights the left bundle, a right one the right", () => {
    expect(explainLevels(["bundle-branch-block"], (id) => settings(id, { type: "lbbb" })).get("leftBundle")).toBe(2);
    expect(explainLevels(["bundle-branch-block"], (id) => settings(id, { type: "rbbb" })).get("rightBundle")).toBe(2);
  });

  it("never demotes one condition's site below another's affected level", () => {
    const levels = explainLevels(["mitral-stenosis", "atrial-fibrillation"], (id) => settings(id));
    expect(levels.get("mitral")).toBe(2);
    expect(levels.get("la")).toBe(2);
  });
});
