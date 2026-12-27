/** Names of the bundle that the catalog has, in the same order, and all others. */
export interface Selection {
  plugins: string[];
  /** Names that a plugin could have, for a message; there are at most `MAX_SHOWN` of them. */
  unknown: string[];
  /** How many more names were skipped. */
  others: number;
}

/** The same characters that the indexer allows. */
const NAME = /^[A-Za-z0-9][\w.-]{0,63}$/;
const MAX_SHOWN = 10;

/** Sorts out names that come from outside: from a link or from the storage of the browser. */
export function selectKnown(names: readonly unknown[], known: readonly string[]): Selection {
  const catalog = new Set<unknown>(known);
  const unique = [...new Set(names)];
  const skipped = unique.filter((name) => !catalog.has(name));
  const unknown = skipped.filter((name) => typeof name === "string" && NAME.test(name)).slice(0, MAX_SHOWN) as string[];
  return {
    plugins: unique.filter((name) => catalog.has(name)) as string[],
    unknown,
    others: skipped.length - unknown.length,
  };
}

/** True if both bundles have the same plugins, in any order. */
export function isSameBundle(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((plugin) => b.includes(plugin));
}
