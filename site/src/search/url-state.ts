import type { ArtifactType } from "../indexer/types.ts";
import type { Filters } from "./engine.ts";
import { parseQuery } from "./query.ts";

/** What the user asked for. The URL keeps all of it, so a link repeats the same results. */
export interface PageState extends Required<Filters> {
  text: string;
  /** Types named in the query whose filter the user removed. */
  dropped: ArtifactType[];
}

/** All filter values of the catalog, in the order they are shown. */
export type Facets = Required<Filters>;

const MAX_TEXT_LENGTH = 300;

/** Reads the query string of the page. Values that the catalog does not have are ignored. */
export function parseState(search: string, facets: Facets): PageState {
  const params = new URLSearchParams(search);
  const known = <T extends string>(name: string, values: T[]): T[] => {
    const asked = params.getAll(name);
    return values.filter((value) => asked.includes(value));
  };
  const text = (params.get("q") ?? "").replace(/\s+/g, " ").slice(0, MAX_TEXT_LENGTH);
  return {
    text,
    types: known("type", facets.types),
    categories: known("category", facets.categories),
    tags: known("tag", facets.tags),
    dropped: params.get("anytype") === "1" ? parseQuery(text).types : [],
  };
}

/** The query string for a state: empty or starting with "?". */
export function formatState({ text, types, categories, tags, dropped }: PageState): string {
  const params = new URLSearchParams();
  if (text.trim()) params.set("q", text.trim());
  for (const type of types) params.append("type", type);
  for (const category of categories) params.append("category", category);
  for (const tag of tags) params.append("tag", tag);
  if (dropped.length > 0) params.set("anytype", "1");
  return params.size > 0 ? `?${params}` : "";
}

/** A type that was not in the query before turns the filter on again. */
export function withText(state: PageState, text: string): PageState {
  const { types } = parseQuery(text);
  const keepDropped = text.trim() !== "" && types.every((type) => state.dropped.includes(type));
  return { ...state, text, dropped: keepDropped ? state.dropped : [] };
}

/** The values stay in the order of `facets`, so equal states have equal addresses. */
export function withFilter(
  state: PageState,
  group: keyof Filters,
  value: string,
  on: boolean,
  facets: Facets,
): PageState {
  const selected: string[] = state[group];
  const values: string[] = facets[group];
  return { ...state, [group]: values.filter((item) => (item === value ? on : selected.includes(item))) };
}

/**
 * Removes a type named in the query. The engine can ignore only all such types
 * at once, so the ones that are left become filters set by hand.
 */
export function withoutQueryType(state: PageState, type: ArtifactType, queryTypes: ArtifactType[]): PageState {
  const types = queryTypes.filter((item) => item !== type);
  return types.length > 0 ? { ...state, types } : { ...state, dropped: queryTypes };
}

export function withoutFilters(state: PageState): PageState {
  return { ...state, types: [], categories: [], tags: [] };
}
