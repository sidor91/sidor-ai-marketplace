import { readPluginSource } from "./components.ts";
import { MARKETPLACE_PATH, NAME, type PluginEntry, readMarketplace } from "./marketplace.ts";
import { IndexError } from "./types.ts";
import { expectKnown, expectText, isObject, optionalText } from "./values.ts";

/** A plugin that Claude Code installs together with another one. */
export interface Dependency {
  name: string;
  /** Set only for a plugin from another marketplace. The catalog does not know what that one needs. */
  marketplace?: string;
  /** Who needs it: the plugin itself or its other dependencies. The version is a semver range. */
  requiredBy: { plugin: string; version?: string }[];
}

type Requirement = Pick<Dependency, "name" | "marketplace"> & { version?: string };

/**
 * All dependencies of every plugin that has them, by the name of the plugin: first the ones it
 * declares, then what those need. A plugin in a cycle is not a dependency of itself. A plugin from
 * an external source has only the dependencies of its marketplace entry.
 */
export function readDependencies(root: string): Map<string, Dependency[]> {
  const { name: marketplace, plugins } = readMarketplace(root);
  const declared = new Map(plugins.map((entry) => [entry.name, readDeclared(root, entry, marketplace, plugins)]));
  return new Map(
    plugins.flatMap(({ name }) => {
      const all = collect(name, declared);
      return all.length > 0 ? [[name, all] as const] : [];
    }),
  );
}

/** `audit-log`, or `audit-log@other-market` for a plugin from another marketplace. */
export function dependencyId({ name, marketplace }: Pick<Dependency, "name" | "marketplace">): string {
  return marketplace === undefined ? name : `${name}@${marketplace}`;
}

function collect(plugin: string, declared: ReadonlyMap<string, Requirement[]>): Dependency[] {
  const found = new Map<string, Dependency>();
  // The queue grows while it is read, so near dependencies come before far ones.
  const queue = [plugin];
  for (const needing of queue) {
    for (const { version, ...dependency } of declared.get(needing) ?? []) {
      const id = dependencyId(dependency);
      if (id === plugin) continue;
      let known = found.get(id);
      if (!known) {
        known = { ...dependency, requiredBy: [] };
        found.set(id, known);
        if (dependency.marketplace === undefined) queue.push(dependency.name);
      }
      known.requiredBy.push({ plugin: needing, version });
    }
  }
  return [...found.values()];
}

function readDeclared(root: string, entry: PluginEntry, marketplace: string, plugins: PluginEntry[]): Requirement[] {
  const { name, dir, data } = entry;
  let path = MARKETPLACE_PATH;
  let field = `plugin "${name}": dependencies`;
  let value = data.dependencies;
  if (dir !== undefined) {
    // For the entry, Claude Code installs only the plugins that are named there, not what they need.
    if (value !== undefined) throw new IndexError(path, `${field}: move them to the plugin's plugin.json`);
    const { manifest, manifestPath } = readPluginSource(root, name, dir);
    path = manifestPath;
    field = "dependencies";
    value = manifest.dependencies;
  }
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new IndexError(path, `${field} must be a list`);

  return (value as unknown[]).map((item, i) => {
    const requirement = parseRequirement(item, path, `${field}[${i}]`);
    if (requirement.marketplace === marketplace) delete requirement.marketplace;
    if (requirement.marketplace === undefined && !plugins.some((plugin) => plugin.name === requirement.name)) {
      throw new IndexError(path, `${field}[${i}]: ${MARKETPLACE_PATH} has no plugin "${requirement.name}"`);
    }
    return requirement;
  });
}

/** `"name"`, `"name@marketplace"` or `{ name, version, marketplace }`. */
function parseRequirement(value: unknown, path: string, field: string): Requirement {
  if (!isObject(value)) {
    const text = expectText(value, path, field);
    const at = text.indexOf("@");
    if (at === -1) return { name: expectName(text, path, field) };
    return { name: expectName(text.slice(0, at), path, field), marketplace: expectName(text.slice(at + 1), path, field) };
  }

  expectKnown(value, ["name", "version", "marketplace"], path, field);
  const requirement: Requirement = { name: expectName(expectText(value.name, path, `${field}.name`), path, `${field}.name`) };
  const marketplace = optionalText(value.marketplace, path, `${field}.marketplace`);
  if (marketplace !== undefined) requirement.marketplace = expectName(marketplace, path, `${field}.marketplace`);
  const version = optionalText(value.version, path, `${field}.version`);
  if (version !== undefined) {
    if (!isRange(version)) {
      throw new IndexError(path, `${field}.version: "${version}" is not a semver range, for example "^1.0.0"`);
    }
    requirement.version = version;
  }
  return requirement;
}

function expectName(name: string, path: string, field: string): string {
  if (!NAME.test(name)) {
    throw new IndexError(path, `${field}: "${name}" is not the name of a plugin or a marketplace`);
  }
  return name;
}

const PART = String.raw`(?:0|[1-9]\d*|[xX*])`;
const LABELS = String.raw`[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*`;
const VERSION = String.raw`[v=]*${PART}(?:\.${PART}(?:\.${PART}(?:-${LABELS})?(?:\+${LABELS})?)?)?`;
const COMPARATOR = new RegExp(String.raw`^(?:[<>]=?|~>?|\^)?${VERSION}$`);
const HYPHEN_RANGE = new RegExp(String.raw`^${VERSION}\s+-\s+${VERSION}$`);

/** With any other text, Claude Code refuses to install the plugin. */
function isRange(text: string): boolean {
  return text.split("||").every((part) => {
    const set = part.trim();
    if (set === "" || HYPHEN_RANGE.test(set)) return true;
    // A space may stand between the sign and the version: `>= 1.0`.
    return set.replace(/([<>=~^])\s+/g, "$1").split(/\s+/).every((comparator) => COMPARATOR.test(comparator));
  });
}
