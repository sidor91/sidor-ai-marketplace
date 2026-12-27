import { posix } from "node:path";
import { type MarkdownComponent, type PluginSource, readMarkdownComponents, readPluginSource } from "./components.ts";
import { type HookGroup, parseEvents, readHookSources } from "./hooks.ts";
import { readMarketplace } from "./marketplace.ts";
import { type McpServer, readMcpServers } from "./mcp.ts";
import { forDisplay } from "./secrets.ts";
import { shellCommands } from "./shell-blocks.ts";
import { pluginPath } from "./source.ts";
import { IndexError, type JsonObject } from "./types.ts";
import { asList, expectKnown, expectObject, expectText, isObject, parseJson, parseJsonValue, textList, unique } from "./values.ts";

/**
 * What a plugin runs on the machine of the user, as its files say. Secrets are left out: variables
 * and headers have only their names. A format that is not known here stops the build, because the
 * page would otherwise say nothing about something that runs.
 */
export interface PluginExecution {
  hooks: HookRun[];
  servers: ServerRun[];
  /** Commands that run when a skill or a command is loaded. */
  shell: { component: string; commands: string[] }[];
  /** Tools that a skill or a command may use without asking. */
  allowedTools: { component: string; tools: string[] }[];
  agents: AgentTools[];
  /** Scripts that Claude Code loads into itself. */
  modules: string[];
  lspServers: { name: string; command: string; env: string[] }[];
  /** Background processes; with `skill`, it starts when the skill is first used. */
  monitors: { name: string; command: string; skill?: string }[];
  workflows: string[];
  /** Files of `bin/`: Claude may run them by name. */
  executables: string[];
  /** The command that draws the status line of subagents. */
  statusLine?: string;
}

export interface HookRun {
  event: string;
  matcher?: string;
  /** A permission rule that the call has to match. */
  condition?: string;
  /** The skill or the command that declares the hook; it works only after that is used. */
  component?: string;
  action: HookAction;
  headers: string[];
  /** Variables of the user that are sent in the headers. */
  env: string[];
}

export type HookAction =
  | { type: "command"; command: string }
  | { type: "http"; url: string }
  | { type: "mcp_tool"; server: string; tool: string }
  | { type: "prompt" }
  | { type: "agent" };

export interface ServerRun {
  name: string;
  /** How it starts, or the address of a remote server. */
  start: { command: string } | { url: string };
  env: string[];
  headers: string[];
  /** The command that makes the headers. */
  headersCommand?: string;
}

export interface AgentTools {
  name: string;
  /** Without it, the agent has all tools that are available to subagents. */
  tools?: string[];
  disallowed: string[];
}

/** Every field of plugin.json from the manifest reference. */
const MANIFEST_FIELDS = [
  ...["$schema", "name", "displayName", "version", "description", "author", "homepage", "repository", "license"],
  ...["keywords", "metadata", "icon", "documentationUrl", "supportUrl", "privacyPolicyUrl", "termsOfServiceUrl"],
  ...["defaultEnabled", "engines", "dependencies", "network", "userConfig", "types", "channels"],
  ...["skills", "commands", "agents", "hooks", "mcpServers", "lspServers", "outputStyles", "workflows"],
  ...["experimental", "themes", "monitors"],
];
const HOOK_FIELDS = ["type", "if", "timeout", "statusMessage", "once"];
const REMOTE_TYPES = ["http", "streamable-http", "sse", "ws"];

/** By the name of the plugin. Plugins from external sources are not here: their files are not read. */
export function readExecutions(root: string): Map<string, PluginExecution> {
  return new Map(
    readMarketplace(root).plugins.flatMap(({ name, dir }) =>
      dir === undefined ? [] : [[name, readExecution(readPluginSource(root, name, dir))] as const],
    ),
  );
}

export function readExecution(plugin: PluginSource): PluginExecution {
  expectKnown(plugin.manifest, MANIFEST_FIELDS, plugin.manifestPath, "plugin.json");
  const components = readMarkdownComponents(plugin);
  const instructions = components.filter(({ type }) => type !== "agent");
  const { groups, modules } = readHookSources(plugin);

  return {
    hooks: [
      ...groups.flatMap((group) => readHandlers(group)),
      ...instructions.flatMap(({ name, file: { data, path } }) =>
        parseEvents(expectObject(data.hooks ?? {}, path, "hooks"), path).flatMap((group) => readHandlers(group, name)),
      ),
    ],
    servers: readMcpServers(plugin).map(readServer),
    shell: instructions
      .map(({ name, file }) => ({
        component: name,
        commands: shellCommands(file.content, file.path).map(forDisplay),
      }))
      .filter(({ commands }) => commands.length > 0),
    allowedTools: instructions
      .map((component) => ({ component: component.name, tools: readAllowedTools(component, plugin.manifestPath) }))
      .filter(({ tools }) => tools.length > 0),
    agents: components.filter(({ type }) => type === "agent").map(readAgentTools),
    modules,
    lspServers: readLspServers(plugin),
    monitors: readMonitors(plugin),
    workflows: readWorkflows(plugin),
    executables: [...plugin.tree.files].filter((file) => posix.dirname(file) === "bin").sort(),
    statusLine: readStatusLine(plugin),
  };
}

