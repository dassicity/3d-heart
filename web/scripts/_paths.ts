import { REGISTRY } from "../src/variabilities/registry";
import { resolveSettings } from "../src/variabilities/types";
const all = new Map<string, Set<string>>();
for (const v of REGISTRY) {
  const cases = [{}, ...v.hallmarks.map((h) => h.settings)];
  for (const c of cases) {
    for (const e of v.effects(resolveSettings(v, c))) {
      const key = e.path.replace(/\.\d+$/, ".#");
      if (!all.has(key)) all.set(key, new Set());
      all.get(key)!.add(v.id);
    }
  }
}
for (const [k, ids] of [...all].sort()) console.log(k.padEnd(52), [...ids].slice(0, 6).join(", "), ids.size > 6 ? `… +${ids.size - 6}` : "");
console.log(REGISTRY.length, "variabilities;", all.size, "paths");
