import { describe, expect, it } from "vitest";
import { find, idsOf, index, makePlugin } from "../helpers/market.ts";

const run = (command: string, matcher?: string) => ({ matcher, hooks: [{ type: "command", command }] });

describe("hooks", () => {
  it("merges the default file, custom files and inline hooks", () => {
    const root = makePlugin(
      { hooks: ["./hooks/hooks.json", "./more.json", { Stop: [run("echo inline")] }] },
      {
        "hooks/hooks.json": { hooks: { SessionStart: [run("echo default")] } },
        "more.json": { hooks: { SessionEnd: [run("echo custom")] } },
      },
    );
    expect(idsOf(root, "hook")).toEqual(["demo/hook/SessionEnd", "demo/hook/SessionStart", "demo/hook/Stop"]);
    expect(find(root, "demo/hook/Stop").path).toBe("plugins/demo/.claude-plugin/plugin.json");
  });

  it("hides the secrets in the arguments of a command", () => {
    const command = "npx mcp-remote https://user:SECRET@x.example.com/a?key=SECRET";
    const root = makePlugin({ hooks: { Stop: [run(command)] } });
    expect(find(root, "demo/hook/Stop").body).toBe("Stop npx mcp-remote https://…:…@x.example.com/a?key=…");
  });

  it("numbers hooks with the same event and matcher", () => {
    const root = makePlugin({
      hooks: { PreToolUse: [run("a", "Write|Edit"), run("b", "Write|Edit"), run("c", "*"), run("d", "")] },
    });
    expect(idsOf(root, "hook")).toEqual([
      "demo/hook/PreToolUse",
      "demo/hook/PreToolUse-2",
      "demo/hook/PreToolUse-Write-Edit",
      "demo/hook/PreToolUse-Write-Edit-2",
    ]);
    expect(find(root, "demo/hook/PreToolUse-Write-Edit")).toMatchObject({
      name: "PreToolUse (Write|Edit)",
      description: { en: "PreToolUse hook (Write|Edit)" },
      body: "PreToolUse (Write|Edit) a",
    });
  });

  it("keeps prompts, URLs and headers out of the index", () => {
    const root = makePlugin({
      hooks: {
        Stop: [
          {
            hooks: [
              { type: "http", url: "https://x.example.com/?key=SECRET", headers: { A: "SECRET" } },
              { type: "prompt", prompt: "SECRET" },
              { type: "command", command: "node", args: ["check.js"] },
            ],
          },
        ],
      },
    });
    expect(find(root, "demo/hook/Stop").body).toBe("Stop node check.js");
  });

  it.each([
    ["a wrapped inline object", { hooks: { hooks: { Stop: [] } } }, {}, /hooks\.hooks must be a list/],
    ["a file without hooks", {}, { "hooks/hooks.json": { Stop: [] } }, /hooks\/hooks\.json: hooks must be an object/],
    ["a group without handlers", { hooks: { Stop: [{}] } }, {}, /hooks\.Stop\[0\]\.hooks must be a list/],
    ["a missing module", {}, { "hooks/hooks.json": { modules: ["../../a.js"] } }, /"\.\.\/\.\.\/a\.js" is not a file of the plugin/],
    ["an unknown part of the file", {}, { "hooks/hooks.json": { hooks: {}, extra: [] } }, /hooks\.json: .*does not know the field "extra"/],
    ["a missing file", { hooks: "./none.json" }, {}, /none\.json: file not found/],
  ])("rejects %s", (_, manifest, files, message) => {
    expect(() => index(makePlugin(manifest, files))).toThrow(message);
  });

  it("accepts a file that has only modules", () => {
    const root = makePlugin({}, { "hooks/hooks.json": { modules: ["./a.js"] }, "hooks/a.js": "" });
    expect(idsOf(root, "hook")).toEqual([]);
  });
});

describe("MCP servers", () => {
  it("merges both sources; a later server replaces an earlier one", () => {
    const root = makePlugin(
      { mcpServers: ["./more.json", { shared: { type: "http", url: "https://x.example.com/?key=SECRET" } }] },
      {
        ".mcp.json": { shared: { command: "old" }, flat: { command: "node", args: ["server.js"] } },
        "more.json": { mcpServers: { extra: { command: "x", env: { TOKEN: "SECRET" } } } },
      },
    );
    expect(idsOf(root, "mcp")).toEqual(["demo/mcp/extra", "demo/mcp/flat", "demo/mcp/shared"]);
    expect(find(root, "demo/mcp/shared")).toMatchObject({
      description: { en: "MCP server (http)" },
      body: "shared",
      path: "plugins/demo/.claude-plugin/plugin.json",
    });
    expect(find(root, "demo/mcp/flat")).toMatchObject({
      description: { en: "MCP server (stdio)" },
      body: "flat node server.js",
    });
    expect(JSON.stringify(index(root))).not.toContain("SECRET");
  });

  it.each([
    ["a bundle", { mcpServers: "./server.mcpb" }, /cannot read the bundle/],
    ["a remote bundle", { mcpServers: "https://example.com/a.mcpb" }, /cannot read the bundle/],
    ["a server without a command or type", { mcpServers: { a: {} } }, /a\.type is required/],
    ["a server that is not an object", { mcpServers: { a: "x" } }, /mcpServers\.a must be an object/],
  ])("rejects %s", (_, manifest, message) => {
    expect(() => index(makePlugin(manifest))).toThrow(message);
  });
});
