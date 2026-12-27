import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { publicDir, root } from "astro:config/server";
import { type Dependency, readDependencies } from "./indexer/dependencies.ts";
import { type PluginDetails, readDetails } from "./indexer/details.ts";
import { type PluginExecution, readExecutions } from "./indexer/execution.ts";
import { type Readme, readReadmes } from "./indexer/readme.ts";
import type { ArtifactType, CatalogIndex } from "./indexer/types.ts";
import type { Facets } from "./search/url-state.ts";

const TYPES: ArtifactType[] = ["plugin", "skill", "agent", "command", "hook", "mcp"];

/** The index made by `npm run index`, for the pages that are built from it. */
export function readCatalog(): CatalogIndex {
  return JSON.parse(readFileSync(new URL("index.json", publicDir), "utf8")) as CatalogIndex;
}

/** Plugin data that `index.json` does not have. Reads the same marketplace as `npm run index`. */
export function readPluginDetails(): Map<string, PluginDetails> {
  return readDetails(catalogRoot());
}

/** What each plugin of this repository runs. Reads the same marketplace as `npm run index`. */
export function readPluginExecutions(): Map<string, PluginExecution> {
  return readExecutions(catalogRoot());
}

/** What is installed together with each plugin. Reads the same marketplace as `npm run index`. */
export function readPluginDependencies(): Map<string, Dependency[]> {
  return readDependencies(catalogRoot());
}

/** READMEs of the plugins as HTML. Reads the same marketplace as `npm run index`. */
export function readPluginReadmes(): Map<string, Readme> {
  const { commit, marketplace } = readCatalog();
  return readReadmes(catalogRoot(), { commit, repo: marketplace.repo });
}

function catalogRoot(): string {
  return resolve(fileURLToPath(root), process.env.CATALOG_ROOT ?? "..");
}

export function facetsOf({ artifacts }: CatalogIndex): Facets {
  const sorted = (values: string[]): string[] => [...new Set(values)].sort();
  return {
    types: TYPES,
    categories: sorted(artifacts.flatMap(({ category }) => category ?? [])),
    tags: sorted(artifacts.flatMap(({ tags }) => tags)),
  };
}
