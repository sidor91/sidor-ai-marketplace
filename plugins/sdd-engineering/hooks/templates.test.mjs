import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runGuard } from './test-support.mjs';

const script = fileURLToPath(new URL('templates.mjs', import.meta.url));
const { hooks } = JSON.parse(readFileSync(new URL('hooks.json', import.meta.url), 'utf8'));
const matcher = new RegExp(hooks.SubagentStart[0].matcher);
const template = (name) => readFileSync(new URL(`../templates/${name}`, import.meta.url), 'utf8');

// Claude Code replaces a longer additionalContext with a short preview.
const CONTEXT_LIMIT = 10_000;

function contextFor(agent) {
  const result = runGuard({ agent_type: agent }, { script });
  assert.equal(result.status, 0);
  return result.stdout === '' ? null : JSON.parse(result.stdout).hookSpecificOutput.additionalContext;
}

describe('templates for the agents', () => {
  for (const [agent, names] of [
    ['spec-creator', ['spec.md', 'prd.md', 'adr.md']],
    ['implementation-planner', ['plan.md']],
    ['implementer', ['plan.md']],
    ['plan-verifier', ['plan.md']],
  ]) {
    test(`${agent} gets ${names.join(', ')} in full`, () => {
      const context = contextFor(`sdd-engineering:${agent}`);
      for (const name of names) assert.ok(context.includes(template(name)), `${name} is missing`);
      assert.ok(context.length < CONTEXT_LIMIT, `${context.length} characters; the limit is ${CONTEXT_LIMIT}`);
      assert.match(`sdd-engineering:${agent}`, matcher);
    });
  }

  test('other agents and broken input get nothing', () => {
    assert.equal(contextFor('research-tools:researcher'), null);
    assert.doesNotMatch('research-tools:researcher', matcher);
    const result = runGuard('{broken', { script });
    assert.deepEqual([result.status, result.stdout, result.stderr], [0, '', '']);
  });
});
