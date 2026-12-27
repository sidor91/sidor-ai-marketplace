import { tokenize } from "./normalize.ts";
import dictionary from "./synonyms.json" with { type: "json" };

/** Shorter keys, such as "код", match only the whole word. */
const MIN_STEM_LENGTH = 4;

const SYNONYMS = new Map(
  Object.entries(dictionary).map(([key, words]) => [tokenize(key).join(""), words.map((word) => tokenize(word).join(" "))]),
);

/**
 * Other ways to say a normalized word. The longest matching key wins; a stem is
 * returned too, so that "мержу" finds "мержем".
 */
export function synonymsOf(word: string): string[] {
  for (let length = word.length; length > 0; length--) {
    const key = word.slice(0, length);
    const words = SYNONYMS.get(key);
    if (words && (length === word.length || length >= MIN_STEM_LENGTH)) {
      return length === word.length ? words : [key, ...words];
    }
  }
  return [];
}
