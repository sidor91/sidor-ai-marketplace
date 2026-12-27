import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { find, FULL_FIXTURE, idsOf, index, makeMarket, makePlugin, markdown } from "../helpers/market.ts";

describe("full fixture", () => {
  it("contains every artifact type in a stable order", () => {
    expect(idsOf(FULL_FIXTURE)).toEqual([
      "remote-tools",
      "review-tools",
      "review-tools/agent/reviewer",
      "review-tools/agent/team/security",
      "review-tools/command/changelog",
      "review-tools/command/git/tidy",
      "review-tools/hook/PreToolUse-Bash",
      "review-tools/hook/PreToolUse-Bash-2",
      "review-tools/hook/SessionStart",
      "review-tools/mcp/linter",
      "review-tools/mcp/tracker",
      "review-tools/skill/api-review",
      "review-tools/skill/code-review",
      "test-tools",
      "test-tools/skill/tdd",
    ]);
  });

  it("gives the same output for the same content", () => {
    expect(JSON.stringify(index(FULL_FIXTURE))).toBe(JSON.stringify(index(FULL_FIXTURE)));
  });

  it("does not contain env and header values", () => {
    expect(JSON.stringify(index(FULL_FIXTURE))).not.toContain("FIXTURE_SECRET");
  });
});

describe("plugins", () => {
  it("indexes an empty marketplace", () => {
    expect(index(makeMarket([]))).toEqual({
      schemaVersion: 1,
      commit: "c0ffee",
      marketplace: { name: "test-market", repo: "owner/repo" },
      artifacts: [],
    });
  });

  it("prefers display fields of the marketplace entry and keeps tags apart from keywords", () => {
    const root = makePlugin(
      { description: "From manifest", keywords: ["manifest"] },
      { "README.md": "# Demo\n\nRead **me**." },
      { description: "From entry", tags: ["tag", "tag"], category: "quality" },
    );
    expect(find(root, "demo")).toEqual({
      id: "demo",
      type: "plugin",
      name: "demo",
      plugin: "demo",
      description: { en: "From entry" },
      keywords: ["manifest"],
      tags: ["tag"],
      category: "quality",
      revision: { sha: "abc123", date: "2026-01-02T03:04:05Z" },
      body: "Demo Read me.",
      path: "plugins/demo",
    });
  });

  it("passes the category and tags of a plugin, but not its keywords, to every component", () => {
    const root = makePlugin(
      {
        keywords: ["word"],
        hooks: { Stop: [{ hooks: [{ type: "command", command: "x" }] }] },
        mcpServers: { api: { command: "x" } },
      },
      {
        "skills/a/SKILL.md": markdown("description: A"),
        "agents/b.md": markdown("description: B"),
        "commands/c.md": markdown("description: C"),
      },
      { tags: ["one", "two"], category: "quality" },
    );
    const components = index(root).artifacts.filter((a) => a.type !== "plugin");
    expect(components).toHaveLength(5);
    for (const component of components) {
      expect(component).toMatchObject({ keywords: [], tags: ["one", "two"], category: "quality" });
    }
  });

  it("gives an empty list of tags to a plugin without them", () => {
    expect(find(makePlugin(), "demo").tags).toEqual([]);
  });

  it("gives the version to the plugin, but not to its components", () => {
    const root = makePlugin({ version: "1.2.0-beta.1+7" }, { "skills/a/SKILL.md": markdown("description: A") });
    expect(find(root, "demo").version).toBe("1.2.0-beta.1+7");
    expect(find(root, "demo/skill/a")).not.toHaveProperty("version");
  });

  it("does not need a version, and does not take it from the entry", () => {
    expect(find(makePlugin({}, {}, { version: "1.0.0" }), "demo").version).toBeUndefined();
  });

  it.each(["", "1.0", "v1.0.0", "^1.0.0", " 1.0.0", 1, null])("rejects the version %j", (version) => {
    expect(() => index(makePlugin({ version }))).toThrow(
      /^plugins\/demo\/\.claude-plugin\/plugin\.json: version must be semver/,
    );
  });

  it("describes a plugin from an external source by its entry only", () => {
    const root = makeMarket([{ name: "far", source: { source: "github", repo: "a/b" }, description: "Far", tags: ["t"], version: "1.0.0" }]);
    const [plugin, ...rest] = index(root).artifacts;
    expect(plugin).toMatchObject({ id: "far", tags: ["t"], body: "", path: ".claude-plugin/marketplace.json" });
    expect(plugin?.revision).toBeUndefined();
    expect(plugin?.version).toBeUndefined();
    expect(rest).toEqual([]);
  });

  it.each([
    ["a plugin that is not listed", makeMarket([], { "plugins/lost/README.md": "x" }), /^plugins\/lost: .*not listed/],
    ["a source outside plugins/", makeMarket([{ name: "a", source: "./../a" }]), /"a": source must be/],
    ["a source that climbs up", makeMarket([{ name: "a", source: "./plugins/.." }]), /"a": source must be/],
    ["a missing manifest", makeMarket([{ name: "a", source: "./plugins/a" }], { "plugins/a/x": "" }), /^plugins\/a\/\.claude-plugin\/plugin\.json: file not found/],
    ["a different name in plugin.json", makePlugin({ name: "other" }), /plugin\.json: name must be "demo"/],
    ["a missing description", makePlugin({ description: undefined }), /description is required/],
    ["components in the entry", makePlugin({}, {}, { skills: ["./x"] }), /move "skills"/],
    ["invalid JSON", makePlugin({}, { ".claude-plugin/plugin.json": "{" }), /plugin\.json: invalid JSON/],
    ["a plugin listed twice", makeMarket([1, 2].map(() => ({ name: "a", source: { source: "npm" } }))), /listed twice/],
    ["wrong keywords", makePlugin({ keywords: "one" }), /keywords must be a list/],
    ["a name that a shell would run", makeMarket([{ name: "a;id", source: { source: "npm" } }]), /plugins\[0\]\.name: "a;id" must have only/],
    ["a name that looks like an option", makeMarket([{ name: "--config", source: { source: "npm" } }]), /"--config" must have only/],
    ["wrong tags", makePlugin({}, {}, { tags: "one" }), /marketplace\.json: plugin "demo": tags must be a list/],
  ])("rejects %s", (_, root, message) => {
    expect(() => index(root)).toThrow(message);
  });

  it("rejects symbolic links, even to a file inside the plugin", () => {
    const root = makePlugin({}, { "skills/a/SKILL.md": markdown("description: A") });
    symlinkSync("SKILL.md", join(root, "plugins/demo/skills/a/COPY.md"));
    expect(() => index(root)).toThrow(/^plugins\/demo\/skills\/a\/COPY\.md: symbolic links/);
  });

  it("rejects a plugin directory that is a symbolic link", () => {
    const root = makePlugin();
    symlinkSync("demo", join(root, "plugins/link"));
    expect(() => index(root)).toThrow(/^plugins\/link: symbolic links/);
  });
});
