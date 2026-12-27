import { applyCatalogMetadata } from "./catalog-metadata.ts";
import { readComponents, type PluginContext } from "./components.ts";
import { readHooks } from "./hooks.ts";
import { MARKETPLACE_PATH, readMarketplace, type PluginEntry } from "./marketplace.ts";
import { readMcp } from "./mcp.ts";
import { toPlainText } from "./plain-text.ts";
import type { History } from "./revision.ts";
import { openPlugin } from "./source.ts";
import { type Artifact, type CatalogIndex, IndexError, type JsonObject } from "./types.ts";
import { expectText, optionalText, parseJson, textList, unique } from "./values.ts";

const MANIFEST = ".claude-plugin/plugin.json";
/** The same rule as in scripts/check-plugins.mjs. */
const SEMVER = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;

export interface BuildOptions {
  /** Directory of the marketplace to index. */
  root: string;
  /** GitHub repository of the marketplace, `owner/name`. */
  repo: string;
  history: History;
}

export function buildIndex({ root, repo, history }: BuildOptions): CatalogIndex {
  const marketplace = readMarketplace(root);
  const artifacts = marketplace.plugins.flatMap((entry) =>
    entry.dir === undefined
      ? [describePlugin(entry, {}, MARKETPLACE_PATH)]
      : readPlugin(root, entry, entry.dir, history),
  );
  rejectDuplicates(artifacts);
  artifacts.sort((a, b) => (a.id < b.id ? -1 : 1));

  return {
    schemaVersion: 1,
    commit: history.commit,
    marketplace: { name: marketplace.name, repo },
    artifacts,
  };
}

function readPlugin(root: string, entry: PluginEntry, dir: string, history: History): Artifact[] {
  const tree = openPlugin(root, dir);
  const { path: manifestPath, text } = tree.read(MANIFEST);
  const manifest = parseJson(text, manifestPath);
  if (manifest.name !== entry.name) {
    throw new IndexError(manifestPath, `name must be "${entry.name}", as in ${MARKETPLACE_PATH}`);
  }

  const plugin: Artifact = {
    ...describePlugin(entry, manifest, manifestPath),
    path: dir,
    version: readVersion(manifest.version, manifestPath),
    revision: history.revisionOf(dir),
    body: tree.files.has("README.md") ? toPlainText(tree.read("README.md").text) : "",
  };
  const context: PluginContext = {
    name: plugin.name,
    category: plugin.category,
    tags: plugin.tags,
    tree,
    manifest,
    manifestPath,
  };
  const components = [...readComponents(context), ...readHooks(context), ...readMcp(context)];
  return applyCatalogMetadata(plugin, components, manifest, manifestPath);
}

/** Display fields of the marketplace entry win over the same fields of plugin.json. */
function describePlugin({ name, data }: PluginEntry, manifest: JsonObject, path: string): Artifact {
  const field = `plugin "${name}"`;
  return {
    id: name,
    type: "plugin",
    name,
    plugin: name,
    description: {
      en: expectText(data.description ?? manifest.description, path, `${field}: description`),
    },
    keywords: unique(textList(data.keywords ?? manifest.keywords, path, `${field}: keywords`)),
    tags: unique(textList(data.tags, MARKETPLACE_PATH, `${field}: tags`)),
    category: optionalText(data.category, MARKETPLACE_PATH, `${field}: category`),
    body: "",
    path: MARKETPLACE_PATH,
  };
}

/** A missing version is reported by scripts/check-plugins.mjs, so it does not stop the build. */
function readVersion(value: unknown, path: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !SEMVER.test(value)) {
    throw new IndexError(path, 'version must be semver, for example "1.0.0"');
  }
  return value;
}

function rejectDuplicates(artifacts: Artifact[]): void {
  const seen = new Map<string, Artifact>();
  for (const artifact of artifacts) {
    const first = seen.get(artifact.id);
    if (first) throw new IndexError(artifact.path, `"${artifact.id}" is already defined in ${first.path}`);
    seen.set(artifact.id, artifact);
  }
}
