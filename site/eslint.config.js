import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  { ignores: ["dist/", ".astro/", "coverage/", ".e2e/", "playwright-report/", "test-results/"] },
  js.configs.recommended,
  tseslint.configs.strict,
  { files: ["**/*.js", "**/*.mjs"], languageOptions: { globals: { process: "readonly" } } },
);
