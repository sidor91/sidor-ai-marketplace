import { describe, expect, it } from "vitest";
import {
  type Facets,
  formatState,
  type PageState,
  parseState,
  withFilter,
  withoutFilters,
  withoutQueryType,
  withText,
} from "../../src/search/url-state.ts";

const facets: Facets = {
  types: ["plugin", "skill", "agent", "command", "hook", "mcp"],
  categories: ["deploy", "quality"],
  tags: ["c++, qt", "git", "review"],
};
const state = (fields: Partial<PageState> = {}): PageState => ({
  text: "",
  types: [],
  categories: [],
  tags: [],
  dropped: [],
  ...fields,
});

describe("state in the URL", () => {
  it("has no parameters for an empty state", () => {
    expect(formatState(state())).toBe("");
    expect(formatState(state({ text: "  " }))).toBe("");
    expect(parseState("", facets)).toEqual(state());
  });

  it("reads back what it wrote", () => {
    const full = state({
      text: "скіл для рев'ю & <b>тестів</b>",
      types: ["skill", "agent"],
      categories: ["quality"],
      tags: ["c++, qt", "review"],
    });
    expect(parseState(formatState(full), facets)).toEqual(full);
  });

  it("uses the parameters from the specification", () => {
    const url = formatState(state({ text: "lint", types: ["skill"], categories: ["quality"], tags: ["review"] }));
    expect(url).toBe("?q=lint&type=skill&category=quality&tag=review");
  });

  it("ignores unknown and repeated values", () => {
    const search = "?type=script&type=skill&type=skill&category=__proto__&tag=GIT&anytype=yes&x=1";
    expect(parseState(search, facets)).toEqual(state({ types: ["skill"] }));
  });

  it("makes one line of the query and limits its length", () => {
    expect(parseState("?q=a%0A%0Ab", facets).text).toBe("a b");
    expect(parseState(`?q=${"a".repeat(5000)}`, facets).text).toHaveLength(300);
  });

  it("remembers that the type from the query was removed", () => {
    const url = formatState(state({ text: "скіл для рев'ю", dropped: ["skill"] }));
    expect(new URLSearchParams(url).get("anytype")).toBe("1");
    expect(parseState(url, facets).dropped).toEqual(["skill"]);
  });

  it("ignores anytype when the query names no type", () => {
    expect(parseState("?q=review&anytype=1", facets).dropped).toEqual([]);
  });
});

describe("changing the text", () => {
  const dropped = state({ text: "скіл для рев'ю", dropped: ["skill"] });

  it("keeps the type removed while it is the same", () => {
    expect(withText(dropped, "скіл для рев'ю коду").dropped).toEqual(["skill"]);
    expect(withText(dropped, "скіл ").dropped).toEqual(["skill"]);
  });

  it("turns the filter on for a new type or a new query", () => {
    expect(withText(dropped, "агент для рев'ю").dropped).toEqual([]);
    expect(withText(dropped, "").dropped).toEqual([]);
  });
});

describe("changing the filters", () => {
  it("adds and removes a value", () => {
    const one = withFilter(state(), "tags", "review", true, facets);
    expect(one.tags).toEqual(["review"]);
    expect(withFilter(one, "tags", "review", true, facets).tags).toEqual(["review"]);
    expect(withFilter(one, "tags", "review", false, facets).tags).toEqual([]);
    expect(withFilter(one, "tags", "git", true, facets).tags).toEqual(["git", "review"]);
  });

  it("removes one of the types named in the query", () => {
    const query = state({ text: "скіл або агент для тестів" });
    expect(withoutQueryType(query, "skill", ["skill", "agent"])).toEqual({ ...query, types: ["agent"] });
    expect(withoutQueryType(query, "skill", ["skill"])).toEqual({ ...query, dropped: ["skill"] });
  });

  it("clears the filters and keeps the query", () => {
    const full = state({ text: "lint", types: ["skill"], categories: ["quality"], tags: ["git"] });
    expect(withoutFilters(full)).toEqual(state({ text: "lint" }));
  });
});
