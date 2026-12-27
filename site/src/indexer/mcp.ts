import { createArtifact, type PluginContext, type PluginSource } from "./components.ts";
import { commandLine } from "./hooks.ts";
import { pluginPath } from "./source.ts";
import { IndexError, type Artifact, type JsonObject } from "./types.ts";
import { asList, expectObject, expectText, isObject, parseJson } from "./values.ts";

const DEFAULT_FILE = ".mcp.json";

export interface McpServer {
  name: string;
  config: JsonObject;
  /** File that declares the server. */
  path: string;
}

export function readMcp(plugin: PluginContext): Artifact[] {
  return readMcpServers(plugin).map(({ name, config, path }) => {
    const transport = config.command === undefined ? expectText(config.type, path, `${name}.type`) : "stdio";
    return createArtifact(plugin, "mcp", name, {
      name,
      description: { en: `MCP server (${transport})` },
      body: [name, commandLine(config, path)].filter(Boolean).join(" "),
      path,
    });
  });
}

/** Merges .mcp.json with `mcpServers` of plugin.json; a later server replaces an earlier namesake. */
export function readMcpServers(plugin: PluginSource): McpServer[] {
  const { tree, manifest, manifestPath } = plugin;
  const servers = new Map<string, McpServer>();
  const add = (map: JsonObject, path: string): void => {
    for (const [name, value] of Object.entries(map)) {
      servers.set(name, { name, config: expectObject(value, path, `mcpServers.${name}`), path });
    }
  };
  const addFile = (file: string): void => {
    const { path, text } = tree.read(file);
    const data = parseJson(text, path);
    add(data.mcpServers === undefined ? data : expectObject(data.mcpServers, path, "mcpServers"), path);
  };

  if (tree.files.has(DEFAULT_FILE)) addFile(DEFAULT_FILE);
  for (const value of asList(manifest.mcpServers)) {
    if (isObject(value)) {
      add(value, manifestPath);
      continue;
    }
    if (typeof value === "string" && /^https?:|\.(mcpb|dxt)$/.test(value)) {
      throw new IndexError(manifestPath, `mcpServers: the catalog cannot read the bundle "${value}"`);
    }
    addFile(pluginPath(value, manifestPath, "mcpServers"));
  }
  return [...servers.values()];
}
