// Repository rules that `claude plugin validate` does not check.
// Usage: node scripts/check-plugins.mjs [marketplace-root]
// Needs Ruby: its standard library has the YAML parser that Node.js lacks.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const CATALOG = '.claude-plugin/marketplace.json';
const MANIFEST = '.claude-plugin/plugin.json';
const SEMVER = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;
const IGNORED_AGENT_FIELDS = ['hooks', 'mcpServers', 'permissionMode'];
const SKILL_LINE_LIMIT = 500;
const LEFTOVERS = /devdigest|dev-digest|reviewer-core|repo-intel|\.claude\/skills\//i;
const MAY_NAME_THE_SOURCE = ['THIRD_PARTY_NOTICES.md', 'CHANGELOG.md'];
const SIBLING_PLUGIN = /^\.\.\/[a-z0-9-]+\/?$/;
const PATH_TOKEN = /[\w.@~$*{}/\\%+-]+/g;
const EVAL_RESULTS = /(^|\/)evals\/results\//;

/** Reads a JSON array of YAML texts, prints a JSON array with `{ line, message }` or null for each. */
const YAML_PARSER = `
  results = JSON.parse(STDIN.read).map do |text|
    begin
      Psych.parse_stream(text)
      nil
    rescue Psych::SyntaxError => error
      { line: error.line, message: [error.problem, error.context].compact.join(' ') }
    end
  end
  puts JSON.generate(results)
`;

/** Returns one message per problem; paths in the messages are relative to `root`. */
export function checkMarketplace(root) {
  const folders = pluginFolders(root);
  return [
    ...checkCatalog(root),
    ...folders.flatMap((folder) => checkPlugin(root, folder)),
    ...checkYaml(root, folders),
  ];
}

function checkCatalog(root) {
  const { data, problem } = readJson(root, CATALOG);
  if (problem) return [problem];
  return (data.plugins ?? [])
    .filter((entry) => 'version' in entry)
    .map((entry) => `${CATALOG}: "${entry.name}" sets version; keep it only in the plugin's plugin.json`);
}

function pluginFolders(root) {
  if (!existsSync(resolve(root, 'plugins'))) return [];
  return readdirSync(resolve(root, 'plugins'), { withFileTypes: true })
    .filter((item) => item.isDirectory())
    .map((item) => `plugins/${item.name}`)
    .sort();
}

function checkPlugin(root, folder) {
  const problems = checkVersion(root, `${folder}/${MANIFEST}`);
  for (const file of listFiles(root, folder)) {
    const path = `${folder}/${file}`;
    const text = readFileSync(resolve(root, path), 'utf8');
    const lines = text.split(/\r?\n/);

    if (/^agents\/.*\.md$/.test(file)) problems.push(...checkAgent(path, lines));
    if (posix.basename(file) === 'SKILL.md') problems.push(...checkSkillLength(path, lines));
    if (!text.includes('\0')) problems.push(...checkParentPaths(folder, file, lines));
    if (!MAY_NAME_THE_SOURCE.includes(file)) problems.push(...checkLeftovers(path, file, lines));
  }
  return problems;
}

function checkVersion(root, path) {
  const { data, problem } = readJson(root, path);
  if (problem) return [problem];
  if (typeof data.version === 'string' && SEMVER.test(data.version)) return [];
  return [`${path}: version is required and must be semver, for example "1.0.0"`];
}

function checkAgent(path, lines) {
  const fields = frontmatter(lines);
  const problems = IGNORED_AGENT_FIELDS.filter((field) => fields.has(field)).map(
    (field) => `${path}: ${field} is ignored in plugin agents; see "Rules" in CLAUDE.md`,
  );
  if (!fields.get('name')) problems.push(`${path}: the agent has no name in its frontmatter`);
  return problems;
}

