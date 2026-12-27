import { IndexError } from "./types.ts";

const BLOCK = /```!([\s\S]*?)```/g;
const INLINE = /(?<=^|\s)!`([^`]*)`/gm;

/**
 * The commands that Claude Code runs when it loads a skill or a command: `` !`…` `` after a space or
 * at the start of a line, and blocks that start with ```` ```! ````. As in Claude Code, ordinary code
 * blocks and comments do not protect them. Checked against `claude plugin validate --json` 2.1.333.
 */
export function shellCommands(content: string, path: string): string[] {
  const text = content.replace(/\r\n/g, "\n");
  const commands = [...text.matchAll(BLOCK), ...text.matchAll(INLINE)]
    .sort((a, b) => a.index - b.index)
    .map(([, command = ""]) => command.trim());

  // An empty or unfinished command: Claude Code does not say what it does with it.
  const rest = text.replace(BLOCK, "").replace(INLINE, "");
  if (commands.includes("") || rest.includes("```!") || /(?<=^|\s)!`/m.test(rest)) {
    throw new IndexError(path, "a shell command (!`…` or ```! … ```) is empty or not closed");
  }
  return [...new Set(commands)];
}
