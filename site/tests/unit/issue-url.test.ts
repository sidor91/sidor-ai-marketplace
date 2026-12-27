import { describe, expect, it } from "vitest";
import { issueUrl, type IssueText } from "../../src/search/issue-url.ts";

const text: IssueText = {
  title: "Suggestion: {query}",
  titleWithoutQuery: "Suggestion",
  query: "Query:",
  filters: "Filters:",
  prompt: "Describe it:",
};
const params = (url: string): URLSearchParams => new URL(url).searchParams;

describe("address of a new issue", () => {
  it("has the query in the title and in the body", () => {
    const url = issueUrl("owner/repo", " a&b=c#d $& ", ["quality"], text);
    expect(url.startsWith("https://github.com/owner/repo/issues/new?")).toBe(true);
    expect(params(url).get("title")).toBe("Suggestion: a&b=c#d $&");
    expect(params(url).get("body")).toBe("Query:\n\n> a&b=c#d $&\n\nFilters: quality\n\nDescribe it:\n\n");
  });

  it("works without a query", () => {
    const url = issueUrl("owner/repo", "", [], text);
    expect(params(url).get("title")).toBe("Suggestion");
    expect(params(url).get("body")).toBe("Describe it:\n\n");
  });

  it("shortens a long title, not the body", () => {
    const url = issueUrl("owner/repo", "я".repeat(300), [], text);
    expect(params(url).get("title")).toBe(`Suggestion: ${"я".repeat(120)}…`);
    expect(params(url).get("body")).toContain("я".repeat(300));
  });
});
