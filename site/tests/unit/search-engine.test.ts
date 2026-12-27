import { describe, expect, it } from "vitest";
import type { Artifact } from "../../src/indexer/types.ts";
import { createSearch, createSearchInSteps, type SearchResult } from "../../src/search/engine.ts";
import { FULL_FIXTURE, index } from "../helpers/market.ts";

const artifact = (name: string, fields: Partial<Artifact> = {}): Artifact => ({
  id: `demo/skill/${name}`,
  type: "skill",
  name,
  plugin: "demo",
  description: { en: "Text" },
  keywords: [],
  tags: [],
  body: "",
  path: "x.md",
  ...fields,
});
const plugin = (name: string, fields: Partial<Artifact> = {}): Artifact =>
  artifact(name, { id: name, type: "plugin", plugin: name, ...fields });

const names = (hits: SearchResult["hits"]): string[] => hits.map((hit) => hit.artifact.name);
const full = createSearch(index(FULL_FIXTURE).artifacts);

describe("acceptance queries", () => {
  it("puts code-review first and shows the skill filter", () => {
    const result = full("мені треба скіл для рев'ю коду");
    expect(names(result.hits)[0]).toBe("code-review");
    expect(result.types).toEqual(["skill"]);
    expect(result.typesDropped).toBe(false);
  });

  it("finds code-review by a misspelled word", () => {
    expect(names(full("reveiw").hits)).toContain("code-review");
  });
});

it("gives the same results when it is built in steps", async () => {
  const { artifacts } = index(FULL_FIXTURE);
  const inSteps = await createSearchInSteps(artifacts);
  for (const query of ["мені треба скіл для рев'ю коду", "reveiw", ""]) expect(inSteps(query)).toEqual(full(query));
});

describe("ranking", () => {
  it("orders fields by weight: name, keywords, description, body", () => {
    // Each field holds two words, so that only the weights differ.
    const search = createSearch([
      artifact("a body", { body: "lint text" }),
      artifact("b description", { description: { en: "lint text" } }),
      artifact("c keywords", { keywords: ["lint text"] }),
      artifact("lint name"),
    ]);
    expect(names(search("lint").hits)).toEqual(["lint name", "c keywords", "b description", "a body"]);
  });

  it("searches Ukrainian descriptions", () => {
    const search = createSearch([artifact("one", { description: { en: "Text", uk: "Рев’ю змін" } }), artifact("two")]);
    expect(names(search("рев'ю").hits)).toEqual(["one"]);
  });

  it("finds a plugin by its tag, but not the components that inherit it", () => {
    const search = createSearch([plugin("demo", { tags: ["kotlin"] }), artifact("one", { tags: ["kotlin"] })]);
    expect(names(search("kotlin").hits)).toEqual(["demo"]);
  });

  it("does not count a tag that repeats a keyword twice", () => {
    const search = createSearch([
      plugin("a", { keywords: ["kotlin"], tags: ["kotlin"] }),
      plugin("b", { keywords: ["kotlin"] }),
    ]);
    const [a, b] = search("kotlin").hits;
    expect(a?.score).toBe(b?.score);
  });

  it("finds a word by its beginning in every field", () => {
    const search = createSearch([artifact("kubernetes"), artifact("two", { body: "Kubernetes" }), artifact("three")]);
    expect(names(search("kube").hits)).toEqual(["kubernetes", "two"]);
  });

  it("matches one and two letters only as a whole word", () => {
    const search = createSearch([artifact("go"), artifact("goal")]);
    expect(names(search("go").hits)).toEqual(["go"]);
  });

  it("allows one typo in five letters, two in longer words, none in shorter", () => {
    const search = createSearch([artifact("lint"), artifact("mocks"), artifact("deploy")]);
    expect(names(search("lins").hits)).toEqual([]);
    expect(names(search("mosks").hits)).toEqual(["mocks"]);
    expect(names(search("mosxs").hits)).toEqual([]);
    expect(names(search("depoly").hits)).toEqual(["deploy"]);
  });

  it("does not look for typos in the body", () => {
    const search = createSearch([artifact("one", { body: "deploy" })]);
    expect(names(search("deploy").hits)).toEqual(["one"]);
    expect(names(search("depoly").hits)).toEqual([]);
  });

  it("scores a synonym at 0.7 of the direct match", () => {
    const search = createSearch([artifact("review")]);
    const direct = search("review").hits[0]?.score ?? 0;
    expect(search("рев'ю").hits[0]?.score).toBeCloseTo(direct * 0.7);
  });

  it("keeps the order of equal results stable", () => {
    const search = createSearch([artifact("b", { keywords: ["x"] }), artifact("a", { keywords: ["x"] })]);
    expect(names(search("x").hits)).toEqual(["a", "b"]);
  });
});

