import { tokenize } from "./normalize.ts";

export interface Fragment {
  text: string;
  match: boolean;
}

/** A word with the apostrophes inside it, as `tokenize` sees it. */
const WORD = /[\p{L}\p{M}\p{N}]+(?:['’ʼ]+[\p{L}\p{M}\p{N}]+)*/gu;
const MAX_LENGTH = 160;
const CONTEXT_BEFORE = 40;

interface Range {
  start: number;
  end: number;
  term: string;
}

/**
 * The part of a text around the words that matched, cut into plain and matched
 * fragments. `terms` are normalized words of the index, see `Hit.terms`.
 * Empty if none of them is in the text.
 */
export function findSnippet(text: string, terms: string[]): Fragment[] {
  const matches = findMatches(text, new Set(terms));
  const first = densest(matches);
  if (!first) return [];

  const start = first.start <= CONTEXT_BEFORE ? 0 : nextWord(text, first.start - CONTEXT_BEFORE, first.start);
  const end = text.length <= start + MAX_LENGTH ? text.length : previousWord(text, start + MAX_LENGTH, first.end);

  const fragments: Fragment[] = [];
  let position = start;
  if (start > 0) fragments.push({ text: "… ", match: false });
  for (const range of merge(text, matches.filter((match) => match.start >= start && match.end <= end))) {
    if (range.start > position) fragments.push({ text: text.slice(position, range.start), match: false });
    fragments.push({ text: text.slice(range.start, range.end), match: true });
    position = range.end;
  }
  const rest = `${text.slice(position, end)}${end < text.length ? " …" : ""}`;
  if (rest) fragments.push({ text: rest, match: false });
  return fragments;
}

function findMatches(text: string, terms: Set<string>): Range[] {
  // Words repeat a lot in a long text, and normalizing each of them again is slow.
  const known = new Map<string, string | undefined>();
  const matches: Range[] = [];
  for (const { 0: word, index: start } of text.matchAll(WORD)) {
    if (!known.has(word)) known.set(word, tokenize(word).find((token) => terms.has(token)));
    const term = known.get(word);
    if (term !== undefined) matches.push({ start, end: start + word.length, term });
  }
  return matches;
}

/** The match that starts the window with the most different words. */
function densest(matches: Range[]): Range | undefined {
  let best: Range | undefined;
  let most = 0;
  matches.forEach((match, i) => {
    const words = new Set<string>();
    for (let j = i; j < matches.length; j++) {
      const next = matches[j] as Range;
      if (next.end > match.start + MAX_LENGTH - CONTEXT_BEFORE) break;
      words.add(next.term);
    }
    if (words.size > most || !best) {
      best = match;
      most = words.size;
    }
  });
  return best;
}

/** Joins the matches that have only spaces between them. */
function merge(text: string, matches: Range[]): Range[] {
  const merged: Range[] = [];
  for (const match of matches) {
    const last = merged.at(-1);
    if (last && text.slice(last.end, match.start).trim() === "") last.end = match.end;
    else merged.push({ ...match });
  }
  return merged;
}

function nextWord(text: string, from: number, limit: number): number {
  const space = text.indexOf(" ", from);
  return space === -1 || space >= limit ? limit : space + 1;
}

function previousWord(text: string, from: number, limit: number): number {
  const space = text.lastIndexOf(" ", from);
  return space < limit ? Math.max(from, limit) : space;
}
