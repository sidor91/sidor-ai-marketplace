import type { ArtifactType } from "../indexer/types.ts";
import { tokenize } from "./normalize.ts";
import dictionary from "./words.json" with { type: "json" };

export interface ParsedQuery {
  /** Words to search for. */
  words: string[];
  /** Types named in the query; empty if there is no type filter. */
  types: ArtifactType[];
}

export interface ParseOptions {
  /** False when the user removed the type filter: its word is searched like any other. */
  typeFilter?: boolean;
}

const SERVICE = new Set([...dictionary.service.uk, ...dictionary.service.en].flatMap(tokenize));
const CONJUNCTIONS = new Set(dictionary.conjunctions);
const PURPOSE = new Set(dictionary.purpose);
const TYPES = new Map(
  Object.entries(dictionary.types).flatMap(([type, words]) => words.map((word) => [word, type as ArtifactType])),
);

export function parseQuery(text: string, { typeFilter = true }: ParseOptions = {}): ParsedQuery {
  const all = tokenize(text);
  const meaningful = all.filter((word) => !SERVICE.has(word));
  if (meaningful.length === 0) return { words: unique(all), types: [] };

  const typeWords = typeFilter ? findTypeWords(all) : [];
  const rest = meaningful.filter((word) => !typeWords.includes(word));
  if (rest.length === 0) return { words: unique(meaningful), types: [] };
  return { words: unique(rest), types: unique(typeWords.map((word) => TYPES.get(word) as ArtifactType)) };
}

/**
 * The first type word and those joined to it: "скіл або агент для тестів".
 * Later ones are what the user searches for: "skill for writing hooks".
 */
function findTypeWords(words: string[]): string[] {
  const start = words.findIndex((word, i) => TYPES.has(word) && !PURPOSE.has(words[i - 1] ?? ""));
  if (start === -1) return [];
  const end = words.findIndex((word, i) => i > start && !TYPES.has(word) && !CONJUNCTIONS.has(word));
  return words.slice(start, end === -1 ? undefined : end).filter((word) => TYPES.has(word));
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}
