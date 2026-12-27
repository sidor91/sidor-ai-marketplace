import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { REPO } from "../config.ts";
import { buildIndex } from "./build.ts";
import { readHistory } from "./revision.ts";

const site = fileURLToPath(new URL("../../", import.meta.url));
const root = resolve(process.env.CATALOG_ROOT ?? resolve(site, ".."));
const output = resolve(site, "public/index.json");

try {
  const index = buildIndex({ root, repo: REPO, history: readHistory(root) });
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, `${JSON.stringify(index)}\n`);
  console.log(`Indexed ${index.artifacts.length} artifacts from ${root}`);
} catch (error) {
  console.error(`Indexing failed. ${(error as Error).message}`);
  process.exitCode = 1;
}
