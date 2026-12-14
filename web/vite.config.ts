import { defineConfig } from "vitest/config";

export default defineConfig({
  // Relative paths, so the build runs from any folder of any host.
  base: "./",
  server: { port: 5173, strictPort: true },
  // three.js alone is ~600 kB minified (~150 kB gzipped); that is expected.
  build: { chunkSizeWarningLimit: 1000 },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
