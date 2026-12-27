import { describe, expect, it } from "vitest";
import { find, idsOf, index, makePlugin, markdown } from "../helpers/market.ts";

const doc = markdown("description: Text");

// Expected results match `claude plugin validate --json` for the same layouts.
describe("component paths", () => {
  it("adds custom skill directories to skills/", () => {
    const root = makePlugin(
      { skills: ["./more", "./single"] },
      {
        "skills/one/SKILL.md": doc,
        "skills/group/nested/SKILL.md": doc,
        "more/two/SKILL.md": doc,
        "single/SKILL.md": doc,
      },
    );
    expect(idsOf(root, "skill")).toEqual(["demo/skill/one", "demo/skill/single", "demo/skill/two"]);
  });

  it("reads a root SKILL.md only when it is alone or listed", () => {
    const files = { "SKILL.md": doc };
    const both = { ...files, "skills/one/SKILL.md": doc };
    expect(idsOf(makePlugin({}, files), "skill")).toEqual(["demo/skill/demo"]);
    expect(idsOf(makePlugin({}, both), "skill")).toEqual(["demo/skill/one"]);
    expect(idsOf(makePlugin({ skills: "." }, both), "skill")).toEqual(["demo/skill/demo", "demo/skill/one"]);
  });

  it("replaces commands/ and agents/ with custom paths", () => {
    const root = makePlugin(
      { commands: ["./extras", "./one/x.md"], agents: "./people/z.md" },
      {
        "commands/ignored.md": doc,
        "agents/ignored.md": doc,
        "extras/s/y.md": doc,
        "one/x.md": doc,
        "people/z.md": doc,
      },
    );
    expect(idsOf(root, "command")).toEqual(["demo/command/s/y", "demo/command/x"]);
    expect(idsOf(root, "agent")).toEqual(["demo/agent/z"]);
  });

  it("reads commands declared as a map", () => {
    const root = makePlugin(
      {
        commands: {
          about: { source: "./docs/about.md" },
          hi: { content: "Say **hi**", description: "Greets" },
        },
      },
      { "docs/about.md": doc, "commands/ignored.md": doc },
    );
    expect(idsOf(root, "command")).toEqual(["demo/command/about", "demo/command/hi"]);
    expect(find(root, "demo/command/hi")).toMatchObject({
      description: { en: "Greets" },
      body: "Say hi",
      path: "plugins/demo/.claude-plugin/plugin.json",
    });
  });

  it.each([
    ["leaves the plugin", { agents: "./../other/a.md" }, /plugin\.json: agents: .*leaves the plugin/],
    ["is absolute", { skills: "/etc" }, /skills: a path must start with/],
    ["has no skills", { skills: "./none" }, /skills: no SKILL\.md in "\.\/none"/],
    ["has no commands", { commands: "./none" }, /commands: no \.md files/],
    ["is an agent directory", { agents: "./agents" }, /must be a \.md file/],
    ["is a missing agent", { agents: "./a.md" }, /^plugins\/demo\/a\.md: file not found/],
    ["is an ambiguous command", { commands: { a: {} } }, /commands\.a needs either source or content/],
  ])("rejects a path that %s", (_, manifest, message) => {
    expect(() => index(makePlugin(manifest))).toThrow(message);
  });

  it("rejects two skills with the same directory name", () => {
    const root = makePlugin({ skills: "./more" }, { "skills/a/SKILL.md": doc, "more/a/SKILL.md": doc });
    expect(() => index(root)).toThrow(/"demo\/skill\/a" is already defined in plugins\/demo\/more\/a/);
  });
});

describe("names", () => {
  it("uses the frontmatter name, then the directory or file name", () => {
    const root = makePlugin(
      {},
      {
        "skills/a/SKILL.md": markdown("name: renamed\ndescription: Text"),
        "skills/b/SKILL.md": doc,
        "agents/c.md": doc,
        "agents/team/d.md": markdown("name: lead\ndescription: Text"),
        "commands/git/e.md": markdown("name: ignored\ndescription: Text"),
      },
    );
    const names = index(root).artifacts.map((a) => [a.id, a.name]);
    expect(Object.fromEntries(names)).toEqual({
      demo: "demo",
      "demo/agent/c": "c",
      "demo/agent/team/d": "team:lead",
      "demo/command/git/e": "git:e",
      "demo/skill/a": "renamed",
      "demo/skill/b": "b",
    });
  });
});

describe("frontmatter", () => {
  const skill = (text: string): string => makePlugin({}, { "skills/a/SKILL.md": text });

  it.each([
    ["broken YAML", markdown("description: Use when: a, b: c"), /invalid frontmatter/],
    ["an unclosed block", "---\ndescription: Text\n", /closing --- is missing/],
    ["no frontmatter", "Just text", /description is required/],
    ["an empty description", markdown('description: " "'), /description is required/],
    ["a description that is not text", markdown("description: [a]"), /description must be a string/],
    ["a list instead of fields", markdown("- a"), /frontmatter must be an object/],
  ])("rejects %s and names the file", (_, text, message) => {
    expect(() => index(skill(text))).toThrow(message);
    expect(() => index(skill(text))).toThrow(/^plugins\/demo\/skills\/a\/SKILL\.md: /);
  });

  it.each(["js", "javascript"])("never runs %s frontmatter", (language) => {
    const code = `---${language}\n{ description: (globalThis.pwned = "yes") }\n---\n`;
    expect(() => index(skill(code))).toThrow(/only YAML frontmatter/);
    expect(globalThis).not.toHaveProperty("pwned");
  });

  it("joins a multi-line description", () => {
    const root = skill(markdown("description: >\n  One\n  two."));
    expect(find(root, "demo/skill/a").description).toEqual({ en: "One two." });
  });
});
