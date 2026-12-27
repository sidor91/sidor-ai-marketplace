import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildIndex } from "../../src/indexer/build.ts";
import type { History } from "../../src/indexer/revision.ts";
import type { Artifact, CatalogIndex, JsonObject } from "../../src/indexer/types.ts";

export const FULL_FIXTURE = fileURLToPath(new URL("../fixtures/full", import.meta.url));

export const history: History = {
  commit: "c0ffee",
  revisionOf: () => ({ sha: "abc123", date: "2026-01-02T03:04:05Z" }),
};

/** File content; objects are written as JSON. */
export type Files = Record<string, string | JsonObject>;

export function writeFiles(root: string, files: Files): void {
  for (const [path, content] of Object.entries(files)) {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, typeof content === "string" ? content : JSON.stringify(content));
  }
}

/** Writes the files to a new temporary folder. */
export function writeMarket(files: Files): string {
  const root = mkdtempSync(join(tmpdir(), "catalog-"));
  writeFiles(root, files);
  return root;
}

export function makeMarket(plugins: unknown[], files: Files = {}): string {
  return writeMarket({
    ".claude-plugin/marketplace.json": { name: "test-market", owner: { name: "T" }, plugins },
    ...files,
  });
}

/** A marketplace with one plugin, `demo`. File paths are relative to the plugin. */
export function makePlugin(manifest: JsonObject = {}, files: Files = {}, entry: JsonObject = {}): string {
  const own = { ".claude-plugin/plugin.json": { name: "demo", description: "Demo", ...manifest }, ...files };
  return makeMarket(
    [{ name: "demo", source: "./plugins/demo", ...entry }],
    Object.fromEntries(Object.entries(own).map(([path, content]) => [`plugins/demo/${path}`, content])),
  );
}

export function index(root: string): CatalogIndex {
  return buildIndex({ root, repo: "owner/repo", history });
}

export function idsOf(root: string, type?: Artifact["type"]): string[] {
  return index(root)
    .artifacts.filter((a) => type === undefined || a.type === type)
    .map((a) => a.id);
}

export function find(root: string, id: string): Artifact {
  const artifact = index(root).artifacts.find((a) => a.id === id);
  if (!artifact) throw new Error(`no artifact ${id}`);
  return artifact;
}

export const markdown = (fields: string, body = "Body"): string => `---\n${fields}\n---\n\n${body}\n`;
