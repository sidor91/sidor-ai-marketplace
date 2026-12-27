import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';

import { formatCase, median, readReport, sessionUsage } from './eval-usage.mjs';

let root;
beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'eval-usage-')); });
afterEach(() => rmSync(root, { recursive: true }));

const usage = (input, output, write, read) => ({
  input_tokens: input,
  output_tokens: output,
  cache_creation_input_tokens: write,
  cache_read_input_tokens: read,
});
const assistant = (id, tokens, ...content) => ({ type: 'assistant', message: { id, usage: tokens, content } });

function write(path, lines) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), lines.map((line) => JSON.stringify(line)).join('\n'));
  return join(root, path);
}

/** A run with one message of the main session in two lines, and one message of a subagent. */
function writeRun(outputInResult = 30) {
  write('config/projects/shop/main.jsonl', [
    { type: 'user', message: { content: 'hi' } },
    assistant('m1', usage(1, 10, 100, 1000), { type: 'text', text: 'Hello' }),
    assistant('m1', usage(1, 10, 100, 1000), { type: 'tool_use', id: 't1' }),
  ]);
  write('config/projects/shop/main/subagents/agent-a.jsonl', [
    assistant('m2', usage(2, 20, 200, 2000), { type: 'tool_use', id: 't2' }, { type: 'tool_use', id: 't3' }),
  ]);
  return write('out/trace.jsonl', [
    { type: 'result', modelUsage: {} },
    {
      type: 'result',
      modelUsage: {
        sonnet: { inputTokens: 1, outputTokens: 10, cacheCreationInputTokens: 100, cacheReadInputTokens: 1000 },
        opus: { inputTokens: 2, outputTokens: outputInResult - 10, cacheCreationInputTokens: 200, cacheReadInputTokens: 2000 },
      },
    },
  ]);
}

test('counts a message once and includes subagents', () => {
  assert.deepEqual(sessionUsage(writeRun()), {
    input: 3, output: 30, cacheWrite: 300, cacheRead: 3000, apiCalls: 2, toolCalls: 3, models: ['opus', 'sonnet'],
  });
});

test('rejects a session that does not match the totals of the run', () => {
  const trace = writeRun(31);
  assert.throws(() => sessionUsage(trace), /output is 30 in the session, but 31 in the result/);
});

test('says how to keep the session when it is missing', () => {
  assert.throws(() => sessionUsage(join(root, 'out/trace.jsonl')), /--keep-temp/);
});

test('takes the cost of the judge off', () => {
  const run = { costUsd: 0.5, judgeCostUsd: 0.2, durationSeconds: 60, score: 1, error: null, tracePath: writeRun() };
  const report = write('report.json', [{ cases: [{ name: 'a-case', arms: { with: [run] } }] }]);
  const [result] = readReport(report);
  assert.equal(result.runs[0].cost, 0.3);
  assert.match(formatCase(result), /\*\*Median\*\* \| \$0\.300 \| 60 \| 3 \| 30 \| 300 \| 3000 \| 2 \| 3 \|/);
});

test('rejects a report with a failed run', () => {
  const report = write('report.json', [{ cases: [{ name: 'a-case', arms: { with: [{ error: 'timeout' }] } }] }]);
  assert.throws(() => readReport(report), /timeout/);
});

test('median of an odd and an even number of values', () => {
  assert.equal(median([10, 2, 9]), 9);
  assert.equal(median([4, 1, 2, 3]), 2.5);
});
