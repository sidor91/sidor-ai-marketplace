import type { CatalogIndex } from "../indexer/types.ts";
import { addCommand, installCommand } from "../install.ts";

type Marketplace = CatalogIndex["marketplace"];

/** The part of `.claude/settings.json` that turns the plugins on for everyone in a repository. */
export function settingsFragment(plugins: readonly string[], { name, repo }: Marketplace): string {
  const settings = {
    extraKnownMarketplaces: { [name]: { source: { source: "github", repo } } },
    enabledPlugins: Object.fromEntries(plugins.map((plugin) => [`${plugin}@${name}`, true])),
  };
  return JSON.stringify(settings, null, 2);
}

/**
 * What everyone runs in their own copy of the repository: a plugin that only the settings of the
 * project turn on is not loaded until it is installed. These commands are only for a terminal,
 * because `/plugin install` has no `--scope`.
 */
export function teamCommands(plugins: readonly string[], { name, repo }: Marketplace): string {
  const installs = plugins.map((plugin) => `${installCommand("terminal", plugin, name)} --scope project`);
  return [addCommand("terminal", repo), ...installs].join("\n");
}
