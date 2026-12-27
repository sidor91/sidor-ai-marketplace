/** A plugin that comes with the chosen ones. */
export interface Added {
  /** Its name, or `name@marketplace` if it is from another marketplace. */
  id: string;
  /** The chosen plugins that need it. */
  neededBy: string[];
}

/**
 * What is installed together with the chosen plugins and is not chosen itself. `dependencies` has
 * all dependencies of every plugin, also the indirect ones.
 */
export function addedPlugins(chosen: readonly string[], dependencies: ReadonlyMap<string, readonly string[]>): Added[] {
  const added = new Map<string, Added>();
  for (const plugin of chosen) {
    for (const id of dependencies.get(plugin) ?? []) {
      if (chosen.includes(id)) continue;
      const known = added.get(id) ?? { id, neededBy: [] };
      known.neededBy.push(plugin);
      added.set(id, known);
    }
  }
  return [...added.values()];
}

/** A plugin that the catalog does not have. */
export function isFromElsewhere({ id }: Added): boolean {
  return id.includes("@");
}
