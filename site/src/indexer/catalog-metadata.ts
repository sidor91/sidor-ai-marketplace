import { type Artifact, type ArtifactType, IndexError, type JsonObject } from "./types.ts";
import { expectObject, expectText, optionalText, textList, unique } from "./values.ts";

const GROUPS: Record<Exclude<ArtifactType, "plugin">, string> = {
  skill: "skills",
  agent: "agents",
  command: "commands",
  hook: "hooks",
  mcp: "mcp",
};

const FIELD = "metadata.catalog";

export interface Example {
  uk: string;
  en: string;
}

/**
 * Adds `metadata.catalog` of plugin.json to the plugin and its components.
 * A component key is its group and slug: `skills/code-review`, `mcp/tracker`.
 */
export function applyCatalogMetadata(
  plugin: Artifact,
  components: Artifact[],
  manifest: JsonObject,
  path: string,
): Artifact[] {
  const metadata = expectObject(manifest.metadata ?? {}, path, "metadata");
  const catalog = expectObject(metadata.catalog ?? {}, path, FIELD);
  rejectUnknown(catalog, ["descriptionUk", "keywordsUk", "examples", "components"], path, FIELD);
  readExamples(catalog.examples, path);

  const entries = expectObject(catalog.components ?? {}, path, `${FIELD}.components`);
  const keys = components.map(componentKey);
  const missing = Object.keys(entries).find((key) => !keys.includes(key));
  if (missing !== undefined) {
    const found = keys.join(", ") || "none";
    throw new IndexError(path, `${FIELD}.components: no component "${missing}" (found: ${found})`);
  }

  return [
    translate(plugin, catalog, path, FIELD),
    ...components.map((component, i) => {
      const key = keys[i] as string;
      if (!Object.hasOwn(entries, key)) return component;
      const field = `${FIELD}.components["${key}"]`;
      const entry = expectObject(entries[key], path, field);
      rejectUnknown(entry, ["descriptionUk", "keywordsUk"], path, field);
      return translate(component, entry, path, field);
    }),
  ];
}

export function readExamples(value: unknown, path: string): Example[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new IndexError(path, `${FIELD}.examples must be a list`);
  return value.map((item, i) => {
    const field = `${FIELD}.examples[${i}]`;
    const example = expectObject(item, path, field);
    return {
      uk: expectText(example.uk, path, `${field}.uk`),
      en: expectText(example.en, path, `${field}.en`),
    };
  });
}

function componentKey({ id, type, plugin }: Artifact): string {
  if (type === "plugin") throw new Error(`${id} is not a component`);
  return `${GROUPS[type]}/${id.slice(`${plugin}/${type}/`.length)}`;
}

function translate(artifact: Artifact, entry: JsonObject, path: string, field: string): Artifact {
  const uk = optionalText(entry.descriptionUk, path, `${field}.descriptionUk`);
  const keywords = textList(entry.keywordsUk, path, `${field}.keywordsUk`);
  return {
    ...artifact,
    description: { ...artifact.description, uk },
    keywords: unique([...artifact.keywords, ...keywords]),
  };
}

function rejectUnknown(value: JsonObject, known: string[], path: string, field: string): void {
  const extra = Object.keys(value).find((key) => !known.includes(key));
  if (extra !== undefined) throw new IndexError(path, `${field}: unknown field "${extra}"`);
}
