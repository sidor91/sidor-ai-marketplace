import { describe, expect, it } from "vitest";
import { readExamples } from "../../src/indexer/catalog-metadata.ts";
import type { JsonObject } from "../../src/indexer/types.ts";
import { find, FULL_FIXTURE, index, makePlugin, markdown } from "../helpers/market.ts";

const plugin = (catalog: unknown): string =>
  makePlugin(
    { metadata: { catalog }, keywords: ["one"], mcpServers: { api: { command: "x" } } },
    { "skills/a/SKILL.md": markdown("description: A"), "agents/team/b.md": markdown("description: B") },
  );

describe("metadata.catalog", () => {
  it("adds Ukrainian texts to the plugin and its components", () => {
    const root = plugin({
      descriptionUk: "Демо",
      keywordsUk: ["один", "one"],
      components: {
        "skills/a": { descriptionUk: "Скіл А", keywordsUk: ["а"] },
        "agents/team/b": { keywordsUk: ["б"] },
        "mcp/api": { descriptionUk: "Сервер" },
      },
    });
    expect(find(root, "demo")).toMatchObject({
      description: { en: "Demo", uk: "Демо" },
      keywords: ["one", "один"],
    });
    expect(find(root, "demo/skill/a")).toMatchObject({
      description: { en: "A", uk: "Скіл А" },
      keywords: ["а"],
    });
    expect(find(root, "demo/agent/team/b").keywords).toEqual(["б"]);
    expect(find(root, "demo/mcp/api").description.uk).toBe("Сервер");
  });

  it("is optional", () => {
    expect(find(FULL_FIXTURE, "test-tools").description).toEqual({ en: "Helps to write tests first" });
    expect(index(makePlugin({ metadata: { other: 1 } })).artifacts).toHaveLength(1);
  });

  it.each<[string, JsonObject, RegExp]>([
    ["an unknown component", { components: { "skills/x": {} } }, /no component "skills\/x" \(found: skills\/a, agents\/team\/b, mcp\/api\)/],
    ["an inherited key", { components: { constructor: {} } }, /no component "constructor"/],
    ["an unknown field", { keywordUk: [] }, /unknown field "keywordUk"/],
    ["an unknown component field", { components: { "skills/a": { name: "x" } } }, /unknown field "name"/],
    ["an incomplete example", { examples: [{ uk: "Так" }] }, /examples\[0\]\.en is required/],
    ["examples that are not a list", { examples: {} }, /examples must be a list/],
  ])("rejects %s", (_, catalog, message) => {
    expect(() => index(plugin(catalog))).toThrow(message);
    expect(() => index(plugin(catalog))).toThrow(/^plugins\/demo\/\.claude-plugin\/plugin\.json: /);
  });

  it("reads examples", () => {
    expect(readExamples([{ uk: "Так", en: "Yes" }], "plugin.json")).toEqual([{ uk: "Так", en: "Yes" }]);
  });
});
