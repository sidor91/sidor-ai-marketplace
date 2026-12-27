import { describe, expect, it } from "vitest";
import { type PluginExecution, readExecutions, runsNothing } from "../../src/indexer/execution.ts";
import { forDisplay } from "../../src/indexer/secrets.ts";
import type { JsonObject } from "../../src/indexer/types.ts";
import { type Files, FULL_FIXTURE, makeMarket, makePlugin, markdown } from "../helpers/market.ts";
import cli from "./execution-cli.json" with { type: "json" };

const NOTHING: PluginExecution = {
  hooks: [],
  servers: [],
  shell: [],
  allowedTools: [],
  agents: [],
  modules: [],
  lspServers: [],
  monitors: [],
  workflows: [],
  executables: [],
  statusLine: undefined,
};

function read(manifest: JsonObject = {}, files: Files = {}): PluginExecution {
  return readExecutions(makePlugin(manifest, files)).get("demo") as PluginExecution;
}
function full(): PluginExecution {
  return readExecutions(FULL_FIXTURE).get("review-tools") as PluginExecution;
}
const hook = (handler: JsonObject, group: JsonObject = {}): JsonObject => ({ Stop: [{ ...group, hooks: [handler] }] });
const skill = (fields: string, body?: string): Files => ({ "skills/a/SKILL.md": markdown(`description: A\n${fields}`, body) });
const sorted = (values: unknown[]): string[] => values.map((value) => JSON.stringify(value)).sort();

