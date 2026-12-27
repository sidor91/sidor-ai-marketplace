import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readHistory } from "../../src/indexer/revision.ts";
import { writeFiles } from "../helpers/market.ts";

function git(root: string, args: string[], date = "2026-01-01T00:00:00Z"): string {
  const config = ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false"];
  return execFileSync("git", ["-C", root, ...config, ...args], {
    encoding: "utf8",
    env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
  }).trim();
}

function commit(root: string, file: string, date: string): string {
  writeFiles(root, { [file]: date });
  git(root, ["add", "."]);
  git(root, ["commit", "-qm", file], date);
  return git(root, ["rev-parse", "HEAD"]);
}

function makeRepo(): { root: string; first: string; last: string } {
  const root = mkdtempSync(join(tmpdir(), "catalog-git-"));
  git(root, ["init", "-q"]);
  const first = commit(root, "plugins/a/x", "2026-01-02T00:00:00Z");
  const last = commit(root, "plugins/ab/x", "2026-01-03T00:00:00Z");
  return { root, first, last };
}

describe("readHistory", () => {
  it("returns the last commit that changed the plugin directory", () => {
    const { root, first, last } = makeRepo();
    const history = readHistory(root);
    expect(history.commit).toBe(last);
    expect(history.revisionOf("plugins/a")?.sha).toBe(first);
    expect(new Date(history.revisionOf("plugins/a")?.date ?? "").toISOString()).toBe("2026-01-02T00:00:00.000Z");
  });

  it("returns nothing for a plugin that is not committed yet", () => {
    const { root } = makeRepo();
    writeFiles(root, { "plugins/new/x": "" });
    expect(readHistory(root).revisionOf("plugins/new")).toBeUndefined();
  });

  it("stops on an incomplete history", () => {
    const { root } = makeRepo();
    const clone = mkdtempSync(join(tmpdir(), "catalog-shallow-"));
    git(clone, ["clone", "-q", "--depth", "1", `file://${root}`, "."]);
    expect(() => readHistory(clone)).toThrow(/history is incomplete.*fetch-depth: 0/s);
  });
});
