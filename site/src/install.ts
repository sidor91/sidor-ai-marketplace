/** Where the user runs the commands: in a terminal or inside a Claude Code session. */
export const PLACES = ["terminal", "session"] as const;
export type Place = (typeof PLACES)[number];

const PREFIX: Record<Place, string> = { terminal: "claude ", session: "/" };

/** Connects the marketplace; needed once. `repo` is `owner/name` on GitHub. */
export function addCommand(place: Place, repo: string): string {
  return `${PREFIX[place]}plugin marketplace add ${repo}`;
}

/** Installs a plugin. The indexer accepts only names that are safe to paste into a shell. */
export function installCommand(place: Place, plugin: string, marketplace: string): string {
  return `${PREFIX[place]}plugin install ${plugin}@${marketplace}`;
}
