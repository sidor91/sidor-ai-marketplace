import MiniSearch, { type SearchOptions, type SearchResult as Match } from "minisearch";
import type { Artifact, ArtifactType } from "../indexer/types.ts";
import { tokenize } from "./normalize.ts";
import { parseQuery, type ParseOptions } from "./query.ts";
import { synonymsOf } from "./synonyms.ts";

export interface Filters {
  types?: ArtifactType[];
  categories?: string[];
  tags?: string[];
}

export interface Hit {
  artifact: Artifact;
  score: number;
  /** Words of the index that matched, normalized; for highlighting. */
  terms: string[];
}

export interface SearchResult {
  /** Artifacts that match every word of the query. */
  hits: Hit[];
  /** Artifacts that match only some of the words; filled when there are few hits. */
  partial: Hit[];
  /** Types named in the query. */
  types: ArtifactType[];
  /** True when nothing of these types was found, and the results are of other types. */
  typesDropped: boolean;
}

export type Search = (text: string, filters?: Filters, options?: ParseOptions) => SearchResult;

const WEIGHTS = { name: 10, keywords: 5, descriptionEn: 4, descriptionUk: 4, body: 1 };
const FIELDS = Object.keys(WEIGHTS);
const FIELDS_WITH_TYPOS = FIELDS.filter((field) => field !== "body");

/**
 * `b` is how much a long field lowers the score, 0.7 by default. Most components
 * have no keywords, so next to the average every list of keywords looks long and
 * would score below a description. `k` and `d` are the defaults.
 */
const BM25 = { k: 1.2, b: 0.1, d: 0.5 };

const SYNONYM_WEIGHT = 0.7;
const ENOUGH_HITS = 3;
/** A lower share answers more long queries, but also those that have nothing to do with the catalog. */
const MIN_PARTIAL_SHARE = 1 / 3;
/** Shorter words match only as a whole: "go" must not find "goal". */
const MIN_PREFIX_LENGTH = 3;

/** Artifacts added to the index at once: a few milliseconds of work, also on a phone. */
const STEP = 5;

type WordMatches = Map<string, { score: number; terms: string[] }>;

export function createSearch(artifacts: Artifact[]): Search {
  const index = emptyIndex();
  index.addAll(artifacts);
  return searchIn(index, artifacts);
}

/** The same, but in steps: a large catalog must not stop the page while the user is typing. */
export async function createSearchInSteps(artifacts: Artifact[]): Promise<Search> {
  const index = emptyIndex();
  await index.addAllAsync(artifacts, { chunkSize: STEP });
  return searchIn(index, artifacts);
}

function emptyIndex(): MiniSearch<Artifact> {
  return new MiniSearch<Artifact>({
    fields: FIELDS,
    extractField: (artifact, field) => fieldText(artifact, field),
    tokenize,
    processTerm: (term) => term,
    searchOptions: { boost: WEIGHTS, combineWith: "AND", bm25: BM25 },
  });
}

function searchIn(index: MiniSearch<Artifact>, artifacts: Artifact[]): Search {
  const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));

  return (text, filters = {}, options = {}) => {
    const chosen = filters.types?.length ? filters.types : undefined;
    const query = parseQuery(text, options);
    const types = chosen ? [] : query.types;
    if (query.words.length === 0) {
      return { hits: browse(artifacts, filters), partial: [], types, typesDropped: false };
    }

    const words = query.words.map((word) => matchWord(index, word));
    const found = rank(words, byId, { ...filters, types: chosen ?? types });
    if (types.length === 0 || !isEmpty(found)) return { ...found, types, typesDropped: false };
    const others = rank(words, byId, filters);
    return { ...others, types, typesDropped: !isEmpty(others) };
  };
}

function fieldText(artifact: Artifact, field: string): string {
  switch (field) {
    case "keywords":
      // Components inherit tags only for the filter, see `Artifact.tags`.
      return [...new Set([...artifact.keywords, ...(artifact.type === "plugin" ? artifact.tags : [])])].join(" ");
    case "descriptionEn":
      return artifact.description.en;
    case "descriptionUk":
      return artifact.description.uk ?? "";
    default:
      return artifact[field as "id" | "name" | "body"];
  }
}

/** Artifacts that match one word of the query, with the best score of all its readings. */
function matchWord(index: MiniSearch<Artifact>, word: string): WordMatches {
  const matches: WordMatches = new Map();
  const add = (results: Match[], weight: number): void => {
    for (const { id, score, terms } of results) {
      const known = matches.get(id as string);
      matches.set(id as string, {
        score: Math.max(known?.score ?? 0, score * weight),
        terms: [...(known?.terms ?? []), ...terms],
      });
    }
  };

  add(index.search(word, { prefix: isPrefix }), 1);
  for (const synonym of synonymsOf(word)) add(index.search(synonym, { prefix: isPrefix }), SYNONYM_WEIGHT);
  const typos: SearchOptions = { fuzzy: allowedTypos(word), fields: FIELDS_WITH_TYPOS };
  if (typos.fuzzy) add(index.search(word, typos), 1);
  return matches;
}

function isPrefix(term: string): boolean {
  return term.length >= MIN_PREFIX_LENGTH;
}

function allowedTypos(word: string): number | false {
  if (word.length < 5) return false;
  return word.length === 5 ? 1 : 2;
}

function rank(words: WordMatches[], byId: Map<string, Artifact>, filters: Filters): Pick<SearchResult, "hits" | "partial"> {
  const hits: Hit[] = [];
  const partial: Hit[] = [];
  for (const id of new Set(words.flatMap((matches) => [...matches.keys()]))) {
    const artifact = byId.get(id) as Artifact;
    if (!passes(artifact, filters)) continue;
    const found = words.flatMap((matches) => matches.get(id) ?? []);
    const hit = {
      artifact,
      score: found.reduce((sum, match) => sum + match.score, 0),
      terms: [...new Set(found.flatMap((match) => match.terms))],
    };
    if (found.length === words.length) hits.push(hit);
    else if (found.length / words.length >= MIN_PARTIAL_SHARE) partial.push(hit);
  }
  hits.sort(byScore);
  return { hits, partial: hits.length < ENOUGH_HITS ? partial.sort(byScore) : [] };
}

/** The list without a query: all plugins, or the artifacts of the chosen types. */
export function browse(artifacts: Artifact[], filters: Filters): Hit[] {
  const types: ArtifactType[] = filters.types?.length ? filters.types : ["plugin"];
  return artifacts
    .filter((artifact) => passes(artifact, { ...filters, types }))
    .map((artifact) => ({ artifact, score: 0, terms: [] }))
    .sort((a, b) => compare(a.artifact.name, b.artifact.name) || byScore(a, b));
}

function passes({ type, category, tags }: Artifact, filters: Filters): boolean {
  return (
    (!filters.types?.length || filters.types.includes(type)) &&
    (!filters.categories?.length || (category !== undefined && filters.categories.includes(category))) &&
    (!filters.tags?.length || filters.tags.some((tag) => tags.includes(tag)))
  );
}

function byScore(a: Hit, b: Hit): number {
  return b.score - a.score || compare(a.artifact.id, b.artifact.id);
}

function compare(a: string, b: string): number {
  return a < b ? -1 : Number(a > b);
}

function isEmpty({ hits, partial }: Pick<SearchResult, "hits" | "partial">): boolean {
  return hits.length === 0 && partial.length === 0;
}
