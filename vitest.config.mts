import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // The first store test of each file starts Postgres (WASM) and runs every migration, which takes a while when files run in parallel.
    hookTimeout: 90_000,
    testTimeout: 30_000,
  },
});
