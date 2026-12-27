import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { describe, test } from 'node:test';
import {
  GUARD, PLANNER, SPEC_CREATOR, expectAllow, expectBlock, project, put, runGuard, tempFolder, write,
} from './test-support.mjs';

const COULD_NOT_CHECK = 'the guard could not check this call';
const OUTSIDE = 'may write only';

describe('everyone except the two agents is allowed', () => {
  const others = [
    ['the main session', undefined],
    ['an agent of the same plugin', 'sdd-engineering:implementer'],
    ['an agent of another plugin', 'architecture-review:architecture-reviewer'],
    ['a project agent with the same short name', 'spec-creator'],
    ['an agent with a longer name', 'sdd-engineering:spec-creator-2'],
    ['a name from the object prototype', '__proto__'],
    ['a name that is not a string', 42],
  ];
  for (const [name, agent] of others) {
    test(`${name} may write source files and run any command`, (context) => {
      const root = project(context);
      expectAllow(runGuard(write(agent, join(root, 'src/app.ts'), root)));
      expectAllow(runGuard({ agent_type: agent, tool_name: 'Bash', tool_input: { command: 'rm -rf dist && npm ci' }, cwd: root }));
    });
  }

  const broken = [
    ['empty stdin', ''],
    ['invalid JSON', '{not json'],
    ['truncated JSON', '{"tool_name":"Write","tool_input":{"file_path":"/x'],
    ['JSON that is not an object', '42'],
    ['null', 'null'],
    ['no tool_input', JSON.stringify({ tool_name: 'Write' })],
    ['truncated JSON whose content names a guarded agent',
      `{"tool_name":"Write","tool_input":{"content":${JSON.stringify(`"agent_type":"${SPEC_CREATOR}"`)},"file_path":"/x`],
  ];
  for (const [name, stdin] of broken) {
    test(`broken input: ${name}`, () => expectAllow(runGuard(stdin)));
  }

  test('a broken rule file does not affect them', (context) => {
    const script = brokenInstall(context);
    expectAllow(runGuard(write(undefined, '/x.ts', '/'), { script }));
    expectAllow(runGuard(write('sdd-engineering:implementer', '/x.ts', '/'), { script }));
  });
});

describe('for the two agents every problem blocks', () => {
  for (const agent of [SPEC_CREATOR, PLANNER]) {
    const cases = [
      ['no tool_input', { agent_type: agent, tool_name: 'Write' }],
      ['no file_path', { agent_type: agent, tool_name: 'Write', tool_input: {} }],
      ['file_path is not a string', { agent_type: agent, tool_name: 'Write', tool_input: { file_path: 42 } }],
      ['unknown tool', { agent_type: agent, tool_name: 'Teleport', tool_input: {} }],
      ['truncated JSON', `{"agent_type": "${agent}","tool_name":"Write","tool_input":{"file_path":"/x`],
    ];
    for (const [name, stdin] of cases) {
      test(`${agent}: ${name}`, (context) => {
        const root = project(context);
        expectBlock(runGuard(typeof stdin === 'string' ? stdin : { ...stdin, cwd: root }), COULD_NOT_CHECK);
      });
    }

    test(`${agent}: NUL byte in the path`, (context) => {
      const root = project(context);
      expectBlock(runGuard(write(agent, `${root}/docs/specs/a\0b.md`, root)), COULD_NOT_CHECK);
    });

    test(`${agent}: a broken rule file`, (context) => {
      const root = project(context);
      const script = brokenInstall(context);
      expectBlock(runGuard(write(agent, join(root, 'docs/specs/x.md'), root), { script }), COULD_NOT_CHECK);
    });
  }

  test('spec-creator has no Bash', (context) => {
    const root = project(context);
    const input = { agent_type: SPEC_CREATOR, tool_name: 'Bash', tool_input: { command: 'ls' }, cwd: root };
    expectBlock(runGuard(input), 'Bash is not available');
  });
});

