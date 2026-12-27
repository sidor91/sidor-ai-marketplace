// Shared helpers of the guard rules. A rule blocks a call by throwing; the
// dispatcher (guard.mjs) turns every error into exit code 2.
import { existsSync, lstatSync, realpathSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

/** A rule refused the call. Any other error means that the rule could not check it. */
export class Blocked extends Error {
  name = 'Blocked';
}

export function block(reason) {
  throw new Blocked(reason);
}

const isAbsolutePath = (value) => typeof value === 'string' && isAbsolute(value);

function gitRoot(folder) {
  for (let current = resolve(folder); ; current = dirname(current)) {
    // `.git` is a folder in a normal checkout and a file in a worktree or submodule.
    if (existsSync(join(current, '.git'))) return current;
    if (dirname(current) === current) return null;
  }
}

/**
 * The project the agent works in: the Git root of the hook's `cwd`. An agent with
 * `isolation: worktree` has its own worktree there, while CLAUDE_PROJECT_DIR still
 * names the main checkout, so that variable is only the fallback.
 */
export function projectRoot(input) {
  const projectDir = process.env.CLAUDE_PROJECT_DIR;
  const root =
    (isAbsolutePath(input.cwd) && gitRoot(input.cwd)) ||
    (isAbsolutePath(projectDir) && (gitRoot(projectDir) ?? projectDir));
  if (!root) throw new Error('the project root is unknown: cwd is not in a Git repository and CLAUDE_PROJECT_DIR is not set');
  return realpathSync.native(root);
}

/** The absolute, symlink-free path that a write tool is about to change. */
export function writeTarget(input) {
  const path = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
  if (typeof path !== 'string' || path === '') throw new Error('file_path is missing or is not a string');
  if (path.includes('\0')) throw new Error('file_path contains a NUL byte');
  if (path.split(/[\\/]/).includes('..')) block(`paths with ".." segments are not allowed. Blocked: ${path}.`);
  // The write tools send absolute paths. Anything else, such as "~/x.md", is refused.
  if (!isAbsolute(path)) block(`an absolute file path is required. Blocked: ${path}.`);
  return canonicalPath(resolve(path));
}

// Resolves symlinks in the part of the path that exists and appends the rest as
// written. realpathSync.native also returns the letter case stored on disk.
function canonicalPath(path) {
  const missing = [];
  for (let current = path; ; current = dirname(current)) {
    if (pathExists(current)) return join(realpathSync.native(current), ...missing);
    missing.unshift(basename(current));
  }
}

/** True for a dangling symlink too: something is there, and following it must fail. */
export function pathExists(path) {
  try {
    lstatSync(path);
    return true;
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
}

export function isInside(folder, target) {
  const path = relative(folder, target);
  return path !== '' && path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path);
}

// Files that coding agents load as instructions. Compared in lower case, because
// README.md and readme.md are one file on macOS and Windows.
const AGENT_INSTRUCTIONS = new Set(['claude.md', 'claude.local.md', 'agents.md', 'agents.override.md', 'gemini.md']);

export function isAgentInstructions(target) {
  return AGENT_INSTRUCTIONS.has(basename(target).toLowerCase());
}
