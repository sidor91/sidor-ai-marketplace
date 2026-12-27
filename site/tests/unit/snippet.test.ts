import { describe, expect, it } from "vitest";
import { findSnippet } from "../../src/search/snippet.ts";

/** Matches are shown in brackets. */
const show = (text: string, terms: string[]): string =>
  findSnippet(text, terms)
    .map((fragment) => (fragment.match ? `[${fragment.text}]` : fragment.text))
    .join("");
const filler = (words: number): string => Array.from({ length: words }, () => "filler").join(" ");

describe("snippet", () => {
  it("is empty without a match", () => {
    expect(findSnippet("Nothing here", ["review"])).toEqual([]);
    expect(findSnippet("", ["review"])).toEqual([]);
  });

  it("marks whole words and keeps their case", () => {
    expect(show("Reviews a diff. See REVIEW.", ["review"])).toBe("Reviews a diff. See [REVIEW].");
  });

  it("joins matches next to each other", () => {
    expect(show("Code review of the code", ["code", "review"])).toBe("[Code review] of the [code]");
  });

  it("finds words with any apostrophe", () => {
    expect(show("Роби рев'ю та рев’ю", ["ревю"])).toBe("Роби [рев'ю] та [рев’ю]");
  });

  it("does not mark quotes around a word", () => {
    expect(show("run 'review' now", ["review"])).toBe("run '[review]' now");
  });

  it("cuts a long text between words", () => {
    const text = `${filler(50)} review ${filler(50)}`;
    const snippet = findSnippet(text, ["review"]).map((fragment) => fragment.text).join("");
    expect(snippet).toMatch(/^… (filler )+review( filler)+ …$/);
    expect(snippet.length).toBeLessThan(170);
  });

  it("prefers the place with the most different words", () => {
    const text = `review ${filler(50)} review of the code ${filler(50)}`;
    expect(show(text, ["review", "code"])).toContain("[review] of the [code]");
  });

  it("copes with a match longer than the snippet", () => {
    const word = "a".repeat(400);
    expect(show(`${filler(20)} ${word} end`, [word])).toContain(`[${word}]`);
  });
});
