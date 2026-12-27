// PreToolUse dispatcher. It limits two agents of this plugin and allows
// everything else: the main session and all other agents must never be stopped
// by a problem in this plugin, so nothing outside the two agents can block.
// For the two agents it is the other way around: any problem blocks the call.
// Exit codes: 0 allows, 2 blocks and shows stderr to the agent. The rules are
// imported only for the guarded agents, so a broken rule file affects no one else.
import { readFileSync, writeSync } from 'node:fs';

const WRITE = 'write';
const BASH = 'command';
const KIND_BY_TOOL = new Map([['Write', WRITE], ['Edit', WRITE], ['NotebookEdit', WRITE], ['Bash', BASH]]);

const RULES = new Map([
  ['sdd-engineering:spec-creator', { [WRITE]: './spec-creator-write.mjs' }],
  ['sdd-engineering:implementation-planner', { [WRITE]: './planner-write.mjs', [BASH]: './planner-bash.mjs' }],
]);

function readStdin() {
  try {
    return readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

function parseObject(raw) {
  try {
    const input = JSON.parse(raw);
    return input !== null && typeof input === 'object' ? input : null;
  } catch {
    return null;
  }
}

// In broken JSON the agent can still be named by an unescaped "agent_type" field.
// Text inside a string value cannot match, because its quotes are escaped.
function guardedAgent(raw, input) {
  const agent = input ? input.agent_type : raw.match(/"agent_type"\s*:\s*"([^"\\]*)"/)?.[1];
  return RULES.has(agent) ? agent : null;
}

async function check(agent, input) {
  if (!input) throw new Error('stdin is not a JSON object');
  const kind = KIND_BY_TOOL.get(input.tool_name);
  if (!kind) throw new Error(`unknown tool ${JSON.stringify(input.tool_name)}`);
  const rule = RULES.get(agent)[kind];
  if (!rule) throw new Error(`${input.tool_name} is not available to this agent`);
  const { check: run } = await import(rule);
  run(input);
}

const raw = readStdin();
const input = parseObject(raw);
const agent = guardedAgent(raw, input);
if (agent) {
  try {
    await check(agent, input);
  } catch (error) {
    const reason = error?.name === 'Blocked' ? error.message : `the guard could not check this call (${error?.message ?? error})`;
    try {
      writeSync(2, `${agent}: ${reason.replace(/\s*\n\s*/g, ' ')}\n`);
    } catch {
      // Exit code 2 still blocks the call when stderr is unavailable.
    }
    process.exit(2);
  }
}
process.exit(0);
