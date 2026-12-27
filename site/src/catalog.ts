import { readFileSync } from "node:fs";
import { publicDir } from "astro:config/server";
import type { ArtifactType, CatalogIndex } from "./indexer/types.ts";
import type { Facets } from "./search/url-state.ts";

const TYPES: ArtifactType[] = ["plugin", "skill", "agent", "command", "hook", "mcp"];

/** The index made by `npm run index`, for the pages that are built from it. */
export function readCatalog(): CatalogIndex {
  return JSON.parse(readFileSync(new URL("index.json", publicDir), "utf8")) as CatalogIndex;
}

export function facetsOf({ artifacts }: CatalogIndex): Facets {
  const sorted = (values: string[]): string[] => [...new Set(values)].sort();
  return {
    types: TYPES,
    categories: sorted(artifacts.flatMap(({ category }) => category ?? [])),
    tags: sorted(artifacts.flatMap(({ tags }) => tags)),
  };
}
