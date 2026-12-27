import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { addedPlugins, isFromElsewhere } from "../../src/bundle/dependencies.ts";
import { type Dependency, dependencyId, readDependencies } from "../../src/indexer/dependencies.ts";
import { makeMarket, makePlugin } from "../helpers/market.ts";

const FIXTURE = fileURLToPath(new URL("../fixtures/dependencies", import.meta.url));

/** A marketplace where every plugin has the given `dependencies` in its plugin.json. */
function market(plugins: Record<string, unknown>): string {
  return makeMarket(
    Object.keys(plugins).map((name) => ({ name, source: `./plugins/${name}` })),
    Object.fromEntries(
      Object.entries(plugins).map(([name, dependencies]) => [
        `plugins/${name}/.claude-plugin/plugin.json`,
        { name, description: name, dependencies },
      ]),
    ),
  );
}
const read = (plugins: Record<string, unknown>, name = "demo"): Dependency[] | undefined =>
  readDependencies(market(plugins)).get(name);
const idsOf = (all: Dependency[] | undefined): string[] | undefined => all?.map(dependencyId);

describe("readDependencies", () => {
  it("finds direct, indirect, shared and external dependencies", () => {
    const all = readDependencies(FIXTURE);
    expect(all.get("team-flow")).toEqual([
      { name: "review-agent", requiredBy: [{ plugin: "team-flow", version: "^1.0.0" }] },
      {
        name: "shared-rules",
        requiredBy: [
          { plugin: "team-flow", version: ">=1.2.0 <2.0.0" },
          { plugin: "review-agent", version: "^1.0.0" },
        ],
      },
      { name: "audit-log", marketplace: "other-market", requiredBy: [{ plugin: "team-flow", version: "~2.1.0" }] },
      { name: "guard-hooks", requiredBy: [{ plugin: "review-agent" }] },
    ]);
    expect(idsOf(all.get("docs-flow"))).toEqual(["shared-rules", "remote-kit", "guard-hooks"]);
    expect(idsOf(all.get("remote-kit"))).toEqual(["guard-hooks"]);
    expect(all.has("shared-rules")).toBe(false);
  });

  it("does not stop at a cycle", () => {
    const all = readDependencies(market({ a: ["b"], b: ["c"], c: ["a"], demo: ["demo"] }));
    expect(idsOf(all.get("a"))).toEqual(["b", "c"]);
    expect(idsOf(all.get("b"))).toEqual(["c", "a"]);
    expect(idsOf(all.get("c"))).toEqual(["a", "b"]);
    expect(all.has("demo")).toBe(false);
  });

  it("knows all forms", () => {
    const name = "rules";
    expect(read({ rules: undefined, demo: ["rules"] })).toEqual([{ name, requiredBy: [{ plugin: "demo" }] }]);
    expect(read({ rules: undefined, demo: ["rules@test-market"] })).toEqual([{ name, requiredBy: [{ plugin: "demo" }] }]);
    expect(idsOf(read({ demo: ["rules@other", { name, marketplace: "third" }] }))).toEqual(["rules@other", "rules@third"]);
    expect(read({ rules: undefined, demo: [{ name, version: "^1.0.0" }, "rules"] })?.[0]?.requiredBy).toEqual([
      { plugin: "demo", version: "^1.0.0" },
      { plugin: "demo" },
    ]);
    expect(read({ demo: [] })).toBeUndefined();
  });

  it("does not mix up a plugin with its namesake from another marketplace", () => {
    expect(idsOf(read({ demo: ["demo@other", "rules@other", "rules"], rules: ["deep"], deep: undefined }))).toEqual([
      "demo@other",
      "rules@other",
      "rules",
      "deep",
    ]);
  });

  it.each(["^1.0.0", "~2.1", ">=1.0.0 <2", "1.x || >=2.5.0", "*", "1.0.0 - 2.0.0", ">= 1.0", "=1.0.0", "^2.0.0-0", "1.0.0-beta.1+5"])(
    "takes the range %s",
    (version) => {
      expect(read({ rules: undefined, demo: [{ name: "rules", version }] })?.[0]?.requiredBy[0]?.version).toBe(version);
    },
  );

  it.each<[string, unknown, string]>([
    ["a map", { rules: "^1.0.0" }, "dependencies must be a list"],
    ["a text", "rules", "dependencies must be a list"],
    ["a number", [5], "dependencies[0] must be a string"],
    ["a version in a text", ["rules@^1.0.0"], 'dependencies[0]: "^1.0.0" is not the name'],
    ["an empty marketplace", ["rules@"], 'dependencies[0]: "" is not the name'],
    ["a path", ["../rules"], 'dependencies[0]: "../rules" is not the name'],
    ["HTML", ["<img src=x>"], 'dependencies[0]: "<img src=x>" is not the name'],
    ["no name", [{ version: "^1.0.0" }], "dependencies[0].name is required"],
    ["an unknown field", [{ name: "rules", optional: true }], 'the catalog does not know the field "optional"'],
    ["a range that is not semver", [{ name: "rules", version: "latest" }], '"latest" is not a semver range'],
    ["a range with a comma", [{ name: "rules", version: "1.0.0,2.0.0" }], "is not a semver range"],
    ["a plugin that the marketplace does not have", ["rules", "gone"], 'dependencies[1]: .claude-plugin/marketplace.json has no plugin "gone"'],
    ["another case of letters", ["Rules"], 'has no plugin "Rules"'],
  ])("stops at %s", (_, dependencies, message) => {
    const run = (): unknown => read({ rules: undefined, demo: dependencies });
    expect(run).toThrow(message);
    expect(run).toThrow("plugins/demo/.claude-plugin/plugin.json: ");
  });

  it("wants the dependencies of a plugin from this repository in its plugin.json", () => {
    expect(() => readDependencies(makePlugin({}, {}, { dependencies: ["demo"] }))).toThrow(
      '.claude-plugin/marketplace.json: plugin "demo": dependencies: move them to the plugin\'s plugin.json',
    );
  });

  it("reads the marketplace entry of a plugin from an external source", () => {
    const entry = { name: "demo", source: { source: "github", repo: "a/b" } };
    expect(readDependencies(makeMarket([entry])).size).toBe(0);
    expect(() => readDependencies(makeMarket([{ ...entry, dependencies: ["gone"] }]))).toThrow(
      '.claude-plugin/marketplace.json: plugin "demo": dependencies[0]: ',
    );
  });
});

describe("addedPlugins", () => {
  const all = new Map([
    ["a", ["rules", "log@other"]],
    ["b", ["rules", "a", "log@other"]],
  ]);

  it("names every plugin once, with all that need it", () => {
    expect(addedPlugins(["a", "b"], all)).toEqual([
      { id: "rules", neededBy: ["a", "b"] },
      { id: "log@other", neededBy: ["a", "b"] },
    ]);
    expect(addedPlugins(["b"], all).map(({ id }) => id)).toEqual(["rules", "a", "log@other"]);
  });

  it("leaves out what is chosen", () => {
    expect(addedPlugins(["rules", "a"], all)).toEqual([{ id: "log@other", neededBy: ["a"] }]);
    expect(addedPlugins(["rules"], all)).toEqual([]);
    expect(addedPlugins([], all)).toEqual([]);
  });

  it("knows the plugins that the catalog does not have", () => {
    expect(addedPlugins(["a"], all).map(isFromElsewhere)).toEqual([false, true]);
  });
});