/** Top-level frontmatter fields only: enough for the rules above without a YAML parser. */
function frontmatter(lines) {
  const fields = new Map();
  const end = lines.indexOf('---', 1);
  if (lines[0] !== '---' || end === -1) return fields;
  for (const line of lines.slice(1, end)) {
    const match = line.match(/^["']?([\w-]+)["']?\s*:(.*)$/);
    if (match) fields.set(match[1], match[2].trim().replace(/^(["'])(.*)\1$/, '$2'));
  }
  return fields;
}

function checkSkillLength(path, lines) {
  const count = lines.at(-1) === '' ? lines.length - 1 : lines.length;
  if (count < SKILL_LINE_LIMIT) return [];
  return [`${path}: ${count} lines; keep SKILL.md under ${SKILL_LINE_LIMIT}`];
}

function checkParentPaths(folder, file, lines) {
  const fileFolder = posix.dirname(file);
  const evalPlugins = evalPluginsLine(file, lines);
  return lines.flatMap((line, index) =>
    (line.match(PATH_TOKEN) ?? [])
      .filter((token) => leavesPlugin(token, fileFolder))
      .filter((token) => index !== evalPlugins || !SIBLING_PLUGIN.test(posix.join(fileFolder, token)))
      .map((token) => `${folder}/${file}:${index + 1}: "${token}" is a ../ path that leaves the plugin`),
  );
}

/**
 * Index of the `plugins: [...]` line of an eval case, or -1. `claude plugin eval` does not load
 * dependencies, so a case has to name the sibling plugins it needs. Users never run these files.
 */
function evalPluginsLine(file, lines) {
  if (!/^evals\/(.*\/)?(prompt\.md|case\.yaml)$/.test(file)) return -1;
  const end = file.endsWith('.md') ? lines.indexOf('---', 1) : lines.length;
  return lines.findIndex((line, index) => index < end && line.startsWith('plugins:'));
}

function leavesPlugin(token, fileFolder) {
  const isUrl = token.startsWith('//');
  if (isUrl || !token.split('/').includes('..')) return false;
  // A path starts at the file's folder. So does one behind a variable or `$(dirname "$0")`,
  // which leaves a leading slash; only ${CLAUDE_PLUGIN_ROOT} is known to be the plugin root.
  const base = /^\$\{?CLAUDE_PLUGIN_ROOT\b/.test(token) ? '.' : fileFolder;
  const path = token.replace(/^\$(\{\w+\}|\w+)/, '').replace(/^\/+/, '');
  return posix.join(base, path).split('/')[0] === '..';
}

function checkLeftovers(path, file, lines) {
  const problems = lines.flatMap((line, index) => {
    const match = line.match(LEFTOVERS);
    return match ? [`${path}:${index + 1}: "${match[0]}" is a leftover from the source project`] : [];
  });
  const inName = file.match(LEFTOVERS);
  if (inName) problems.push(`${path}: "${inName[0]}" in the path is a leftover from the source project`);
  return problems;
}

/** Checks all plugins at once, so that Ruby starts only one time. */
function checkYaml(root, folders) {
  const problems = [];
  const sources = [];
  for (const folder of folders) {
    for (const file of listFiles(root, folder)) {
      if (!/\.(md|ya?ml)$/.test(file) || EVAL_RESULTS.test(file)) continue;
      const path = `${folder}/${file}`;
      const lines = readFileSync(resolve(root, path), 'utf8').split(/\r?\n/);
      if (!file.endsWith('.md')) {
        sources.push({ path, lines, linesBefore: 0 });
      } else if (isFence(lines[0])) {
        const end = lines.findIndex((line, index) => index > 0 && isFence(line));
        if (end === -1) problems.push(`${path}:1: the frontmatter has no closing ---`);
        else sources.push({ path, lines: lines.slice(1, end), linesBefore: 1 });
      }
    }
  }
  if (sources.length === 0) return problems;

  const { results, problem } = parseYaml(sources.map(({ lines }) => lines.join('\n')));
  if (problem) return [...problems, problem];
  results.forEach((error, index) => {
    const { path, linesBefore } = sources[index];
    if (error) problems.push(`${path}:${linesBefore + error.line}: invalid YAML: ${error.message}`);
  });
  return problems;
}

function isFence(line) {
  return /^---\s*$/.test(line);
}

function parseYaml(texts) {
  const args = ['-EUTF-8:UTF-8', '-rjson', '-rpsych', '-e', YAML_PARSER];
  const run = spawnSync('ruby', args, { input: JSON.stringify(texts), encoding: 'utf8' });
  if (run.error?.code === 'ENOENT') return { problem: 'YAML was not checked: install Ruby and run the check again' };
  if (run.error || run.status !== 0) return { problem: `YAML was not checked: ${run.error?.message ?? run.stderr}` };
  return { results: JSON.parse(run.stdout) };
}

/** Files of a plugin, relative to its folder, with forward slashes. */
function listFiles(root, folder, inner = '') {
  return readdirSync(resolve(root, folder, inner), { withFileTypes: true }).flatMap((item) => {
    const path = posix.join(inner, item.name);
    if (item.isDirectory()) return item.name === 'node_modules' ? [] : listFiles(root, folder, path);
    return item.isFile() ? [path] : [];
  });
}

function readJson(root, path) {
  try {
    return { data: JSON.parse(readFileSync(resolve(root, path), 'utf8')) };
  } catch (error) {
    const reason = error.code === 'ENOENT' ? 'the file is missing' : error.message;
    return { problem: `${path}: ${reason}` };
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = process.argv[2] ?? fileURLToPath(new URL('..', import.meta.url));
  const problems = checkMarketplace(root);
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) process.exitCode = 1;
  else console.log('No problems found.');
}
