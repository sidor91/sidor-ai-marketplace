import type { Artifact } from "../../src/indexer/types.ts";
import { tokenize } from "../../src/search/normalize.ts";

/** Average length of a skill body, in words. */
const BODY_WORDS = 700;
const RARE_WORDS = 6000;

/**
 * Copies real artifacts until there are `count` of them and gives each a long body.
 * The words follow Zipf's law, as in natural texts. The output is always the same.
 */
export function generateLarge(seeds: Artifact[], count: number): Artifact[] {
  const random = mulberry32(1);
  const common = [...new Set(seeds.flatMap((seed) => tokenize(`${seed.description.en} ${seed.body}`)))];
  const vocabulary = [...common, ...Array.from({ length: RARE_WORDS }, () => randomWord(random))];
  const word = (): string => vocabulary[Math.floor(vocabulary.length ** random()) - 1] as string;
  const text = (length: number): string => Array.from({ length }, word).join(" ");

  return Array.from({ length: count }, (_, i) => {
    const seed = seeds[i % seeds.length] as Artifact;
    if (i < seeds.length) return { ...seed, body: `${seed.body} ${text(BODY_WORDS)}` };
    return {
      ...seed,
      id: `${seed.id}-${i}`,
      name: `${word()}-${word()}`,
      description: { en: text(14), uk: seed.description.uk },
      keywords: [word(), word(), word()],
      body: text(Math.floor(BODY_WORDS * 2 * random())),
    };
  });
}

function randomWord(random: () => number): string {
  const letters = "etaoinshrdlucmfwypvbgkjqxz";
  const length = 4 + Math.floor(random() * 7);
  return Array.from({ length }, () => letters[Math.floor(26 ** random()) - 1]).join("");
}

/** A small seeded generator: the test catalog must not change between runs. */
function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
