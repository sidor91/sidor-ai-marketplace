// Shared by the hook tests. Every test runs the real dispatcher as Claude Code does:
// a separate process that gets the hook input on stdin.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const GUARD = fileURLToPath(new URL('guard.mjs', import.meta.url));
export const SPEC_CREATOR = 'sdd-engineering:spec-creator';
export const PLANNER = 'sdd-engineering:implementation-planner';

// A hook that hangs fails its own test instead of stalling the whole run.
const TIMEOUT_MS = 10_000;

/** A temporary folder. realpath, because macOS resolves /var to /private/var. */
export function tempFolder(context) {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), 'sdd-guard-')));
  context.after(() => rmSync(folder, { recursive: true, force: true }));
  return folder;
}

/** A temporary project. An empty .git folder is enough: the guard only looks for it. */
export function project(context, files = {}) {
  const root = tempFolder(context);
  mkdirSync(join(root, '.git'));
  for (const [path, content] of Object.entries(files)) put(root, path, content);
  return root;
}

export function put(root, path, content = '') {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

/** Runs the dispatcher. `stdin` is a hook input object or raw text. */
export function runGuard(stdin, { projectDir, script = GUARD } = {}) {
  const { CLAUDE_PROJECT_DIR: _, ...env } = process.env;
  if (projectDir) env.CLAUDE_PROJECT_DIR = projectDir;
  const result = spawnSync(process.execPath, [script], {
    input: typeof stdin === 'string' ? stdin : JSON.stringify(stdin),
    encoding: 'utf8',
    timeout: TIMEOUT_MS,
    env,
  });
  assert.ifError(result.error);
  return result;
}

export function write(agent, path, cwd, tool = 'Write') {
  const field = tool === 'NotebookEdit' ? 'notebook_path' : 'file_path';
  return { agent_type: agent, tool_name: tool, tool_input: { [field]: path }, cwd };
}

export function expectAllow(result) {
  assert.equal(result.status, 0, `expected allow, got ${result.status}: ${result.stderr}`);
  assert.equal(result.stderr, '', 'an allowed call prints nothing');
}

export function expectBlock(result, fragment) {
  assert.equal(result.status, 2, `expected block, got ${result.status}: ${result.stderr}`);
  assert.ok(result.stderr.includes(fragment), `stderr should contain ${JSON.stringify(fragment)}:\n${result.stderr}`);
  assert.equal(result.stderr.trim().split('\n').length, 1, `expected one line on stderr:\n${result.stderr}`);
}
