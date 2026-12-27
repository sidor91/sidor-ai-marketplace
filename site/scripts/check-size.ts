import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

/** The budgets of the site, in bytes after gzip. GitHub Pages compresses its files the same way. */
const BUDGETS = { index: 1_000_000, script: 60_000 };

const dir = process.argv[2];
if (dir === undefined || !existsSync(join(dir, "index.json"))) {
  throw new Error("Usage: node scripts/check-size.ts <folder of a built site>");
}

const sizeOf = (files: string[]): number => files.reduce((sum, file) => sum + gzipSync(readFileSync(file)).length, 0);

/** The scripts of a page and everything they can load: static and dynamic imports, workers. */
function scriptsOf(page: string): string[] {
  const html = readFileSync(join(dir as string, page), "utf8");
  const found = new Set([...html.matchAll(/["'][^"']*\/_astro\/([\w.-]+\.js)["']/g)].map(([, name]) => name as string));
  for (const name of found) {
    const code = readFileSync(join(dir as string, "_astro", name), "utf8");
    for (const [, next] of code.matchAll(/["'`][^"'`\s]*\/([\w.-]+\.js)["'`]/g)) found.add(next as string);
  }
  return [...found].map((name) => join(dir as string, "_astro", name));
}

const scripts = scriptsOf("uk/index.html");
if (scripts.length === 0) throw new Error("The search page has no scripts, so there is nothing to measure");

const results = [
  { name: "index.json", size: sizeOf([join(dir, "index.json")]), budget: BUDGETS.index },
  { name: `JavaScript of the search page (${scripts.length} files)`, size: sizeOf(scripts), budget: BUDGETS.script },
];
for (const { name, size, budget } of results) {
  console.log(`${size > budget ? "TOO LARGE" : "ok"}: ${name}: ${size} of ${budget} bytes after gzip`);
}
if (results.some(({ size, budget }) => size > budget)) process.exitCode = 1;