export function runsNothing(execution: PluginExecution): boolean {
  return Object.values(execution).every((found) => found === undefined || (Array.isArray(found) && found.length === 0));
}

function readHandlers({ event, matcher, handlers, path }: HookGroup, component?: string): HookRun[] {
  return handlers.map((handler) => {
    const field = `hooks.${event}`;
    return {
      event,
      matcher,
      condition: handler.if === undefined ? undefined : expectText(handler.if, path, `${field}.if`),
      component,
      action: readAction(handler, path, field),
      headers: namesOf(handler.headers, path, `${field}.headers`),
      env: textList(handler.allowedEnvVars, path, `${field}.allowedEnvVars`),
    };
  });
}

function readAction(handler: JsonObject, path: string, field: string): HookAction {
  const known = (...own: string[]): void => expectKnown(handler, [...HOOK_FIELDS, ...own], path, field);
  const { type } = handler;
  switch (type) {
    case "command":
      known("command", "args", "async", "asyncRewake", "shell", "onFailure");
      return { type, command: readCommand(handler, path, field) };
    case "http":
      known("url", "headers", "allowedEnvVars", "onFailure");
      return { type, url: forDisplay(expectText(handler.url, path, `${field}.url`)) };
    case "mcp_tool":
      known("server", "tool", "input", "onFailure");
      return {
        type,
        server: expectText(handler.server, path, `${field}.server`),
        tool: expectText(handler.tool, path, `${field}.tool`),
      };
    case "prompt":
    case "agent":
      known("prompt", "model", "continueOnBlock", "onFailure");
      return { type };
    default:
      throw new IndexError(path, `${field}: the catalog does not know the hook type ${JSON.stringify(type)}`);
  }
}

function readServer({ name, config, path }: McpServer): ServerRun {
  const field = `mcpServers.${name}`;
  const { type = "stdio" } = config;
  if (type === "stdio") {
    expectKnown(config, ["type", "command", "args", "env", "timeout", "alwaysLoad"], path, field);
    return {
      name,
      start: { command: readCommand(config, path, field) },
      env: namesOf(config.env, path, `${field}.env`),
      headers: [],
    };
  }
  if (!REMOTE_TYPES.includes(type as string)) {
    throw new IndexError(path, `${field}: the catalog does not know the server type ${JSON.stringify(type)}`);
  }
  expectKnown(config, ["type", "url", "headers", "headersHelper", "oauth", "timeout", "alwaysLoad"], path, field);
  return {
    name,
    start: { url: forDisplay(expectText(config.url, path, `${field}.url`)) },
    env: [],
    headers: namesOf(config.headers, path, `${field}.headers`),
    headersCommand:
      config.headersHelper === undefined ? undefined : shellLine(config.headersHelper, path, `${field}.headersHelper`),
  };
}

function readAllowedTools({ file, allowedTools }: MarkdownComponent, manifestPath: string): string[] {
  return unique([
    ...toolList(file.data["allowed-tools"], file.path, "allowed-tools"),
    ...toolList(allowedTools, manifestPath, "allowedTools"),
  ]);
}

/** Claude Code ignores `hooks`, `mcpServers` and `permissionMode` of plugin agents, so they are not here. */
function readAgentTools({ name, file: { data, path } }: MarkdownComponent): AgentTools {
  const tools = data.tools === undefined ? undefined : toolList(data.tools, path, "tools");
  if (tools?.length === 0) {
    throw new IndexError(path, "tools is empty: list the tools, or remove the field to give the agent all of them");
  }
  return { name, tools, disallowed: toolList(data.disallowedTools, path, "disallowedTools") };
}

/** A list, or text with spaces or commas between the tools: `Bash(git add *), Read`. */
function toolList(value: unknown, path: string, field: string): string[] {
  if (value === undefined || value === null) return [];
  return asList(value).flatMap((item) => {
    const text = expectText(item, path, field);
    const tools = [""];
    let depth = 0;
    for (const character of text) {
      if (character === "(") depth++;
      if (character === ")") depth--;
      if (depth < 0) break;
      if (depth === 0 && /[\s,]/.test(character)) tools.push("");
      else tools[tools.length - 1] += character;
    }
    if (depth !== 0) throw new IndexError(path, `${field}: the brackets do not match in "${text}"`);
    return tools.filter((tool) => tool !== "");
  });
}

