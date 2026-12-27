/** GitHub limits the title to 256 characters. */
const MAX_TITLE_LENGTH = 120;

export interface IssueText {
  /** Title; `{query}` stands for the text of the query. */
  title: string;
  titleWithoutQuery: string;
  /** Label before the query in the body. */
  query: string;
  /** Label before the filters in the body. */
  filters: string;
  /** What the author of the issue should add. */
  prompt: string;
}

/** Address of the form for a new GitHub issue. Nothing is sent until the user opens it. */
export function issueUrl(repo: string, query: string, filters: string[], text: IssueText): string {
  const asked = query.trim();
  const title = asked ? text.title.replace("{query}", () => shorten(asked)) : text.titleWithoutQuery;
  const body = [
    ...(asked ? [`${text.query}\n\n> ${asked}`] : []),
    ...(filters.length > 0 ? [`${text.filters} ${filters.join(", ")}`] : []),
    text.prompt,
  ].join("\n\n");
  return `https://github.com/${repo}/issues/new?${new URLSearchParams({ title, body: `${body}\n\n` })}`;
}

function shorten(text: string): string {
  const characters = [...text];
  return characters.length > MAX_TITLE_LENGTH ? `${characters.slice(0, MAX_TITLE_LENGTH).join("")}…` : text;
}
