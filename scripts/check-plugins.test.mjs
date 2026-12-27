import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { checkMarketplace } from './check-plugins.mjs';

const script = fileURLToPath(new URL('./check-plugins.mjs', import.meta.url));

const manifest = (fields = {}) => JSON.stringify({ name: 'demo', version: '1.0.0', description: 'Demo', ...fields });
const catalog = (...plugins) => JSON.stringify({ name: 'market', owner: { name: 'Someone' }, plugins });
const agent = (...lines) => ['---', 'name: helper', 'description: Helps', ...lines, '---', '', 'Body', ''].join('\n');

/** Write a marketplace with one valid plugin, then apply `files` on top; `null` leaves a file out. */
function marketplace(t, files = {}) {
  const root = mkdtempSync(join(tmpdir(), 'check-plugins-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const all = {
    '.claude-plugin/marketplace.json': catalog({ name: 'demo', source: './plugins/demo' }),
    'plugins/demo/.claude-plugin/plugin.json': manifest(),
    ...files,
  };
  for (const [path, content] of Object.entries(all)) {
    if (content === null) continue;
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}

/** Assert that there is exactly one problem and that it matches every pattern. */
function assertOneProblem(root, ...patterns) {
  const problems = checkMarketplace(root);
  assert.equal(problems.length, 1, `expected one problem, got:\n${problems.join('\n')}`);
  for (const pattern of patterns) assert.match(problems[0], pattern);
}

test('a valid plugin has no problems', (t) => {
  const root = marketplace(t, {
    'plugins/demo/agents/helper.md': agent('tools: Read'),
    'plugins/demo/skills/one/SKILL.md': '---\ndescription: One\n---\n\nSee [notes](notes.md).\n',
  });
  assert.deepEqual(checkMarketplace(root), []);
});

test('an empty catalog without a plugins folder passes', (t) => {
  const root = marketplace(t, {
    '.claude-plugin/marketplace.json': catalog(),
    'plugins/demo/.claude-plugin/plugin.json': null,
  });
  assert.deepEqual(checkMarketplace(root), []);
});

test('version is required in plugin.json and must be semver', async (t) => {
  for (const version of [undefined, '', 1, 'banana', '1.0', 'v1.0.0', '^1.0.0']) {
    await t.test(`rejects ${JSON.stringify(version)}`, (t) => {
      const root = marketplace(t, { 'plugins/demo/.claude-plugin/plugin.json': manifest({ version }) });
      assertOneProblem(root, /^plugins\/demo\/\.claude-plugin\/plugin\.json: /, /version/);
    });
  }
  await t.test('accepts a pre-release', (t) => {
    const root = marketplace(t, { 'plugins/demo/.claude-plugin/plugin.json': manifest({ version: '2.0.0-beta.1' }) });
    assert.deepEqual(checkMarketplace(root), []);
  });
});

test('a plugin that is not in the catalog is checked too', (t) => {
  const root = marketplace(t, {
    '.claude-plugin/marketplace.json': catalog(),
    'plugins/demo/.claude-plugin/plugin.json': manifest({ version: undefined }),
  });
  assertOneProblem(root, /version/);
});

test('a missing or broken manifest is a problem, not a crash', async (t) => {
  await t.test('missing', (t) => {
    const root = marketplace(t, {
      'plugins/demo/.claude-plugin/plugin.json': null,
      'plugins/demo/README.md': 'Demo\n',
    });
    assertOneProblem(root, /^plugins\/demo\/\.claude-plugin\/plugin\.json: /);
  });
  await t.test('broken', (t) => {
    const root = marketplace(t, { 'plugins/demo/.claude-plugin/plugin.json': '{' });
    assertOneProblem(root, /^plugins\/demo\/\.claude-plugin\/plugin\.json: /);
  });
  await t.test('missing catalog', (t) => {
    const root = marketplace(t, { '.claude-plugin/marketplace.json': null });
    assertOneProblem(root, /^\.claude-plugin\/marketplace\.json: /);
  });
});

test('version must not be repeated in the marketplace entry', (t) => {
  const root = marketplace(t, {
    '.claude-plugin/marketplace.json': catalog({ name: 'demo', source: './plugins/demo', version: '1.0.0' }),
  });
  assertOneProblem(root, /^\.claude-plugin\/marketplace\.json: /, /demo/, /version/);
});

test('an agent needs a name', async (t) => {
  const cases = {
    'no name': '---\ndescription: Helps\n---\nname: body\n',
    'empty name': '---\nname:\ndescription: Helps\n---\n',
    'empty quoted name': '---\nname: ""\n---\n',
    'nested name': '---\nmetadata:\n  name: helper\n---\n',
    'no frontmatter': 'name: helper\n',
  };
  for (const [title, content] of Object.entries(cases)) {
    await t.test(title, (t) => {
      assertOneProblem(marketplace(t, { 'plugins/demo/agents/helper.md': content }), /agents\/helper\.md: /, /name/);
    });
  }
  await t.test('in a subfolder', (t) => {
    assertOneProblem(marketplace(t, { 'plugins/demo/agents/team/helper.md': 'Body\n' }), /agents\/team\/helper\.md: /);
  });
  await t.test('accepts Windows line endings', (t) => {
    const root = marketplace(t, { 'plugins/demo/agents/helper.md': agent().replaceAll('\n', '\r\n') });
    assert.deepEqual(checkMarketplace(root), []);
  });
});

test('fields that plugin agents ignore are rejected', async (t) => {
  for (const field of ['hooks', 'mcpServers', 'permissionMode']) {
    await t.test(field, (t) => {
      const root = marketplace(t, { 'plugins/demo/agents/helper.md': agent(`${field}: value`) });
      assertOneProblem(root, /agents\/helper\.md: /, new RegExp(field));
    });
  }
  await t.test('but the agent body may mention them', (t) => {
    const root = marketplace(t, { 'plugins/demo/agents/helper.md': `${agent()}hooks: value\n` });
    assert.deepEqual(checkMarketplace(root), []);
  });
});

test('SKILL.md must stay under 500 lines', async (t) => {
  await t.test('499 lines pass', (t) => {
    const root = marketplace(t, { 'plugins/demo/skills/one/SKILL.md': 'x\n'.repeat(499) });
    assert.deepEqual(checkMarketplace(root), []);
  });
  await t.test('500 lines fail', (t) => {
    const root = marketplace(t, { 'plugins/demo/skills/one/SKILL.md': 'x\n'.repeat(500) });
    assertOneProblem(root, /skills\/one\/SKILL\.md: /, /500/);
  });
  await t.test('500 lines without a final newline fail', (t) => {
    const root = marketplace(t, { 'plugins/demo/skills/one/SKILL.md': `${'x\n'.repeat(499)}x` });
    assertOneProblem(root, /500/);
  });
  await t.test('other files may be longer', (t) => {
    const root = marketplace(t, { 'plugins/demo/skills/one/examples.md': 'x\n'.repeat(600) });
    assert.deepEqual(checkMarketplace(root), []);
  });
});

test('a ../ path must stay inside the plugin', async (t) => {
  const skill = 'plugins/demo/skills/one/SKILL.md';
  const outside = {
    'markdown link': [skill, '[x](../../../other/README.md)'],
    'import': ['plugins/demo/hooks/guard.mjs', "import x from '../../shared/x.mjs';"],
    'no trailing slash': ['plugins/demo/hooks/guard.mjs', "resolve(here, '../..')"],
    'detour through a folder': ['plugins/demo/README.md', 'See `docs/../../other/x.md`.'],
    'plugin root variable': [skill, 'node "${CLAUDE_PLUGIN_ROOT}/../other/x.mjs"'],
    'skill dir variable': [skill, 'node "${CLAUDE_SKILL_DIR}/../../../other/x.mjs"'],
    'shell script folder': ['plugins/demo/hooks/run.sh', 'cat "$(dirname "$0")/../../other/x"'],
    'hook command': ['plugins/demo/hooks/hooks.json', '{"command":"node ${CLAUDE_PLUGIN_ROOT}/../x.mjs"}'],
  };
  for (const [title, [path, line]] of Object.entries(outside)) {
    await t.test(`rejects: ${title}`, (t) => {
      const root = marketplace(t, { [path]: `first\n${line}\n` });
      assertOneProblem(root, new RegExp(`^${path.replaceAll('.', '\\.')}:2: `), /\.\.\//);
    });
  }
  const inside = {
    'sibling skill': [skill, '[x](../two/SKILL.md)'],
    'plugin root': [skill, '[x](../../README.md)'],
    'skill dir variable': [skill, 'node "${CLAUDE_SKILL_DIR}/../two/x.mjs"'],
    'plugin root variable': [skill, 'node "${CLAUDE_PLUGIN_ROOT}/hooks/../x.mjs"'],
    'ellipsis': ['plugins/demo/README.md', 'Use .../x and a..b/ and ...'],
    'url': ['plugins/demo/README.md', 'https://example.com/a/../../../../b'],
  };
  for (const [title, [path, line]] of Object.entries(inside)) {
    await t.test(`accepts: ${title}`, (t) => {
      assert.deepEqual(checkMarketplace(marketplace(t, { [path]: `${line}\n` })), []);
    });
  }
});

test('an eval case may load a sibling plugin through its plugins field', async (t) => {
  const field = 'plugins: ["../..", "../../../other"]';
  const prompt = 'plugins/demo/evals/one/prompt.md';
  const accepted = {
    'prompt.md': [prompt, `---\n${field}\n---\n\nDo it.\n`],
    'case.yaml': ['plugins/demo/evals/one/case.yaml', `name: one\n${field}\n`],
  };
  for (const [title, [path, content]] of Object.entries(accepted)) {
    await t.test(`accepts: ${title}`, (t) => {
      assert.deepEqual(checkMarketplace(marketplace(t, { [path]: content })), []);
    });
  }
  const rejected = {
    'the prompt body': [prompt, `---\nmax_turns: 5\n---\n\n${field}\n`],
    'another field': [prompt, '---\nadd_dirs: ["../../../other"]\n---\n'],
    'a folder that is not a sibling plugin': [prompt, '---\nplugins: ["../../../../other"]\n---\n'],
    'a folder inside a sibling plugin': [prompt, '---\nplugins: ["../../../other/skills"]\n---\n'],
    'a file outside evals': ['plugins/demo/skills/one/prompt.md', `---\n${field}\n---\n`],
  };
  for (const [title, [path, content]] of Object.entries(rejected)) {
    await t.test(`rejects: ${title}`, (t) => {
      assertOneProblem(marketplace(t, { [path]: content }), /\.\.\//);
    });
  }
});

test('DevDigest leftovers are rejected', async (t) => {
  for (const text of ['devdigest', '@devdigest/api', 'DevDigest', 'dev-digest', 'reviewer-core', 'repo-intel', '.claude/skills/zod']) {
    await t.test(text, (t) => {
      const root = marketplace(t, { 'plugins/demo/README.md': `first\nuses ${text} here\n` });
      assertOneProblem(root, /^plugins\/demo\/README\.md:2: /);
    });
  }
  await t.test('in a file name', (t) => {
    const root = marketplace(t, { 'plugins/demo/evals/reviewer-core-gate.diff': 'x\n' });
    assertOneProblem(root, /^plugins\/demo\/evals\/reviewer-core-gate\.diff: /);
  });
  await t.test('but the notices and the changelog may name the source', (t) => {
    const root = marketplace(t, {
      'plugins/demo/THIRD_PARTY_NOTICES.md': 'From sidor91/dev-digest\n',
      'plugins/demo/CHANGELOG.md': 'Ported from DevDigest\n',
    });
    assert.deepEqual(checkMarketplace(root), []);
  });
  await t.test('only in the plugin root', (t) => {
    const root = marketplace(t, { 'plugins/demo/skills/one/CHANGELOG.md': 'dev-digest\n' });
    assertOneProblem(root, /skills\/one\/CHANGELOG\.md:1: /);
  });
});

test('YAML must be valid', async (t) => {
  const skill = 'plugins/demo/skills/one/SKILL.md';
  const evalCase = 'plugins/demo/evals/one/case.yaml';
  const unquoted = 'description: Use for a unit test: which cases';
  const quoted = 'description: "Use for a unit test: which cases"';

  const invalid = {
    'skill frontmatter': [skill, `---\nname: one\n${unquoted}\n---\n\nBody\n`, 3],
    'frontmatter with CRLF': [skill, `---\r\nname: one\r\n${unquoted}\r\n---\r\n`, 3],
    'frontmatter of any other .md file': ['plugins/demo/docs/notes.md', `---\n${unquoted}\n---\n`, 2],
    'a .yaml file': [evalCase, `name: one\n${unquoted}\n`, 2],
    'a .yml file': ['plugins/demo/config.yml', `${unquoted}\n`, 1],
    'the second document of a file': [evalCase, `name: one\n---\n${unquoted}\n`, 3],
  };
  for (const [title, [path, content, line]] of Object.entries(invalid)) {
    await t.test(`rejects: ${title}`, (t) => {
      const root = marketplace(t, { [path]: content });
      assertOneProblem(root, new RegExp(`^${path.replaceAll('.', '\\.')}:${line}: `), /mapping values are not allowed/);
    });
  }
  await t.test('rejects: frontmatter that is never closed', (t) => {
    const root = marketplace(t, { [skill]: `---\n${quoted}\n\nBody\n` });
    assertOneProblem(root, /^plugins\/demo\/skills\/one\/SKILL\.md:1: /, /closing ---/);
  });
  await t.test('reports every broken file', (t) => {
    const root = marketplace(t, {
      [skill]: `---\n${unquoted}\n---\n`,
      [evalCase]: `${unquoted}\n`,
      'plugins/other/.claude-plugin/plugin.json': manifest({ name: 'other' }),
      'plugins/other/config.yml': `${unquoted}\n`,
    });
    assert.equal(checkMarketplace(root).length, 3);
  });

  const valid = {
    'a quoted value': [skill, `---\n${quoted}\n---\n`],
    'a value with non-ASCII text': [skill, '---\ndescription: "Тест: приклад"\n---\n'],
    'empty frontmatter': [skill, '---\n---\n'],
    'the body of an .md file': [skill, `---\n${quoted}\n---\n\n${unquoted}\n\n---\n\n${unquoted}\n`],
    'an .md file without frontmatter': ['plugins/demo/README.md', `# Demo\n\n---\n${unquoted}\n---\n`],
    'a quoted value in a .yaml file': [evalCase, `${quoted}\n`],
    'eval results': ['plugins/demo/evals/results/run/case.yaml', `${unquoted}\n`],
    'node_modules': ['plugins/demo/node_modules/x/config.yml', `${unquoted}\n`],
  };
  for (const [title, [path, content]] of Object.entries(valid)) {
    await t.test(`accepts: ${title}`, (t) => {
      assert.deepEqual(checkMarketplace(marketplace(t, { [path]: content })), []);
    });
  }

  await t.test('fails when Ruby is not installed', (t) => {
    const root = marketplace(t, { [skill]: `---\n${quoted}\n---\n` });
    const run = spawnSync(process.execPath, [script, root], { encoding: 'utf8', env: { ...process.env, PATH: root } });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /Ruby/);
  });
});

test('every problem is reported, not only the first', (t) => {
  const root = marketplace(t, {
    'plugins/demo/.claude-plugin/plugin.json': manifest({ version: undefined }),
    'plugins/demo/agents/helper.md': '---\nhooks: x\n---\n',
    'plugins/other/.claude-plugin/plugin.json': manifest({ name: 'other', version: undefined }),
  });
  assert.equal(checkMarketplace(root).length, 4);
});

test('the command exits with 1 and prints the problems only when there are some', (t) => {
  const run = (root) => spawnSync(process.execPath, [script, root], { encoding: 'utf8' });

  const valid = run(marketplace(t));
  assert.equal(valid.status, 0, valid.stderr);

  const invalid = run(marketplace(t, { 'plugins/demo/.claude-plugin/plugin.json': manifest({ version: undefined }) }));
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /plugins\/demo\/\.claude-plugin\/plugin\.json: .*version/);
});
