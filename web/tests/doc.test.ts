// VARIABILITIES.md is generated from the registry; it must not drift from it.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { renderVariabilitiesDoc } from "../src/variabilities/doc";

it("VARIABILITIES.md is up to date (run `npm run docs`)", () => {
  expect(readFileSync(resolve(__dirname, "../../VARIABILITIES.md"), "utf8")).toBe(renderVariabilitiesDoc());
});
