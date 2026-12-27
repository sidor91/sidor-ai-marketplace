import { type Selection, selectKnown } from "./names.ts";

const PARAMETER = "p";

/** The query string of a link to the bundle. Commas stay readable: names cannot have them. */
export function formatShared(plugins: readonly string[]): string {
  return `?${PARAMETER}=${plugins.map(encodeURIComponent).join(",")}`;
}

/** The bundle from the query string of the page; undefined if the link names no plugins. */
export function parseShared(search: string, known: readonly string[]): Selection | undefined {
  const names = new URLSearchParams(search)
    .getAll(PARAMETER)
    .flatMap((value) => value.split(","))
    .map((name) => name.trim())
    .filter(Boolean);
  return names.length > 0 ? selectKnown(names, known) : undefined;
}
