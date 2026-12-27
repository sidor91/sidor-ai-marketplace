import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  // Plugins in the fixtures are data: their code is never run.
  { ignores: ["dist/", ".astro/", "coverage/", ".e2e/", "playwright-report/", "test-results/", "tests/fixtures/*/plugins/"] },
  js.configs.recommended,
  tseslint.configs.strict,
  { files: ["**/*.js", "**/*.mjs"], languageOptions: { globals: { process: "readonly" } } },
);
