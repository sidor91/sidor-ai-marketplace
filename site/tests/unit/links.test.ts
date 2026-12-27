import { describe, expect, it } from "vitest";
import type { ArtifactType } from "../../src/indexer/types.ts";
import { artifactHref, codeUrl, componentAnchor, pluginHref, searchHref } from "../../src/links.ts";

const component = (type: ArtifactType, slug: string) => ({ id: `demo/${type}/${slug}`, type, plugin: "demo" });
const PAGE = "/sidor-ai-marketplace/uk/plugins/demo/";

describe("links", () => {
  it("lead to the search page, with filters or without them", () => {
    expect(searchHref("en")).toBe("/sidor-ai-marketplace/en/");
    expect(searchHref("uk", { tag: "a&b" })).toBe("/sidor-ai-marketplace/uk/?tag=a%26b");
  });

  it("lead to a plugin and to the place of a component on its page", () => {
    expect(artifactHref("uk", { id: "demo", type: "plugin", plugin: "demo" })).toBe(PAGE);
    expect(artifactHref("uk", component("skill", "code-review"))).toBe(`${PAGE}#skill-code-review`);
    expect(pluginHref("uk", "a/../b")).toBe("/sidor-ai-marketplace/uk/plugins/a%2F..%2Fb/");
  });

  it("have a different anchor for every component", () => {
    const anchors = [
      component("agent", "team/security"),
      component("agent", "team-security"),
      component("skill", "team-security"),
      component("mcp", "my server"),
      component("mcp", "my%20server"),
    ].map(componentAnchor);
    expect(new Set(anchors).size).toBe(anchors.length);
    expect(anchors.join("")).not.toMatch(/\s/);
  });

  it("lead to the code of a certain commit", () => {
    expect(codeUrl("o/r", "c0ffee", "blob", "plugins/demo/a b#1.md")).toBe(
      "https://github.com/o/r/blob/c0ffee/plugins/demo/a%20b%231.md",
    );
  });
});