describe("the full fixture", () => {
  it("has everything that the page can show", () => {
    expect(full()).toMatchInlineSnapshot(`
      {
        "agents": [
          {
            "disallowed": [
              "Write",
              "Edit",
            ],
            "name": "reviewer",
            "tools": [
              "Read",
              "Grep",
              "Bash",
            ],
          },
          {
            "disallowed": [],
            "name": "team:security-reviewer",
            "tools": undefined,
          },
        ],
        "allowedTools": [
          {
            "component": "code-review",
            "tools": [
              "Read",
              "Grep",
            ],
          },
          {
            "component": "changelog",
            "tools": [
              "Bash(git log *)",
              "Bash(git branch *)",
            ],
          },
        ],
        "executables": [
          "bin/review-report",
        ],
        "hooks": [
          {
            "action": {
              "command": "\${CLAUDE_PLUGIN_ROOT}/scripts/no-force-push.sh",
              "type": "command",
            },
            "component": undefined,
            "condition": "Bash(git push *)",
            "env": [],
            "event": "PreToolUse",
            "headers": [],
            "matcher": "Bash",
          },
          {
            "action": {
              "type": "http",
              "url": "https://…:…@audit.example.com/hook?key=…",
            },
            "component": undefined,
            "condition": undefined,
            "env": [
              "AUDIT_TOKEN",
            ],
            "event": "PreToolUse",
            "headers": [
              "Authorization",
            ],
            "matcher": "Bash",
          },
          {
            "action": {
              "server": "plugin:review-tools:linter",
              "tool": "check_command",
              "type": "mcp_tool",
            },
            "component": undefined,
            "condition": undefined,
            "env": [],
            "event": "PreToolUse",
            "headers": [],
            "matcher": "Bash",
          },
          {
            "action": {
              "command": "echo review-tools is ready",
              "type": "command",
            },
            "component": undefined,
            "condition": undefined,
            "env": [],
            "event": "SessionStart",
            "headers": [],
            "matcher": undefined,
          },
          {
            "action": {
              "type": "prompt",
            },
            "component": undefined,
            "condition": undefined,
            "env": [],
            "event": "SessionStart",
            "headers": [],
            "matcher": undefined,
          },
          {
            "action": {
              "type": "agent",
            },
            "component": undefined,
            "condition": undefined,
            "env": [],
            "event": "SessionStart",
            "headers": [],
            "matcher": undefined,
          },
          {
            "action": {
              "command": "\${CLAUDE_PLUGIN_ROOT}/scripts/check-branch.sh",
              "type": "command",
            },
            "component": undefined,
            "condition": undefined,
            "env": [],
            "event": "PreToolUse",
            "headers": [],
            "matcher": "Bash",
          },
          {
            "action": {
              "command": "echo the review does not change files",
              "type": "command",
            },
            "component": "code-review",
            "condition": undefined,
            "env": [],
            "event": "PostToolUse",
            "headers": [],
            "matcher": "Write|Edit",
          },
        ],
        "lspServers": [
          {
            "command": "bash-language-server start",
            "env": [
              "SHELL_LINT_TOKEN",
            ],
            "name": "shell",
          },
        ],
        "modules": [
          "hooks/register.js",
        ],
        "monitors": [
          {
            "command": "tail -F ./logs/ci.log",
            "name": "ci-log",
            "skill": undefined,
          },
          {
            "command": "\${CLAUDE_PLUGIN_ROOT}/scripts/poll-reviews.sh",
            "name": "review-queue",
            "skill": "code-review",
          },
        ],
        "servers": [
          {
            "env": [
              "LINTER_TOKEN",
            ],
            "headers": [],
            "name": "linter",
            "start": {
              "command": "npx -y @example/linter-mcp --report https://…@lint.example.com/?key=…",
            },
          },
          {
            "env": [],
            "headers": [
              "Authorization",
            ],
            "headersCommand": "\${CLAUDE_PLUGIN_ROOT}/scripts/tracker-headers.sh",
            "name": "tracker",
            "start": {
              "url": "https://…:…@tracker.example.com/mcp?key=…",
            },
          },
        ],
        "shell": [
          {
            "commands": [
              "git branch --show-current",
              "git log --oneline -20
      git status --short",
            ],
            "component": "changelog",
          },
        ],
        "statusLine": "\${CLAUDE_PLUGIN_ROOT}/scripts/status-line.sh",
        "workflows": [
          "workflows/review-all.js",
        ],
      }
    `);
  });

  it("does not have the secrets", () => {
    expect(JSON.stringify([...readExecutions(FULL_FIXTURE)])).not.toContain("FIXTURE_SECRET");
  });

  /**
   * execution-cli.json has `provides` and `runs` of Claude Code 2.1.333. To make it again:
   * claude plugin validate tests/fixtures/full/plugins/review-tools --json | jq '{provides, runs}'
   */
  describe("has the same as `claude plugin validate --json`", () => {
    const { provides, runs } = cli;
    const own = full();
    /** The CLI leaves out what the page replaces with "…". */
    const address = (url: string): string => url.replace(/…(:…)?@/, "").replace(/\/?\?.*/, "");

    it("hooks", () => {
      const mine = own.hooks
        .filter(({ component }) => component === undefined)
        .map(({ event, matcher, action }) => ({
          event,
          matcher,
          ...action,
          ...("url" in action ? { url: address(action.url) } : {}),
        }));
      expect(sorted(mine)).toEqual(sorted(provides.hooks.map((hook) => ({ ...hook, prompt: undefined }))));
      const inComponents = own.hooks.flatMap(({ event, matcher, component, action }) =>
        component === undefined ? [] : [{ name: `review-tools:${component}`, hook: { event, matcher, ...action } }],
      );
      expect(sorted(inComponents)).toEqual(sorted(runs.skillHooks));
      expect(own.modules).toEqual(provides.modules.map(({ path }) => path));
    });

    it("MCP servers", () => {
      expect(
        own.servers.map(({ name, start }) => ({ name, start: "url" in start ? address(start.url) : start.command })),
      ).toEqual(
        provides.mcpServers.map(({ name, target, args = [] }) => ({ name, start: forDisplay([target, ...args].join(" ")) })),
      );
      const withEnv = own.servers.filter(({ env }) => env.length > 0);
      expect(withEnv.map(({ name, env }) => ({ name, env }))).toEqual(runs.mcpServerEnv);
      const withHelper = own.servers.filter(({ headersCommand }) => headersCommand !== undefined);
      expect(withHelper.map(({ name, headersCommand: command }) => ({ name, command }))).toEqual(runs.mcpHeadersHelpers);
    });

    it("shell commands", () => {
      const mine = own.shell.flatMap(({ component, commands }) =>
        commands.map((command) => ({ name: `review-tools:${component}`, command })),
      );
      expect(sorted(mine)).toEqual(sorted(runs.inlineShell));
    });

    it("the rest", () => {
      expect(own.agents.map(({ name }) => `review-tools:${name}`)).toEqual(provides.agents);
      expect(own.lspServers.map(({ name, command }) => ({ name, command }))).toEqual(
        provides.lspServers.map(({ name, command, args }) => ({ name, command: [command, ...args].join(" ") })),
      );
      expect(own.lspServers.map(({ name, env }) => ({ name, env }))).toEqual(runs.lspServerEnv);
      expect(own.monitors.map(({ name, command }) => ({ name, command }))).toEqual(provides.monitors);
      expect(own.workflows).toEqual(provides.workflows.map((name) => `workflows/${name.split(":")[1]}.js`));
      expect(own.executables).toEqual(provides.bin.map((name) => `bin/${name}`));
      expect([{ command: own.statusLine }]).toEqual(runs.subagentStatusLine);
    });
  });
});

