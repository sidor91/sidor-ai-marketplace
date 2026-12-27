import { existsSync } from "node:fs";
import { join } from "node:path";
import { type Example, readExamples } from "./catalog-metadata.ts";
import { MARKETPLACE_PATH, type PluginEntry, readMarketplace } from "./marketplace.ts";
import { readSource } from "./source.ts";
import type { JsonObject } from "./types.ts";
import { expectObject, expectText, optionalText, parseJson } from "./values.ts";

/** What the page of a plugin shows and search does not need, so `index.json` does not have it. */
export interface PluginDetails {
  author?: string;
  license?: string;
  examples: Example[];
  /** Path of CHANGELOG.md in the repository, if the plugin has one. */
  changelog?: string;
  /** Set only for a plugin from an external source. */
  source?: ExternalSource;
}

export interface ExternalSource {
  name: string;
  /** Page of the source, if it has one on the web. */
  url?: string;
}

/** Details of every plugin in the marketplace, by its name. */
export function readDetails(root: string): Map<string, PluginDetails> {
  return new Map(readMarketplace(root).plugins.map((entry) => [entry.name, detailsOf(root, entry)]));
}

function detailsOf(root: string, { name, dir, data }: PluginEntry): PluginDetails {
  const field = `plugin "${name}"`;
  const own = {
    author: authorOf(data.author, MARKETPLACE_PATH, `${field}: author`),
    license: optionalText(data.license, MARKETPLACE_PATH, `${field}: license`),
  };
  if (dir === undefined) {
    const source = expectObject(data.source, MARKETPLACE_PATH, `${field}: source`);
    return { ...own, examples: [], source: describeSource(source, `${field}: source`) };
  }

  const path = `${dir}/.claude-plugin/plugin.json`;
  const manifest = parseJson(readSource(root, path).text, path);
  const changelog = `${dir}/CHANGELOG.md`;
  const metadata = expectObject(manifest.metadata ?? {}, path, "metadata");
  const catalog = expectObject(metadata.catalog ?? {}, path, "metadata.catalog");
  return {
    author: own.author ?? authorOf(manifest.author, path, "author"),
    license: optionalText(manifest.license, path, "license") ?? own.license,
    examples: readExamples(catalog.examples, path),
    changelog: existsSync(join(root, changelog)) ? changelog : undefined,
  };
}

/** Only the name: an email address does not get to the site. */
function authorOf(value: unknown, path: string, field: string): string | undefined {
  if (value === undefined) return undefined;
  return expectText(expectObject(value, path, field).name, path, `${field}.name`);
}

function describeSource(source: JsonObject, field: string): ExternalSource {
  const text = (key: string): string => expectText(source[key], MARKETPLACE_PATH, `${field}.${key}`);

  if (source.source === "github") {
    const repo = text("repo");
    return /^[\w.-]+\/[\w.-]+$/.test(repo) ? { name: repo, url: `https://github.com/${repo}` } : { name: repo };
  }
  if (source.source === "npm") {
    const name = text("package");
    const isPublic = source.registry === undefined && /^(@[\w.-]+\/)?[\w.-]+$/.test(name);
    return isPublic ? { name, url: `https://www.npmjs.com/package/${name}` } : { name };
  }
  return source.url === undefined ? { name: text("source") } : describeUrl(text("url"));
}

/** Drops the user, password and query of an address: they may hold a token. */
function describeUrl(value: string): ExternalSource {
  if (!URL.canParse(value)) return { name: value };
  const { protocol, host, pathname } = new URL(value);
  const name = `${host}${pathname}`.replace(/(\.git)?\/?$/, "");
  return protocol === "https:" ? { name, url: `https://${name}` } : { name };
}
