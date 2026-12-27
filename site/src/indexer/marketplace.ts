import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { readSource } from "./source.ts";
import { IndexError, type JsonObject } from "./types.ts";
import { expectObject, expectText, isObject, parseJson } from "./values.ts";

export const MARKETPLACE_PATH = ".claude-plugin/marketplace.json";

/** The catalog offers commands with these names to paste into a shell, so nothing else is allowed. */
export const NAME = /^[A-Za-z0-9][\w.-]*$/;

export interface PluginEntry {
  name: string;
  /** Directory in the repository; undefined for a plugin from an external source. */
  dir?: string;
  data: JsonObject;
}

export interface Marketplace {
  name: string;
  plugins: PluginEntry[];
}

const COMPONENT_FIELDS = [
  "skills",
  "commands",
  "agents",
  "hooks",
  "mcpServers",
  "lspServers",
  "outputStyles",
  "workflows",
  "experimental",
];

export function readMarketplace(root: string): Marketplace {
  const data = parseJson(readSource(root, MARKETPLACE_PATH).text, MARKETPLACE_PATH);
  if (!Array.isArray(data.plugins)) throw new IndexError(MARKETPLACE_PATH, "plugins must be a list");

  const plugins = data.plugins.map(parseEntry);
  const names = new Set<string>();
  for (const { name } of plugins) {
    if (names.has(name)) throw new IndexError(MARKETPLACE_PATH, `plugin "${name}" is listed twice`);
    names.add(name);
  }
  rejectUnlistedDirectories(root, plugins);
  return { name: expectName(data.name, "name"), plugins };
}

function expectName(value: unknown, field: string): string {
  const name = expectText(value, MARKETPLACE_PATH, field);
  if (!NAME.test(name)) {
    throw new IndexError(MARKETPLACE_PATH, `${field}: "${name}" must have only letters, digits, "-", "_" and "."`);
  }
  return name;
}

function parseEntry(value: unknown, i: number): PluginEntry {
  const data = expectObject(value, MARKETPLACE_PATH, `plugins[${i}]`);
  const name = expectName(data.name, `plugins[${i}].name`);

  const component = COMPONENT_FIELDS.find((field) => field in data);
  if (component !== undefined) {
    throw new IndexError(
      MARKETPLACE_PATH,
      `plugin "${name}": move "${component}" to the plugin's plugin.json, the catalog does not read it here`,
    );
  }

  if (isObject(data.source)) return { name, data };
  const dir = typeof data.source === "string" && /^\.\/(plugins\/[^/\\]+)\/?$/.exec(data.source)?.[1];
  if (!dir || dir === "plugins/..") {
    throw new IndexError(MARKETPLACE_PATH, `plugin "${name}": source must be "./plugins/<plugin-name>"`);
  }
  return { name, dir, data };
}

function rejectUnlistedDirectories(root: string, plugins: PluginEntry[]): void {
  if (!existsSync(join(root, "plugins"))) return;
  const listed = new Set(plugins.map((p) => p.dir));
  for (const entry of readdirSync(join(root, "plugins"), { withFileTypes: true })) {
    const dir = `plugins/${entry.name}`;
    if (entry.isSymbolicLink()) throw new IndexError(dir, "symbolic links are not allowed");
    if (entry.isDirectory() && !listed.has(dir)) {
      throw new IndexError(dir, `the plugin is not listed in ${MARKETPLACE_PATH}`);
    }
  }
}
