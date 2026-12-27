import { type Selection, selectKnown } from "./names.ts";

/** All sites of the owner on GitHub Pages share one storage, so the key names the catalog. */
export const STORAGE_KEY = "sidor-ai-marketplace:bundle";

export type KeyValueStorage = Pick<Storage, "getItem" | "setItem">;

export interface BundleStore {
  read(): Selection;
  /** False if the browser did not save the bundle: it is then lost with the page. */
  write(plugins: readonly string[]): boolean;
  /** False after a bundle that the browser did not save. */
  isSaved(): boolean;
  /** Adds the plugin or, if the bundle has it, removes it. */
  toggle(plugin: string): boolean;
}

/**
 * The user's own bundle. `storage` is a function because in some browsers even a look at
 * `localStorage` throws. Every action reads the storage again: another tab may have changed it.
 */
export function createStore(known: readonly string[], storage: () => KeyValueStorage): BundleStore {
  let unsaved: string[] | undefined;

  function read(): Selection {
    if (unsaved) return selectKnown(unsaved, known);
    try {
      return selectKnown(parseStored(storage().getItem(STORAGE_KEY)), known);
    } catch {
      return selectKnown([], known);
    }
  }

  function write(plugins: readonly string[]): boolean {
    const next = selectKnown(plugins, known).plugins;
    try {
      storage().setItem(STORAGE_KEY, JSON.stringify(next));
      unsaved = undefined;
    } catch {
      unsaved = next;
    }
    return isSaved();
  }

  function isSaved(): boolean {
    return unsaved === undefined;
  }

  function toggle(plugin: string): boolean {
    const { plugins } = read();
    return write(plugins.includes(plugin) ? plugins.filter((name) => name !== plugin) : [...plugins, plugin]);
  }

  return { read, write, isSaved, toggle };
}

/** The stored list as it is; anything that is not a list counts as an empty bundle. */
function parseStored(text: string | null): unknown[] {
  if (text === null) return [];
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}