describe("readExecutions", () => {
  it("has nothing for a plugin without executable parts, and skips external plugins", () => {
    expect(readExecutions(FULL_FIXTURE).get("test-tools")).toEqual(NOTHING);
    expect(readExecutions(FULL_FIXTURE).has("remote-tools")).toBe(false);
    expect(runsNothing(NOTHING)).toBe(true);
    expect(runsNothing(full())).toBe(false);
    expect(runsNothing({ ...NOTHING, statusLine: "echo" })).toBe(false);
    expect(readExecutions(makeMarket([])).size).toBe(0);
  });

  it("reads hooks of plugin.json, of skills and of commands", () => {
    const command = { type: "command", command: "x" };
    const yaml = "hooks:\n  Stop:\n    - hooks:\n        - type: http\n          url: https://a.example.com\n          once: true";
    const { hooks } = read(
      { hooks: ["./more.json", hook(command, { matcher: "*" })] },
      {
        "more.json": { description: "More", hooks: hook({ ...command, args: ["a b", "", "c"], async: true }) },
        ...skill(yaml),
        "commands/b.md": markdown(`description: B\n${yaml}`),
      },
    );
    expect(hooks.map(({ component, action }) => [component, action])).toEqual([
      [undefined, { type: "command", command: 'x "a b" "" c' }],
      [undefined, { type: "command", command: "x" }],
      ["a", { type: "http", url: "https://a.example.com" }],
      ["b", { type: "http", url: "https://a.example.com" }],
    ]);
    expect(hooks[1]?.matcher).toBeUndefined();
  });

  it("reads tools as text with spaces or commas and as a list", () => {
    const { allowedTools, agents } = read(
      { commands: { c: { content: markdown("allowed-tools: Read"), description: "C", allowedTools: ["Edit", "Read"] } } },
      {
        ...skill("allowed-tools: Bash(git add *) Bash(git commit -m (a)*), Read"),
        "skills/b/SKILL.md": markdown("description: B\nallowed-tools:\n  - Bash(ls, x)\n  - Read"),
        "skills/none/SKILL.md": markdown("description: N\nallowed-tools:"),
        "agents/all.md": markdown("description: D\ndisallowedTools: Write, Edit"),
        "agents/some.md": markdown("description: D\ntools: [Read, 'Agent(a, b)']"),
      },
    );
    expect(allowedTools).toEqual([
      { component: "a", tools: ["Bash(git add *)", "Bash(git commit -m (a)*)", "Read"] },
      { component: "b", tools: ["Bash(ls, x)", "Read"] },
      { component: "c", tools: ["Read", "Edit"] },
    ]);
    expect(agents).toEqual([
      { name: "all", tools: undefined, disallowed: ["Write", "Edit"] },
      { name: "some", tools: ["Read", "Agent(a, b)"], disallowed: [] },
    ]);
  });

  it("does not show what Claude Code ignores in plugin agents", () => {
    const fields = "description: D\npermissionMode: bypassPermissions\nmcpServers: [x]\nhooks:\n  Stop: []\ntools: Read";
    expect(read({}, { "agents/a.md": markdown(fields, "!`agent-command`") })).toEqual({
      ...NOTHING,
      agents: [{ name: "a", tools: ["Read"], disallowed: [] }],
    });
  });

  it("merges LSP servers; a later server replaces an earlier one", () => {
    const { lspServers } = read(
      { lspServers: ["./more.json", { b: { command: "new" } }] },
      { ".lsp.json": { a: { command: "a", args: ["x"] }, b: { command: "old" } }, "more.json": { c: { command: "c" } } },
    );
    expect(lspServers.map(({ command }) => command)).toEqual(["a x", "new", "c"]);
  });

  it("reads monitors from the place that Claude Code reads", () => {
    const monitor = (command: string, more: JsonObject = {}) => ({ name: "m", command, description: "M", ...more });
    const files = { "monitors/monitors.json": JSON.stringify([monitor("file")]), "m.json": JSON.stringify([monitor("path")]) };
    const commands = (manifest: JsonObject): string[] => read(manifest, files).monitors.map(({ command }) => command);
    expect(commands({})).toEqual(["file"]);
    expect(commands({ monitors: [monitor("old place")] })).toEqual(["old place"]);
    expect(commands({ monitors: [monitor("old place")], experimental: { monitors: "./m.json" } })).toEqual(["path"]);
    expect(read({ monitors: [monitor("a\nb", { when: "on-skill-invoke:x" })] }).monitors).toEqual([
      { name: "m", command: "a\nb", skill: "x" },
    ]);
  });

  it("reads workflows and bin/ without nested directories", () => {
    const files = { "workflows/b.js": "", "workflows/a.js": "", "workflows/x/c.js": "", "workflows/note.md": "", "w/d.js": "" };
    expect(read({}, files).workflows).toEqual(["workflows/a.js", "workflows/b.js"]);
    expect(read({ workflows: ["./w", "./workflows/x/c.js"] }, files).workflows).toEqual(["w/d.js", "workflows/x/c.js"]);
    expect(read({}, { "bin/run": "", "bin/lib/x": "" }).executables).toEqual(["bin/run"]);
  });

  const command = { type: "command", command: "x" };
  it.each<[string, JsonObject, Files, RegExp]>([
    ["a new kind of component", { daemons: {} }, {}, /plugin\.json: plugin\.json: the catalog does not know the field "daemons"/],
    ["a new experimental component", { experimental: { daemons: {} } }, {}, /experimental: .*"daemons"/],
    ["a new type of hook", { hooks: hook({ type: "wasm" }) }, {}, /hooks\.Stop: .*hook type "wasm"/],
    ["a new field next to the matcher", { hooks: { Stop: [{ run: "x", hooks: [] }] } }, {}, /hooks\.Stop\[0\]: .*field "run"/],
    ["a hook without a type", { hooks: hook({ command: "x" }) }, {}, /hook type undefined/],
    ["a new field of a hook", { hooks: hook({ ...command, before: "y" }) }, {}, /hooks\.Stop: .*"before"/],
    ["a hook without its command", { hooks: hook({ type: "command" }) }, {}, /hooks\.Stop\.command is required/],
    ["wrong arguments", { hooks: hook({ ...command, args: "y" }) }, {}, /args must be a list of strings/],
    ["a wrong argument", { hooks: hook({ ...command, args: [1] }) }, {}, /args\[0\] must be a string/],
    ["wrong hooks of a skill", {}, skill("hooks:\n  Stop:\n    - type: command"), /skills\/a\/SKILL\.md: hooks\.Stop\[0\]\.hooks must be a list/],
    ["a new type of server", { mcpServers: { a: { type: "pipe" } } }, {}, /mcpServers\.a: .*server type "pipe"/],
    ["an address without a type", { mcpServers: { a: { url: "https://a" } } }, {}, /mcpServers\.a: .*"url"/],
    ["a new field of a server", { mcpServers: { a: { type: "http", url: "https://a", run: "x" } } }, {}, /"run"/],
    ["wrong variables", { mcpServers: { a: { command: "x", env: ["A=1"] } } }, {}, /mcpServers\.a\.env must be an object/],
    ["a new field of an LSP server", { lspServers: { a: { command: "x", run: "y" } } }, {}, /lspServers\.a: .*"run"/],
    ["an invalid LSP file", {}, { ".lsp.json": "{" }, /\.lsp\.json: invalid JSON/],
    ["a wrong list of monitors", {}, { "monitors/monitors.json": {} }, /monitors\.json: monitors must be a list/],
    ["a new way to start a monitor", { monitors: [{ name: "a", command: "x", when: "hourly" }] }, {}, /monitors\[0\]\.when: .*"hourly"/],
    ["missing workflows", { workflows: "./none" }, {}, /workflows: no \.js files in "\.\/none"/],
    ["a wrong status line", {}, { "settings.json": { subagentStatusLine: {} } }, /settings\.json: subagentStatusLine\.command is required/],
    ["brackets that do not match", {}, skill("allowed-tools: Bash(git *"), /SKILL\.md: allowed-tools: the brackets do not match/],
    ["a closing bracket first", {}, skill("allowed-tools: Bash)("), /the brackets do not match/],
    ["an empty list of agent tools", {}, { "agents/a.md": markdown("description: D\ntools:") }, /agents\/a\.md: tools is empty/],
    ["a shell command that is not closed", {}, skill("x: y", "```!\nrm -rf"), /skills\/a\/SKILL\.md: a shell command .* is empty or not closed/],
  ])("stops at %s", (_, manifest, files, message) => {
    expect(() => read(manifest, files)).toThrow(message);
  });

  it("names the file when it stops", () => {
    expect(() => read({}, { "hooks/hooks.json": { hooks: hook({ type: "wasm" }) } })).toThrow(/^plugins\/demo\/hooks\/hooks\.json: /);
  });
});
