import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { IndexError } from "./types.ts";

export interface SourceFile {
  /** Path in the repository, with forward slashes. */
  path: string;
  text: string;
}

/** The files of one plugin. Paths are relative to the plugin root. */
export interface PluginTree {
  /** Plugin directory in the repository, for example `plugins/review-tools`. */
  dir: string;
  files: ReadonlySet<string>;
  read(file: string): SourceFile;
}

const SKIPPED = new Set([".git", "node_modules", ".DS_Store"]);

export function readSource(root: string, path: string): SourceFile {
  const file = join(root, path);
  if (!existsSync(file)) throw new IndexError(path, "file not found");
  return { path, text: readFileSync(file, "utf8").replace(/^\uFEFF/, "") };
}

export function openPlugin(root: string, dir: string): PluginTree {
  const files = new Set<string>();

  const walk = (relative: string): void => {
    for (const entry of readdirSync(join(root, dir, relative), { withFileTypes: true })) {
      if (SKIPPED.has(entry.name)) continue;
      const path = posix.join(relative, entry.name);
      if (entry.isSymbolicLink()) {
        throw new IndexError(posix.join(dir, path), "symbolic links are not allowed in a plugin");
      }
      if (entry.isDirectory()) walk(path);
      else files.add(path);
    }
  };
  walk("");

  return {
    dir,
    files,
    read(file) {
      const path = posix.join(dir, file);
      if (!files.has(file)) throw new IndexError(path, "file not found");
      return readSource(root, path);
    },
  };
}

/**
 * Turns a manifest path such as `./extra/skills/` into `extra/skills`.
 * The plugin root itself becomes an empty string.
 */
export function pluginPath(value: unknown, manifest: string, field: string): string {
  if (typeof value !== "string" || !(value === "." || value.startsWith("./"))) {
    throw new IndexError(manifest, `${field}: a path must start with "./"`);
  }
  const path = posix.normalize(value).replace(/\/$/, "");
  if (value.includes("\\") || path === ".." || path.startsWith("../")) {
    throw new IndexError(manifest, `${field}: "${value}" leaves the plugin directory`);
  }
  return path === "." ? "" : path;
}

export function filesUnder(tree: PluginTree, dir: string, extension: string): string[] {
  const prefix = dir === "" ? "" : `${dir}/`;
  return [...tree.files].filter((f) => f.startsWith(prefix) && f.endsWith(extension)).sort();
}
