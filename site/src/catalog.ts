import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { publicDir, root } from "astro:config/server";
import { type PluginDetails, readDetails } from "./indexer/details.ts";
import type { ArtifactType, CatalogIndex } from "./indexer/types.ts";
import type { Facets } from "./search/url-state.ts";

const TYPES: ArtifactType[] = ["plugin", "skill", "agent", "command", "hook", "mcp"];

/** The index made by `npm run index`, for the pages that are built from it. */
export function readCatalog(): CatalogIndex {
  return JSON.parse(readFileSync(new URL("index.json", publicDir), "utf8")) as CatalogIndex;
}

/** Plugin data that `index.json` does not have. Reads the same marketplace as `npm run index`. */
export function readPluginDetails(): Map<string, PluginDetails> {
  const site = fileURLToPath(root);
  return readDetails(resolve(site, process.env.CATALOG_ROOT ?? ".."));
}

export function facetsOf({ artifacts }: CatalogIndex): Facets {
  const sorted = (values: string[]): string[] => [...new Set(values)].sort();
  return {
    types: TYPES,
    categories: sorted(artifacts.flatMap(({ category }) => category ?? [])),
    tags: sorted(artifacts.flatMap(({ tags }) => tags)),
  };
}
