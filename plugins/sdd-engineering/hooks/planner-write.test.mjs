import { symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { PLANNER, expectAllow, expectBlock, project, runGuard, tempFolder, write } from './test-support.mjs';

const OUTSIDE = 'may write only a plan';

function fixture(context) {
  const root = project(context, { 'docs/plans/existing.md': 'Status: draft\n', 'src/app.ts': '' });
  symlinkSync(join(root, 'src/app.ts'), join(root, 'docs/plans/linked.md'));
  symlinkSync(join(root, 'src/missing.ts'), join(root, 'docs/plans/dangling.md'));
  return root;
}

describe('implementation-planner may write', () => {
  for (const [tool, path] of [
    ['Write', 'docs/plans/coupon-at-checkout.md'],
    ['Write', 'docs/plans/existing.md'],
    ['Edit', 'docs/plans/existing.md'],
    ['Write', 'docs/plans/ABC-12-v2.1_fix.md'],
  ]) {
    test(`${tool} ${path}`, (context) => {
      const root = fixture(context);
      expectAllow(runGuard(write(PLANNER, join(root, path), root, tool)));
    });
  }

  test('a plan in a project that has no docs folder yet', (context) => {
    const root = project(context);
    expectAllow(runGuard(write(PLANNER, join(root, 'docs/plans/x.md'), root)));
  });
});

describe('implementation-planner may not write', () => {
  for (const path of [
    'src/app.ts', 'plan.md', 'AGENTS.md', 'docs/specs/x/spec.md', 'docs/specs/plan.md', 'docs/plans', 'docs/plans/x/plan.md',
    'docs/plans/x.txt', 'docs/plans/x.md.bak', 'docs/plans/x', 'docs/plans/.hidden.md', 'docs/plans/_template.md',
    'docs/plans/README.md', 'docs/plans/CLAUDE.md', 'docs/plans/claude.local.md', 'docs/plans/AGENTS.md',
    'docs/plans-evil/x.md', 'packages/api/docs/plans/x.md', 'docs/plans/linked.md',
  ]) {
    test(path, (context) => {
      const root = fixture(context);
      expectBlock(runGuard(write(PLANNER, join(root, path), root)), OUTSIDE);
    });
  }

  test('a dangling symlink', (context) => {
    const root = fixture(context);
    expectBlock(runGuard(write(PLANNER, join(root, 'docs/plans/dangling.md'), root)), 'the guard could not check this call');
  });

  test('docs/plans that is a symlink', (context) => {
    const [root, outside] = [project(context, { 'docs/x.md': '' }), tempFolder(context)];
    symlinkSync(outside, join(root, 'docs/plans'), 'dir');
    expectBlock(runGuard(write(PLANNER, join(root, 'docs/plans/x.md'), root)), OUTSIDE);
  });

  test('a notebook', (context) => {
    const root = fixture(context);
    expectBlock(runGuard(write(PLANNER, join(root, 'docs/plans/n.ipynb'), root, 'NotebookEdit')), OUTSIDE);
  });

  test('".." segments, relative paths and "~"', (context) => {
    const root = fixture(context);
    expectBlock(runGuard(write(PLANNER, `${root}/docs/plans/../../src/x.md`, root)), '".." segments');
    expectBlock(runGuard(write(PLANNER, `${root}/docs/plans/../plans/x.md`, root)), '".." segments');
    expectBlock(runGuard(write(PLANNER, 'docs/plans/x.md', root)), 'an absolute file path is required');
    expectBlock(runGuard(write(PLANNER, '~/docs/plans/x.md', root)), 'an absolute file path is required');
  });
});
