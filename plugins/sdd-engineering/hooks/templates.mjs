// SubagentStart hook. Puts the templates an agent works with into its context.
// The templates lie outside the user's project, so reading them with the Read tool
// needs a permission; without a person to ask, the agent would not get them at all.
// On any problem it prints nothing: the agents then read the files themselves.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const TEMPLATES = new Map([
  ['sdd-engineering:spec-creator', ['spec.md', 'prd.md', 'adr.md']],
  ['sdd-engineering:implementation-planner', ['plan.md']],
  ['sdd-engineering:implementer', ['plan.md']],
  ['sdd-engineering:plan-verifier', ['plan.md']],
]);

try {
  const { agent_type: agent } = JSON.parse(readFileSync(0, 'utf8'));
  const parts = (TEMPLATES.get(agent) ?? []).map((name) => {
    const path = fileURLToPath(new URL(`../templates/${name}`, import.meta.url));
    return `<template path="${path}">\n${readFileSync(path, 'utf8')}</template>`;
  });
  if (parts.length > 0) {
    const additionalContext = `Templates of the sdd-engineering plugin, in full:\n\n${parts.join('\n\n')}`;
    console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SubagentStart', additionalContext } }));
  }
} catch {
  // See above.
}