describe("partial matches", () => {
  const items = ["git", "git rebase", "rebase", "git rebase two", "git rebase three"].map((name) => artifact(name));

  it("follow the full ones when there are fewer than three", () => {
    const { hits, partial } = createSearch(items.slice(0, 3))("git rebase");
    expect(names(hits)).toEqual(["git rebase"]);
    expect(names(partial).sort()).toEqual(["git", "rebase"]);
  });

  it("are hidden when there are three full ones", () => {
    const { hits, partial } = createSearch(items)("git rebase");
    expect(hits).toHaveLength(3);
    expect(partial).toEqual([]);
  });

  it("contain at least a third of the words", () => {
    const search = createSearch([artifact("git")]);
    expect(names(search("git zebra piano").partial)).toEqual(["git"]);
    expect(names(search("git zebra piano violin").partial)).toEqual([]);
  });
});

describe("filters", () => {
  const items = [
    plugin("beta", { category: "quality", tags: ["git"] }),
    plugin("alpha", { category: "docs" }),
    artifact("review", { category: "quality", tags: ["git"] }),
  ];
  const search = createSearch(items);

  it("shows plugins in alphabetical order without a query", () => {
    expect(names(search("").hits)).toEqual(["alpha", "beta"]);
    expect(names(search(" ?! ").hits)).toEqual(["alpha", "beta"]);
  });

  it("shows artifacts of the chosen type without a query", () => {
    expect(names(search("", { types: ["skill"] }).hits)).toEqual(["review"]);
  });

  it("joins values of one filter with or, different filters with and", () => {
    expect(names(search("", { types: ["skill", "plugin"], categories: ["quality"] }).hits)).toEqual(["beta", "review"]);
    expect(names(search("", { categories: ["docs"], tags: ["git"] }).hits)).toEqual([]);
    expect(names(search("review", { tags: ["git"] }).hits)).toEqual(["review"]);
  });

  it("drops the type from the query when it leaves nothing", () => {
    const result = search("агент для рев'ю");
    expect(names(result.hits)).toEqual(["review"]);
    expect(result).toMatchObject({ types: ["agent"], typesDropped: true });
  });

  it("does not claim that a dropped type helped when nothing is found anyway", () => {
    expect(search("агент для борщу")).toEqual({ hits: [], partial: [], types: ["agent"], typesDropped: false });
  });

  it("searches for the type word after the user removes its filter", () => {
    const own = createSearch([artifact("agent review"), artifact("review")]);
    const result = own("агент для рев'ю", {}, { typeFilter: false });
    expect(result.types).toEqual([]);
    expect(names(result.hits)).toEqual(["agent review"]);
    expect(names(result.partial)).toEqual(["review"]);
  });

  it("prefers the chosen type to the one in the query", () => {
    const result = search("агент для рев'ю", { types: ["skill"] });
    expect(result.types).toEqual([]);
    expect(names(result.hits)).toEqual(["review"]);
  });
});

it("returns the matched words of the index for highlighting", () => {
  expect(full("рев'ю коду").hits[0]?.terms).toEqual(expect.arrayContaining(["review", "code"]));
});
