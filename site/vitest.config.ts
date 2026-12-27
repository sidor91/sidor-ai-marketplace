import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/unit/**/*.test.ts"],
    coverage: {
      include: ["src/indexer/**", "src/search/**"],
      exclude: ["src/indexer/cli.ts"],
      thresholds: { lines: 90 },
    },
  },
});
