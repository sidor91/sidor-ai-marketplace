import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { PLANNER, expectAllow, expectBlock, project, runGuard } from './test-support.mjs';

// Stable fragments of the stderr reasons.
const NOT_ALLOWED = 'is not on the read-only allowlist';
const CONTROL = 'control or non-ASCII character';
const COMMENT = 'comment';
const GLOB = 'unquoted glob or brace';
const REDIRECT = 'redirection';
const SEPARATOR = 'command separator or background';
const EXPANSION = 'substitution or expansion';
const GROUP = 'subshell';
const ENV = 'environment assignment';
const NAME = 'command name must be a plain word';
const OPTION = 'option or argument is not allowed';
const VALUE = 'value of';
const QUOTE = 'unbalanced quote';
const EMPTY = 'empty command';
const GIT = 'git subcommand';
const BAD_INPUT = 'the guard could not check this call';
const BACKGROUND = 'run_in_background';
const FILE = 'must be an existing regular file';
const STDIN = 'would read stdin';
const RECURSIVE = 'ls -R needs';
const SIGNATURE = 'signature placeholder';
const REVISION = 'needs a revision';

function fixture(context) {
  const files = ['AGENTS.md', 'README.md', 'TESTING.md', 'package.json', 'server/src/app.ts', 'docs/a b'];
  const root = project(context, Object.fromEntries(files.map((file) => [file, 'x\n'])));
  symlinkSync('/dev/zero', join(root, 'zero-link'));
  assert.equal(spawnSync('mkfifo', [join(root, 'pipe')]).status, 0, 'mkfifo failed');
  return root;
}

const bash = (command, cwd, extra = {}) => ({
  agent_type: PLANNER,
  tool_name: 'Bash',
  tool_input: { command, ...extra },
  cwd,
});

describe('planner Bash guard: allowed read-only commands', () => {
  const commands = [
    'git log --oneline -5',
    'git diff HEAD -- server/src',
    'git show --stat HEAD',
    'git status --short',
    'ls -la docs',
    'cat package.json | head -20',
    'wc -l server/src/app.ts',
    'git --no-pager log -n 3 --format=%H',
    "git log --format='%h %s' --since=2026-01-01 --author=dev -- server",
    'git log --oneline -- "server/src/*.ts"',
    'git log -p -U3 --follow -- README.md',
    'git log --graph --all --oneline --no-color',
    'git diff --cached --name-only',
    'git diff --staged --name-status --no-ext-diff --no-textconv',
    'git diff -U0 main..HEAD',
    'git show HEAD:README.md',
    'git show --name-only HEAD~1',
    'git ls-files server | wc -l',
    'git rev-parse --show-toplevel',
    'git rev-parse --abbrev-ref HEAD',
    'git blame -L 10,20 server/src/app.ts',
    'git blame -w -- README.md',
    'git branch --show-current',
    'git branch -a',
    'git branch -vv',
    'git merge-base main HEAD',
    'git shortlog -sn HEAD',
    'git status --porcelain -b',
    'git status -uno',
    'tail -n 5 TESTING.md',
    'tail -n +5 TESTING.md',
    'head -c 100 README.md',
    'pwd',
    'cat -n AGENTS.md',
    "ls -l 'docs/a b'",
    'ls -1 -A -R -h -d -t -r -F docs',
    'wc -lwcm README.md',
    'git show -s HEAD',
    'git show --no-patch --format=%H HEAD',
    'git status --porcelain=v2',
    'git ls-files -z',
    'cat README.md AGENTS.md',
    'cat ./README.md',
    'git log --oneline | head -5',
    'cat README.md | cat',
    'git ls-files | wc -l',
    'ls -R docs',
    'ls -laR server docs',
    'ls /tmp',
    "git log --format='%h %an %s'",
    'git grep foo',
    "git grep -n 'reviewsForPull' -- server/src",
    "git grep -nI -e '-x' -- 'server/src/*.ts'",
    "git grep -lE 'a|b' HEAD -- client",
    'git grep --count --untracked -C 2 foo',
    'git grep -A3 --max-depth 2 --no-color foo | head -20',
  ];
  for (const command of commands) {
    test(command, (context) => {
      const root = fixture(context);
      expectAllow(runGuard(bash(command, root)));
    });
  }
});