/** Merges .lsp.json with `lspServers` of plugin.json; a later server replaces an earlier namesake. */
function readLspServers({ tree, manifest, manifestPath }: PluginSource): PluginExecution["lspServers"] {
  const servers = new Map<string, PluginExecution["lspServers"][number]>();
  const add = (map: JsonObject, path: string): void => {
    for (const [name, value] of Object.entries(map)) {
      const field = `lspServers.${name}`;
      const config = expectObject(value, path, field);
      expectKnown(config, LSP_FIELDS, path, field);
      servers.set(name, {
        name,
        command: readCommand(config, path, field),
        env: namesOf(config.env, path, `${field}.env`),
      });
    }
  };
  const addFile = (file: string): void => {
    const { path, text } = tree.read(file);
    add(parseJson(text, path), path);
  };

  if (tree.files.has(".lsp.json")) addFile(".lsp.json");
  for (const value of asList(manifest.lspServers)) {
    if (isObject(value)) add(value, manifestPath);
    else addFile(pluginPath(value, manifestPath, "lspServers"));
  }
  return [...servers.values()];
}

const LSP_FIELDS = [
  ...["command", "args", "extensionToLanguage", "transport", "env", "initializationOptions", "settings"],
  ...["workspaceFolder", "startupTimeout", "shutdownTimeout", "requestTimeout", "restartOnCrash", "maxRestarts"],
  ...["diagnostics"],
];

const DEFAULT_MONITORS = "monitors/monitors.json";
const ON_SKILL = "on-skill-invoke:";

/** `experimental.monitors` or the older `monitors` of plugin.json replaces monitors/monitors.json. */
function readMonitors({ tree, manifest, manifestPath }: PluginSource): PluginExecution["monitors"] {
  const experimental = expectObject(manifest.experimental ?? {}, manifestPath, "experimental");
  expectKnown(experimental, ["themes", "monitors", "evals"], manifestPath, "experimental");
  let list = experimental.monitors ?? manifest.monitors;
  let path = manifestPath;
  if (!Array.isArray(list)) {
    if (list === undefined && !tree.files.has(DEFAULT_MONITORS)) return [];
    const file = tree.read(list === undefined ? DEFAULT_MONITORS : pluginPath(list, manifestPath, "monitors"));
    path = file.path;
    list = parseJsonValue(file.text, path);
    if (!Array.isArray(list)) throw new IndexError(path, "monitors must be a list");
  }

  return (list as unknown[]).map((value, i) => {
    const field = `monitors[${i}]`;
    const monitor = expectObject(value, path, field);
    expectKnown(monitor, ["name", "command", "description", "when"], path, field);
    const when = monitor.when === undefined ? "always" : expectText(monitor.when, path, `${field}.when`);
    if (when !== "always" && !when.startsWith(ON_SKILL)) {
      throw new IndexError(path, `${field}.when: the catalog does not know "${when}"`);
    }
    return {
      name: expectText(monitor.name, path, `${field}.name`),
      command: shellLine(monitor.command, path, `${field}.command`),
      skill: when === "always" ? undefined : when.slice(ON_SKILL.length),
    };
  });
}

/** `workflows` of plugin.json, files or directories, replaces `workflows/`. */
function readWorkflows({ tree, manifest, manifestPath }: PluginSource): string[] {
  const inDirectory = (dir: string): string[] =>
    [...tree.files].filter((file) => posix.dirname(file) === (dir || ".") && file.endsWith(".js"));
  if (manifest.workflows === undefined) return inDirectory("workflows").sort();

  return asList(manifest.workflows).flatMap((value) => {
    const path = pluginPath(value, manifestPath, "workflows");
    const files = tree.files.has(path) ? [path] : inDirectory(path);
    if (files.length === 0) throw new IndexError(manifestPath, `workflows: no .js files in "./${path}"`);
    return files.sort();
  });
}

function readStatusLine({ tree }: PluginSource): string | undefined {
  if (!tree.files.has("settings.json")) return undefined;
  const { path, text } = tree.read("settings.json");
  const { subagentStatusLine } = parseJson(text, path);
  if (subagentStatusLine === undefined) return undefined;
  const line = expectObject(subagentStatusLine, path, "subagentStatusLine");
  return shellLine(line.command, path, "subagentStatusLine.command");
}

/** `command` with its `args`. An argument with spaces gets quotes, so it stays one argument for the reader. */
function readCommand(value: JsonObject, path: string, field: string): string {
  if (value.args !== undefined && !Array.isArray(value.args)) {
    throw new IndexError(path, `${field}.args must be a list of strings`);
  }
  const args = ((value.args ?? []) as unknown[]).map((arg, i) => {
    if (typeof arg !== "string") throw new IndexError(path, `${field}.args[${i}] must be a string`);
    return arg === "" || /\s/.test(arg) ? `"${arg}"` : arg;
  });
  return forDisplay([rawCommand(value.command, path, `${field}.command`), ...args].join(" "));
}

function shellLine(value: unknown, path: string, field: string): string {
  return forDisplay(rawCommand(value, path, field));
}

/** Line breaks stay: they separate commands. */
function rawCommand(value: unknown, path: string, field: string): string {
  expectText(value, path, field);
  return (value as string).trim();
}

/** Only the names of variables or headers: the values may be secrets. */
function namesOf(value: unknown, path: string, field: string): string[] {
  return value === undefined ? [] : Object.keys(expectObject(value, path, field));
}
