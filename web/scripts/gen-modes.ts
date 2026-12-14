// Writes src/sim/shapeModes.generated.ts from the atlas. Run: npm run gen:modes
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { Atlas, type AtlasManifest } from "../src/geometry/atlas";
import { buildShapeModeTable, renderShapeModeTable } from "../src/geometry/shapeModes";

const dir = resolve(import.meta.dirname, "../public/atlas");
const bin = readFileSync(`${dir}/ukb_biv.bin`);
const atlas = Atlas.fromBuffers(
  JSON.parse(readFileSync(`${dir}/ukb_biv.json`, "utf8")) as AtlasManifest,
  bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) as ArrayBuffer,
);
const target = resolve(import.meta.dirname, "../src/sim/shapeModes.generated.ts");
writeFileSync(target, renderShapeModeTable(buildShapeModeTable(atlas)));
console.log(`wrote ${target}`);
