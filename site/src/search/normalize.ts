/** Apostrophes are dropped, so "рев'ю", "рев’ю" and "ревю" are the same word. */
const APOSTROPHES = /['’ʼ]/g;
const SEPARATORS = /[^\p{L}\p{M}\p{N}]+/u;

/** Splits a text into normalized words. Used for queries, dictionaries and the index alike. */
export function tokenize(text: string): string[] {
  return text.normalize("NFKC").toLowerCase().replace(APOSTROPHES, "").split(SEPARATORS).filter(Boolean);
}
