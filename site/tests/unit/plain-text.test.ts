import { describe, expect, it } from "vitest";
import { toPlainText } from "../../src/indexer/plain-text.ts";
import { MAX_BODY_LENGTH } from "../../src/indexer/types.ts";

describe("toPlainText", () => {
  it.each([
    ["headings and emphasis", "# Title\n\nSome **bold** and *thin* text", "Title Some bold and thin text"],
    ["lists and quotes", "- one\n* two\n1. three\n> four", "one two three four"],
    ["links and images", "[text](https://a.example.com) ![alt](b.png)", "text alt"],
    ["code blocks", "Run:\n\n```bash\nnpm test\n```", "Run: npm test"],
    ["tables", "| A | B |\n|---|:-:|\n| 1 | 2 |", "A B 1 2"],
    ["HTML and comments", "<!-- note --><p class='x'>Hi</p>", "Hi"],
    ["names with underscores and dashes", "`snake_case` and code-review", "snake_case and code-review"],
    ["comparisons", "if a < b and c > d", "if a < b and c > d"],
  ])("handles %s", (_, markdown, text) => {
    expect(toPlainText(markdown)).toBe(text);
  });

  it("limits the length", () => {
    expect(toPlainText("слово ".repeat(MAX_BODY_LENGTH)).length).toBe(MAX_BODY_LENGTH);
  });
});
