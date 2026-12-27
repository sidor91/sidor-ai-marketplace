import { execFileSync } from "node:child_process";
import type { Revision } from "./types.ts";

export interface History {
  /** Commit the index is built from. */
  commit: string;
  /** Last commit that changed the directory; undefined while it is not committed. */
  revisionOf(dir: string): Revision | undefined;
}

export function readHistory(root: string): History {
  const git = (...args: string[]): string =>
    execFileSync("git", ["-C", root, ...args], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();

  if (git("rev-parse", "--is-shallow-repository") === "true") {
    throw new Error(
      "The git history is incomplete, so plugin update dates would be wrong. " +
        'Run "git fetch --unshallow", or set "fetch-depth: 0" in the checkout step.',
    );
  }

  return {
    commit: git("rev-parse", "HEAD"),
    revisionOf(dir) {
      const line = git("--literal-pathspecs", "log", "-1", "--format=%H %cI", "--", dir);
      const [sha, date] = line.split(" ");
      return sha && date ? { sha, date } : undefined;
    },
  };
}