describe('the project root', () => {
  // docs/plans/x.md is the shortest path that is allowed only relative to the root.
  const plan = (root) => join(root, 'docs/plans/x.md');

  test('is the Git root above cwd', (context) => {
    const root = project(context, { 'src/deep/a.ts': '' });
    expectAllow(runGuard(write(PLANNER, plan(root), join(root, 'src/deep'))));
    expectBlock(runGuard(write(PLANNER, plan(join(root, 'src/deep')), join(root, 'src/deep'))), OUTSIDE);
  });

  test('is the worktree of an isolated agent, not the main checkout', (context) => {
    const main = project(context);
    const worktree = join(main, '.claude/worktrees/agent-1');
    put(worktree, '.git', `gitdir: ${main}/.git/worktrees/agent-1\n`);
    const options = { projectDir: main };
    expectAllow(runGuard(write(PLANNER, plan(worktree), worktree), options));
    expectAllow(runGuard(write(SPEC_CREATOR, join(worktree, 'docs/specs/x/spec.md'), worktree), options));
    expectBlock(runGuard(write(PLANNER, plan(main), worktree), options), OUTSIDE);
    expectBlock(runGuard(write(SPEC_CREATOR, join(main, 'docs/specs/x/spec.md'), worktree), options), OUTSIDE);
  });

  test('wins over CLAUDE_PROJECT_DIR when both are Git repositories', (context) => {
    const [root, other] = [project(context), project(context)];
    expectAllow(runGuard(write(PLANNER, plan(root), root), { projectDir: other }));
    expectBlock(runGuard(write(PLANNER, plan(other), root), { projectDir: other }), OUTSIDE);
  });

  test('falls back to CLAUDE_PROJECT_DIR when cwd is missing or not in a repository', (context) => {
    const [root, elsewhere] = [project(context), tempFolder(context)];
    for (const cwd of [undefined, 'relative', elsewhere]) {
      expectAllow(runGuard(write(PLANNER, plan(root), cwd), { projectDir: root }));
    }
  });

  test('may be a project without Git', (context) => {
    const root = tempFolder(context);
    expectAllow(runGuard(write(PLANNER, plan(root), root), { projectDir: root }));
  });

  test('that is unknown blocks', (context) => {
    const root = tempFolder(context);
    expectBlock(runGuard(write(PLANNER, plan(root), root)), 'project root is unknown');
  });

  test('of a sibling folder with a longer name is a different project', (context) => {
    const root = project(context);
    const sibling = join(dirname(root), `${basename(root)}-other`);
    expectBlock(runGuard(write(PLANNER, plan(sibling), root)), OUTSIDE);
  });
});

describe('hooks.json', () => {
  const { hooks } = JSON.parse(readFileSync(new URL('hooks.json', import.meta.url), 'utf8'));
  const [entry] = hooks.PreToolUse;

  test('covers every tool that the rules know', () => {
    for (const tool of ['Write', 'Edit', 'NotebookEdit', 'Bash']) assert.match(tool, new RegExp(`^(${entry.matcher})$`));
  });

  // "|| exit 2" would block every write of the user when Node.js is missing.
  test('does not block when Node.js is missing', (context) => {
    const root = project(context);
    const { command } = entry.hooks[0];
    const result = spawnSync('/bin/sh', ['-c', command], {
      input: JSON.stringify(write(undefined, join(root, 'a.ts'), root)),
      env: { PATH: '/nonexistent', CLAUDE_PLUGIN_ROOT: dirname(dirname(GUARD)) },
      encoding: 'utf8',
    });
    assert.notEqual(result.status, 0);
    assert.notEqual(result.status, 2, 'exit code 2 is the only one that blocks');
  });

  test('works from a plugin folder with a space in its path', (context) => {
    const root = project(context);
    const plugin = join(tempFolder(context), 'my plugins');
    installGuard(plugin);
    const run = (path) =>
      spawnSync('/bin/sh', ['-c', entry.hooks[0].command], {
        input: JSON.stringify(write(PLANNER, join(root, path), root)),
        env: { ...process.env, CLAUDE_PLUGIN_ROOT: plugin },
        encoding: 'utf8',
      });
    expectAllow(run('docs/plans/x.md'));
    expectBlock(run('src/x.ts'), OUTSIDE);
  });
});

function installGuard(plugin) {
  mkdirSync(join(plugin, 'hooks'), { recursive: true });
  for (const file of ['guard.mjs', 'guard-common.mjs', 'spec-creator-write.mjs', 'planner-write.mjs', 'planner-bash.mjs']) {
    copyFileSync(join(dirname(GUARD), file), join(plugin, 'hooks', file));
  }
}

/** A copy of the plugin whose shared rule code does not even parse. */
function brokenInstall(context) {
  const plugin = tempFolder(context);
  installGuard(plugin);
  writeFileSync(join(plugin, 'hooks/guard-common.mjs'), 'this is not JavaScript');
  return join(plugin, 'hooks/guard.mjs');
}
