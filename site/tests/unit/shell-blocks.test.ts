import { describe, expect, it } from "vitest";
import { shellCommands } from "../../src/indexer/shell-blocks.ts";

/** Every row was compared with `runs.inlineShell` of `claude plugin validate --json` 2.1.333. */
describe("shellCommands", () => {
  it.each<[string, string[]]>([
    ["!`a`", ["a"]],
    ["text !`a` and !`b` end", ["a", "b"]],
    ["- !`a`", ["a"]],
    ["> !`a`", ["a"]],
    ["| !`a` |", ["a"]],
    ["    !`a`", ["a"]],
    ["x\t!`a`", ["a"]],
    ["!`  a  `", ["a"]],
    ["!`a` !`a`", ["a"]],
    ["!`a``", ["a"]],
    ["!`a\nb`", ["a\nb"]],
    ["!`x $ARGUMENTS ${CLAUDE_SKILL_DIR}`", ["x $ARGUMENTS ${CLAUDE_SKILL_DIR}"]],
    // Neither comments nor ordinary code protect a command.
    ["<!-- !`a` -->", ["a"]],
    ["`` !`a` ``", ["a"]],
    ["```bash\n!`a`\necho !`b`\n```", ["a", "b"]],
    // Something other than a space before "!".
    ["KEY=!`a`", []],
    ["(!`a`)", []],
    ["**!`a`**", []],
    ["the ``!`a` `` form", []],
    ["Use `!` to run", []],
    ["! `a`", []],
    ["KEY=!``", []],
    // Blocks.
    ["```!\none\ntwo\n```", ["one\ntwo"]],
    ["```!   \none  \n\n```", ["one"]],
    ["  ```!\n  one\n  ```", ["one"]],
    ["```! bash\none\n```", ["bash\none"]],
    ["```! one two ```", ["one two"]],
    ["text ```!\none\n```", ["one"]],
    ["````!\none\n````", ["one"]],
    ["````markdown\n```!\none\n```\n````", ["one"]],
    ["```!\none\n```bash\n", ["one"]],
    ["> ```!\n> one\n> ```", ["> one\n>"]],
    ["~~~!\none\n~~~", []],
    ["```!\necho `date`\n```", ["echo `date`"]],
    ["```!\necho !`date`\n```", ["echo !`date`", "date"]],
    ["x !`a`\r\n```!\r\none\r\ntwo\r\n```\r\n", ["a", "one\ntwo"]],
    ["", []],
  ])("%j", (content, commands) => {
    expect(shellCommands(content, "a.md")).toEqual(commands);
  });

  it.each(["!``", "!` `", "!``a``", "x !`abc", "<!-- !`` -->", "```!\n\n```", "```!```", "```!\none", "!`a`\n```!\none"])(
    "stops at %j, as Claude Code does not list it either",
    (content) => {
      expect(() => shellCommands(content, "a.md")).toThrow(/^a\.md: a shell command/);
    },
  );
});
