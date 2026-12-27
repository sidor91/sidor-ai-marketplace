// Write rule of implementation-planner: only docs/plans/<slug>.md of the project.
import { basename, dirname, join } from 'node:path';
import { block, isAgentInstructions, projectRoot, writeTarget } from './guard-common.mjs';

// A visible Markdown file: no leading dot or underscore, no spaces.
const PLAN_FILE = /^[A-Za-z0-9][A-Za-z0-9._-]*\.md$/;

export function check(input) {
  const root = projectRoot(input);
  const target = writeTarget(input);
  const file = basename(target);

  const isPlan =
    dirname(target) === join(root, 'docs', 'plans') &&
    PLAN_FILE.test(file) &&
    file.toLowerCase() !== 'readme.md' &&
    !isAgentInstructions(target);
  if (!isPlan) {
    block(
      `this agent may write only a plan, docs/plans/<slug>.md in ${root}. Blocked: ${target}. ` +
        'Do not try another path; return the content to the caller.',
    );
  }
}
