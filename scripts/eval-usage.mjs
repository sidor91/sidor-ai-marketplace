// Tokens, calls and cost of the runs in a report of `claude plugin eval`, as Markdown tables.
// Usage: node scripts/eval-usage.mjs <aggregate-result.json> [...]
//
// The report has no tokens, so they come from the session of each run, subagents included. The
// session is only there after a run with --keep-temp. Its format is not documented by Claude Code
// and may change, so the sums are compared with the totals that the CLI wrote at the end of the run.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const KINDS = {
  input: ['input_tokens', 'inputTokens'],
  output: ['output_tokens', 'outputTokens'],
  cacheWrite: ['cache_creation_input_tokens', 'cacheCreationInputTokens'],
  cacheRead: ['cache_read_input_tokens', 'cacheReadInputTokens'],
};
const COLUMNS = ['cost', 'seconds', 'input', 'output', 'cacheWrite', 'cacheRead', 'apiCalls', 'toolCalls'];

/** One entry per case: `{ name, runs }`, for the runs with the plugin. */
export function readReport(file) {
  const report = JSON.parse(readFileSync(file, 'utf8'));
  return report.cases.map(({ name, arms }) => ({ name, runs: arms.with.map(readRun) }));
}

function readRun(run) {
  if (run.error) throw new Error(`a run ended with an error: ${JSON.stringify(run.error)}`);
  return {
    // costUsd includes the judge, which is not part of the workflow.
    cost: run.costUsd - (run.judgeCostUsd ?? 0),
    seconds: run.durationSeconds,
    score: run.score,
    ...sessionUsage(run.tracePath),
  };
}

export function sessionUsage(tracePath) {
  if (!existsSync(tracePath)) throw new Error(`${tracePath} is missing; run the eval with --keep-temp`);
  const messages = new Map();
  const tools = new Set();
  const projects = join(dirname(dirname(tracePath)), 'config', 'projects');
  const files = readdirSync(projects, { recursive: true }).filter((name) => name.endsWith('.jsonl'));
  for (const { type, message } of files.flatMap((name) => readLines(join(projects, name)))) {
    if (type !== 'assistant' || !message?.usage) continue;
    // A message takes one line per content block, and every line repeats its usage.
    messages.set(message.id, message.usage);
    for (const block of message.content ?? []) if (block.type === 'tool_use') tools.add(block.id);
  }

  const result = readLines(tracePath).findLast(({ type }) => type === 'result');
  const models = result?.modelUsage ?? {};
  const totals = {};
  for (const [kind, [inMessage, inResult]] of Object.entries(KINDS)) {
    totals[kind] = sum([...messages.values()].map((usage) => usage[inMessage] ?? 0));
    const expected = sum(Object.values(models).map((usage) => usage[inResult] ?? 0));
    if (totals[kind] !== expected) {
      throw new Error(`${tracePath}: ${kind} is ${totals[kind]} in the session, but ${expected} in the result`);
    }
  }
  return { ...totals, apiCalls: messages.size, toolCalls: tools.size, models: Object.keys(models).sort() };
}

function readLines(file) {
  return readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
}

const sum = (values) => values.reduce((total, value) => total + value, 0);

export function median(values) {
  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function formatCase({ name, runs }) {
  const show = (key, value) => (key === 'cost' ? `$${value.toFixed(3)}` : String(Math.round(value)));
  const row = (label, pick) => `| ${label} | ${COLUMNS.map((key) => show(key, pick(runs.map((run) => run[key])))).join(' | ')} |`;
  const passed = runs.filter(({ score }) => score === 1).length;
  return [
    `### ${name}`,
    '',
    `Full score in ${passed} of ${runs.length} runs. Models: ${[...new Set(runs.flatMap(({ models }) => models))].join(', ')}`,
    '',
    `| Run | ${COLUMNS.join(' | ')} |`,
    `| --- |${' --- |'.repeat(COLUMNS.length)}`,
    ...runs.map((_, index) => row(index + 1, (values) => values[index])),
    row('**Median**', median),
    row('Lowest', (values) => Math.min(...values)),
    row('Highest', (values) => Math.max(...values)),
    '',
  ].join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const file of process.argv.slice(2)) console.log(readReport(file).map(formatCase).join('\n'));
}
