import { describe, expect, it } from "vitest";
import { tokenize } from "../../src/search/normalize.ts";
import { parseQuery } from "../../src/search/query.ts";

describe("tokenize", () => {
  it.each(["рев'ю", "рев’ю", "ревʼю", "ревю", "РЕВ'Ю"])("reads %s as one word", (text) => {
    expect(tokenize(text)).toEqual(["ревю"]);
  });

  it("splits names and punctuation, folds compatible characters", () => {
    expect(tokenize("code-review, git:tidy (ﬁx) １２")).toEqual(["code", "review", "git", "tidy", "fix", "12"]);
  });

  it("composes letters typed with combining marks", () => {
    expect(tokenize("и\u0306")).toEqual(["й"]);
  });

  it("finds no words in an empty text", () => {
    expect(tokenize(" —!? ")).toEqual([]);
  });
});

describe("parseQuery", () => {
  it("drops service words and turns the type word into a filter", () => {
    expect(parseQuery("Мені треба скіл для рев'ю коду")).toEqual({ words: ["ревю", "коду"], types: ["skill"] });
    expect(parseQuery("I need a skill for code review")).toEqual({ words: ["code", "review"], types: ["skill"] });
  });

  it("keeps a query made only of service words", () => {
    expect(parseQuery("що це")).toEqual({ words: ["що", "це"], types: [] });
    expect(parseQuery("for me")).toEqual({ words: ["for", "me"], types: [] });
  });

  it("keeps the type word when it is the only meaningful one", () => {
    expect(parseQuery("мені треба скіл")).toEqual({ words: ["скіл"], types: [] });
    expect(parseQuery("скіл чи агент")).toEqual({ words: ["скіл", "агент"], types: [] });
  });

  it("returns the type word to the search when its filter is removed", () => {
    expect(parseQuery("скіл для рев'ю", { typeFilter: false })).toEqual({ words: ["скіл", "ревю"], types: [] });
  });

  it("joins neighbouring type words", () => {
    expect(parseQuery("скіл або агент для тестів")).toEqual({ words: ["тестів"], types: ["skill", "agent"] });
    expect(parseQuery("skills, skill git")).toEqual({ words: ["git"], types: ["skill"] });
  });

  it("treats later type words as the subject of the search", () => {
    expect(parseQuery("skill for writing hooks")).toEqual({ words: ["writing", "hooks"], types: ["skill"] });
    expect(parseQuery("review для агентів")).toEqual({ words: ["review", "агентів"], types: [] });
  });

  it("reads each word once", () => {
    expect(parseQuery("git git GIT")).toEqual({ words: ["git"], types: [] });
  });

  it("does not mistake similar words and object keys for types", () => {
    expect(parseQuery("скільки constructor")).toEqual({ words: ["скільки", "constructor"], types: [] });
  });

  it("returns nothing for an empty query", () => {
    expect(parseQuery("  ")).toEqual({ words: [], types: [] });
  });
});
