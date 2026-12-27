// Write rule of spec-creator: Markdown files inside docs/specs/, docs/prd/ and
// docs/adr/ of the project, except hidden files, agent instructions, templates,
// the folder READMEs and ADRs that are no longer proposed.
import { readFileSync } from 'node:fs';
import { basename, extname, join, relative, sep } from 'node:path';
import { block, isAgentInstructions, isInside, pathExists, projectRoot, writeTarget } from './guard-common.mjs';

const FOLDERS = ['specs', 'prd', 'adr'];

export function check(input) {
  const root = projectRoot(input);
  const target = writeTarget(input);

  const kind = FOLDERS.find((name) => isInside(join(root, 'docs', name), target));
  if (!kind) {
    block(
      `this agent may write only inside docs/specs/, docs/prd/ and docs/adr/ of ${root}. Blocked: ${target}. ` +
        'Do not try another path; return the content to the caller.',
    );
  }

  const inner = relative(join(root, 'docs', kind), target);
  if (inner.split(sep).some((part) => part.startsWith('.')) || isAgentInstructions(target)) {
    block(`this agent may not write hidden files or agent instructions. Blocked: ${target}.`);
  }
  if (extname(target).toLowerCase() !== '.md') {
    block(`this agent may write only Markdown (.md) files. Blocked: ${target}.`);
  }
  if (basename(target).toLowerCase() === '_template.md' || inner.toLowerCase() === 'readme.md') {
    block(`this agent may not change templates or the README of a document folder. Blocked: ${target}.`);
  }
  if (kind === 'adr' && pathExists(target)) checkAdrIsProposed(target);
}

function checkAdrIsProposed(target) {
  const status = readFileSync(target, 'utf8').match(/^Status:[ \t]*(\S.*)$/im)?.[1].trim();
  if (/^proposed\b/i.test(status ?? '')) return;
  block(
    `this agent may change only proposed ADRs, and the status of ${target} is "${status ?? 'missing'}". ` +
      'Write a new ADR that supersedes it and report the old one to the caller.',
  );
}