describe('planner Bash guard: regressions for confirmed bypasses', () => {
  const cases = [
    ["ls #'\ntouch /tmp/pwned\n#'", CONTROL],
    ["sort -S 1 --co='touch pwned; cat' pnpm-lock.yaml", NOT_ALLOWED],
    ['rg --hostname-bin=./scripts/dev.sh --hyperlink-format=default --color=always -H x .', NOT_ALLOWED],
    ['uniq README.md -out', NOT_ALLOWED],
    ['uniq -- README.md -out', NOT_ALLOWED],
    ["find . -maxdepth 0 [-]exec sh -c 'id' sh {} +", GLOB],
    ['git grep --[o]pen-files-in-pager=* hello', GLOB],
    ['rg [-]-pre=sh x .', GLOB],
    ['git log -[-]output=x', GLOB],
    ["ls #'", COMMENT],
    ['ls [-]R', GLOB],
  ];
  for (const [command, fragment] of cases) {
    test(JSON.stringify(command), (context) => {
      const root = fixture(context);
      expectBlock(runGuard(bash(command, root)), fragment);
    });
  }
});

describe('planner Bash guard: blocked commands', () => {
  const cases = [
    // Not on the allowlist, including commands removed from it.
    ...['rg foo', 'find . -name x', 'sort README.md', "jq '.' package.json", 'grep -n x README.md', 'uniq README.md',
      'cut -d: -f1 x', 'tr a b', 'sed -n 1p x', "awk '{print}' x", 'tee out.txt', 'xargs rm', 'node -e 1', 'sudo ls',
      'rm -rf server', '/bin/ls', 'cat README.md | sh'].map((command) => [command, NOT_ALLOWED]),
    ["'rm' x", NAME],
    ['"git" log', NAME],
    // Control and non-ASCII characters anywhere.
    ['ls\nrm x', CONTROL],
    ['ls\rrm x', CONTROL],
    ['ls\tdocs', CONTROL],
    ["ls 'a\nb'", CONTROL],
    ['ls  x', CONTROL],
    ['cat é.md', CONTROL],
    ['ls \u007f', CONTROL],
    // Comments.
    ['ls # x', COMMENT],
    ['ls x#y', COMMENT],
    // Unquoted globs and braces, in every word.
    ['cat *.md', GLOB],
    ['ls ?', GLOB],
    ['ls [ab]', GLOB],
    ['ls x]', GLOB],
    ['ls {a,b}', GLOB],
    ['{ ls; }', GLOB],
    ['git log -- server/*.ts', GLOB],
    // Redirections.
    ['ls > out.txt', REDIRECT],
    ['ls >> out.txt', REDIRECT],
    ['cat < README.md', REDIRECT],
    ['cat << EOF', REDIRECT],
    ['ls &> out.txt', REDIRECT],
    ['ls >| out.txt', REDIRECT],
    ['ls 2>/dev/null', REDIRECT],
    ['cat <(ls)', REDIRECT],
    // Separators and background.
    ['ls; rm -rf x', SEPARATOR],
    ['ls && rm x', SEPARATOR],
    ['ls || rm x', SEPARATOR],
    ['ls & rm x', SEPARATOR],
    ['ls |& head', SEPARATOR],
    // Substitution and expansion.
    ['cat $(echo x)', EXPANSION],
    ['cat `echo x`', EXPANSION],
    ['cat "$HOME/x"', EXPANSION],
    ['cat $HOME', EXPANSION],
    ['cat \\$x', EXPANSION],
    ['cat "a\\"b"', EXPANSION],
    // Subshells.
    ['(ls)', GROUP],
    ['ls )', GROUP],
    // Environment assignment prefix.
    ['GIT_PAGER=sh git log', ENV],
    // Quotes and empty segments.
    ["ls 'unbalanced", QUOTE],
    ['ls "unbalanced', QUOTE],
    ['ls |', EMPTY],
    ['| ls', EMPTY],
    ['ls | | head', EMPTY],
    ['', EMPTY],
    ['   ', EMPTY],
    // git subcommands and global options.
    ['git push', GIT],
    ['git commit -m x', GIT],
    ['git checkout main', GIT],
    ['git cat-file -p HEAD', GIT],
    ['git -c core.pager=sh log', GIT],
    ['git --config-env=core.pager=X log', GIT],
    ['git --exec-path=/tmp log', GIT],
    ['git -C /tmp log', GIT],
    ['git', GIT],
    // git options outside the allowlist.
    ['git diff --output=/tmp/x', OPTION],
    ['git log --output /tmp/x', OPTION],
    ['git log --outp=x', OPTION],
    ['git show -o x HEAD', OPTION],
    ['git diff --ext-diff', OPTION],
    ['git diff --textconv', OPTION],
    ['git status -uall', OPTION],
    ['git status --short=x', OPTION],
    ['git diff -- -x', OPTION],
    ['git log --cached', OPTION],
    ['git branch new-branch', OPTION],
    ['git branch -D main', OPTION],
    ['git branch -m a b', OPTION],
    ['git branch --set-upstream-to=origin/main', OPTION],
    ['git blame -L x README.md', VALUE],
    ['git log -n x', VALUE],
    ['git log -n', VALUE],
    // git grep: no pager, pattern files, searches outside the repository, or textconv.
    ['git grep -O foo', OPTION],
    ['git grep -Ovim foo', OPTION],
    ['git grep --open-files-in-pager=vim foo', OPTION],
    ['git grep -f patterns.txt', OPTION],
    ['git grep --no-index foo', OPTION],
    ['git grep --textconv foo', OPTION],
    ['git grep -e', VALUE],
    ['git grep -C x foo', VALUE],
    // Other commands' options outside the allowlist.
    ['ls --color=always', OPTION],
    ['ls -Z', OPTION],
    ['ls -lZ', OPTION],
    ['cat -v x', OPTION],
    ['tail -f x', OPTION],
    ['tail -F x', OPTION],
    ['tail --follow x', OPTION],
    ['head --lines=5 x', OPTION],
    ['head -n x README.md', VALUE],
    ['wc --files0-from=x', OPTION],
    ['pwd -P', OPTION],
    ['pwd x', OPTION],
    ['cat -- -out', OPTION],
    // Read commands need existing regular files, or the pipe on the right of "|".
    ['cat missing.md', FILE],
    ['cat docs', FILE],
    ['cat /dev/zero', FILE],
    ['head -c 5 /dev/urandom', FILE],
    ['cat zero-link', FILE],
    ['cat pipe', FILE],
    ['wc -l README.md missing.md', FILE],
    ['cat', STDIN],
    ['head -5', STDIN],
    ['tail -n 1', STDIN],
    ['wc -l', STDIN],
    ['cat -n', STDIN],
    // ls -R only on relative paths inside the working directory.
    ['ls -R', RECURSIVE],
    ['ls -R /', RECURSIVE],
    ['ls -R ~', RECURSIVE],
    ['ls -R ~/x', RECURSIVE],
    ['ls -lR /tmp', RECURSIVE],
    ['ls -R .', RECURSIVE],
    ['ls -R ..', RECURSIVE],
    ['ls -R docs/../..', RECURSIVE],
    ['ls -R docs /', RECURSIVE],
    // Signature placeholders run gpg or ssh-keygen.
    ["git log --format='%G?'", SIGNATURE],
    ["git log --pretty='%h %GS'", SIGNATURE],
    ['git show --format=%GK HEAD', SIGNATURE],
    // shortlog reads stdin without a revision.
    ['git shortlog -sn', REVISION],
    ['git shortlog', REVISION],
  ];
  for (const [command, fragment] of cases) {
    test(JSON.stringify(command), (context) => {
      const root = fixture(context);
      expectBlock(runGuard(bash(command, root)), fragment);
    });
  }
});

describe('planner Bash guard: background runs', () => {
  test('blocks run_in_background: true', (context) => {
    const root = fixture(context);
    expectBlock(runGuard(bash('git status --short', root, { run_in_background: true })), BACKGROUND);
  });

  test('allows run_in_background: false', (context) => {
    const root = fixture(context);
    expectAllow(runGuard(bash('git status --short', root, { run_in_background: false })));
  });
});

describe('planner Bash guard: bad input', () => {
  const cases = [
    ['no tool_input', undefined],
    ['no command', {}],
    ['a command that is not a string', { command: 42 }],
    ['a NUL byte', { command: 'ls\0rm' }],
  ];
  for (const [name, tool_input] of cases) {
    test(name, (context) => {
      const root = fixture(context);
      expectBlock(runGuard({ agent_type: PLANNER, tool_name: 'Bash', tool_input, cwd: root }), BAD_INPUT);
    });
  }
});
