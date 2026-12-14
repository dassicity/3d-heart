// Writes ../VARIABILITIES.md from the registry. Run: npm run docs
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderVariabilitiesDoc } from "../src/variabilities/doc";

const target = resolve(import.meta.dirname, "../../VARIABILITIES.md");
writeFileSync(target, renderVariabilitiesDoc());
console.log(`wrote ${target}`);
