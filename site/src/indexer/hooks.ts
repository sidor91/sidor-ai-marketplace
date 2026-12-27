import { createArtifact, type PluginContext } from "./components.ts";
import { pluginPath } from "./source.ts";
import { IndexError, type Artifact, type JsonObject } from "./types.ts";
import { asList, expectObject, expectText, isObject, optionalText, parseJson, textList } from "./values.ts";

const DEFAULT_FILE = "hooks/hooks.json";

export interface HookGroup {
  event: string;
  matcher?: string;
  handlers: JsonObject[];
  /** File that declares the group. */
  path: string;
}

export function readHooks(plugin: PluginContext): Artifact[] {
  const used = new Map<string, number>();
  return readHookGroups(plugin).map((group) => {
    const { event, matcher, path } = group;
    const base = [event, matcher?.replace(/[^\p{L}\p{N}_]+/gu, "-").replace(/^-|-$/g, "")]
      .filter(Boolean)
      .join("-");
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);

    const name = matcher === undefined ? event : `${event} (${matcher})`;
    return createArtifact(plugin, "hook", count === 1 ? base : `${base}-${count}`, {
      name,
      description: { en: matcher === undefined ? `${event} hook` : `${event} hook (${matcher})` },
      body: [name, ...group.handlers.map((h) => commandLine(h, path))].filter(Boolean).join(" "),
      path,
    });
  });
}

/** Merges hooks/hooks.json with the `hooks` field of plugin.json. */
export function readHookGroups(plugin: PluginContext): HookGroup[] {
  const { tree, manifest, manifestPath } = plugin;
  const files = new Set(tree.files.has(DEFAULT_FILE) ? [DEFAULT_FILE] : []);
  const inline: JsonObject[] = [];
  for (const value of asList(manifest.hooks)) {
    if (isObject(value)) inline.push(value);
    else files.add(pluginPath(value, manifestPath, "hooks"));
  }

  const fromFiles = [...files].flatMap((file) => {
    const { path, text } = tree.read(file);
    const data = parseJson(text, path);
    if (data.hooks === undefined && data.modules !== undefined) return [];
    return parseEvents(expectObject(data.hooks, path, "hooks"), path);
  });
  return [...fromFiles, ...inline.flatMap((events) => parseEvents(events, manifestPath))];
}

function parseEvents(events: JsonObject, path: string): HookGroup[] {
  return Object.entries(events).flatMap(([event, groups]) => {
    if (!Array.isArray(groups)) throw new IndexError(path, `hooks.${event} must be a list`);
    return groups.map((value, i) => {
      const field = `hooks.${event}[${i}]`;
      const group = expectObject(value, path, field);
      if (!Array.isArray(group.hooks)) throw new IndexError(path, `${field}.hooks must be a list`);
      const matcher = group.matcher === "" ? undefined : optionalText(group.matcher, path, `${field}.matcher`);
      return {
        event,
        matcher: matcher === "*" ? undefined : matcher,
        handlers: group.hooks.map((h, j) => expectObject(h, path, `${field}.hooks[${j}]`)),
        path,
      };
    });
  });
}

/** Only commands reach the index: prompts, URLs and headers stay out of it. */
export function commandLine(value: JsonObject, path: string): string {
  if (value.command === undefined) return "";
  return [expectText(value.command, path, "command"), ...textList(value.args, path, "args")].join(" ");
}
