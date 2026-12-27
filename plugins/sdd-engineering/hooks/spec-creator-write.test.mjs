import { symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { SPEC_CREATOR, expectAllow, expectBlock, project, runGuard, tempFolder, write } from './test-support.mjs';

const OUTSIDE = 'may write only inside';
const DOTDOT = '".." segments';
const ABSOLUTE = 'an absolute file path is required';
const HIDDEN_OR_INSTRUCTIONS = 'may not write hidden files or agent instructions';
const MARKDOWN = 'may write only Markdown';
const PROTECTED = 'may not change templates or the README';
const SETTLED_ADR = 'may change only proposed ADRs';
const COULD_NOT_CHECK = 'the guard could not check this call';

function fixture(context) {
  const root = project(context, {
    'src/app.ts': 'export {};\n',
    'docs/specs/README.md': '# Specs\n',
    'docs/prd/README.md': '# PRDs\n',
    'docs/adr/0001-a.md': '# ADR-0001: a\n\nStatus: accepted\n',
    'docs/adr/0002-b.md': '# ADR-0002: b\n\nStatus: proposed\n',
    'docs/adr/0003-c.md': '# ADR-0003: c\n\nStatus: deprecated\n',
    'docs/adr/0004-d.md': '# ADR-0004: d\n\nStatus: superseded by ADR-0005\n',
    'docs/adr/0005-e.md': '# ADR-0005: e\n\n## Status\n\nAccepted\n',
  });
  symlinkSync(join(root, 'src'), join(root, 'docs/specs/escape'), 'dir');
  symlinkSync(join(root, 'src/app.ts'), join(root, 'docs/specs/link.md'));
  symlinkSync(join(root, 'src/missing.ts'), join(root, 'docs/specs/dangling.md'));
  symlinkSync('0001-a.md', join(root, 'docs/adr/0006-link.md'));
  return root;
}

function expectAllBlocked(paths, reason) {
  for (const path of paths) {
    test(`blocks ${path}`, (context) => {
      const root = fixture(context);
      expectBlock(runGuard(write(SPEC_CREATOR, `${root}/${path}`, root)), reason);
    });
  }
}

describe('spec-creator may write', () => {
  const cases = [
    ['Write', 'docs/specs/2026-12-05-x/spec.md'],
    ['Edit', 'docs/specs/2026-12-05-x/spec.md'],
    ['Write', 'docs/specs/2026-12-05-x/README.md'],
    ['Write', 'docs/specs/2026-12-05-x/designs/notes.md'],
    ['Write', 'docs/specs/2026-12-05-x/NOTES.MD'],
    ['Write', 'docs/prd/checkout.md'],
    ['Write', 'docs/adr/0007-new.md'],
    ['Write', 'docs/adr/0002-b.md'],
    ['Edit', 'docs/adr/0002-b.md'],
  ];
  for (const [tool, path] of cases) {
    test(`${tool} ${path}`, (context) => {
      const root = fixture(context);
      expectAllow(runGuard(write(SPEC_CREATOR, join(root, path), root, tool)));
    });
  }

  test('a spec in a project that has no docs folder yet', (context) => {
    const root = project(context);
    expectAllow(runGuard(write(SPEC_CREATOR, join(root, 'docs/specs/x/spec.md'), root)));
  });
});

describe('spec-creator outside the document folders', () => {
  expectAllBlocked(
    ['src/app.ts', 'README.md', 'docs/x.md', 'docs/specs', 'docs/specs-evil/x.md', 'docs/plans/x.md',
      'packages/api/docs/specs/x.md', 'docs/specs/escape/x.md', 'docs/specs/link.md'],
    OUTSIDE,
  );
  expectAllBlocked(['docs/specs/dangling.md'], COULD_NOT_CHECK);
  expectAllBlocked(['docs/specs/../../src/app.ts', 'docs/specs/a/../b.md'], DOTDOT);

  test('blocks a path outside the project', (context) => {
    const root = fixture(context);
    expectBlock(runGuard(write(SPEC_CREATOR, '/tmp/docs/specs/x.md', root)), OUTSIDE);
  });

  test('blocks a relative path and "~"', (context) => {
    const root = fixture(context);
    for (const path of ['docs/specs/x/spec.md', '~/docs/specs/x.md']) {
      expectBlock(runGuard(write(SPEC_CREATOR, path, root)), ABSOLUTE);
    }
  });

  test('blocks docs/specs that is a symlink out of the project', (context) => {
    const [root, outside] = [project(context, { 'docs/x.md': '' }), tempFolder(context)];
    symlinkSync(outside, join(root, 'docs/specs'), 'dir');
    expectBlock(runGuard(write(SPEC_CREATOR, join(root, 'docs/specs/x.md'), root)), OUTSIDE);
  });
});

describe('spec-creator and hidden files or agent instructions', () => {
  expectAllBlocked(
    ['docs/specs/.hidden.md', 'docs/specs/x/.claude/agents/evil.md', 'docs/specs/x/CLAUDE.md', 'docs/specs/x/claude.md',
      'docs/specs/x/CLAUDE.local.md', 'docs/specs/x/AGENTS.md', 'docs/adr/CLAUDE.md'],
    HIDDEN_OR_INSTRUCTIONS,
  );
});

describe('spec-creator and other file types', () => {
  expectAllBlocked(['docs/prd/x.sh', 'docs/specs/x/notes.txt', 'docs/specs/x/spec', 'docs/specs/x/mock.html'], MARKDOWN);

  test('blocks NotebookEdit', (context) => {
    const root = fixture(context);
    expectBlock(runGuard(write(SPEC_CREATOR, join(root, 'docs/specs/x/n.ipynb'), root, 'NotebookEdit')), MARKDOWN);
  });
});

describe('spec-creator and protected documents', () => {
  expectAllBlocked(['docs/specs/_template.md', 'docs/adr/_template.md', 'docs/specs/README.md', 'docs/prd/readme.md'], PROTECTED);
  expectAllBlocked(
    ['docs/adr/0001-a.md', 'docs/adr/0003-c.md', 'docs/adr/0004-d.md', 'docs/adr/0005-e.md', 'docs/adr/0006-link.md'],
    SETTLED_ADR,
  );

  test('blocks Edit of an accepted ADR too', (context) => {
    const root = fixture(context);
    expectBlock(runGuard(write(SPEC_CREATOR, join(root, 'docs/adr/0001-a.md'), root, 'Edit')), SETTLED_ADR);
  });
});
