// Writes src/sim/segmentTable.generated.ts from the atlas. Run: npm run gen:segments
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { Atlas, type AtlasManifest } from "../src/geometry/atlas";
import { buildConductionGeometry } from "../src/geometry/conduction";
import { renderSegmentTable } from "../src/geometry/segmentTableSource";

const dir = resolve(import.meta.dirname, "../public/atlas");
const bin = readFileSync(`${dir}/ukb_biv.bin`);
const atlas = Atlas.fromBuffers(
  JSON.parse(readFileSync(`${dir}/ukb_biv.json`, "utf8")) as AtlasManifest,
  bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) as ArrayBuffer,
);
const geo = buildConductionGeometry(atlas, atlas.shape([], "ED"));
const target = resolve(import.meta.dirname, "../src/sim/segmentTable.generated.ts");
writeFileSync(target, renderSegmentTable(geo.table));
console.log(`wrote ${target}`);
