# sidor-ai-marketplace

Claude Code plugin marketplace named `sidor-ai`. The catalog is `.claude-plugin/marketplace.json`.

## Plugin layout

```text
plugins/<plugin-name>/
├── .claude-plugin/plugin.json
├── skills/<skill-name>/SKILL.md
├── agents/<agent-name>.md
├── hooks/hooks.json
├── .mcp.json
├── README.md
└── CHANGELOG.md
```

Only `plugin.json` goes inside the plugin's `.claude-plugin/`.

## Rules

- Names are kebab-case and do not start with `claude-` or `anthropic-`.
- The plugin name is the same in the folder, `plugin.json` and the marketplace entry.
- `version` in `plugin.json` is required and follows semver. Do not repeat it in the marketplace entry. Users get a change only after the version goes up, and dependency ranges such as `^1.0.0` do not work without it.
- Renaming or removing a published plugin needs a `renames` entry in `marketplace.json`.
- Every skill and agent has a `description`. Every agent has a `name`.
- Plugin agents ignore `hooks`, `mcpServers` and `permissionMode`. Put hooks in `hooks/hooks.json` and MCP servers in `.mcp.json`.
- A plugin is self-contained: no `../` paths. Use `${CLAUDE_PLUGIN_ROOT}` for its files and `${CLAUDE_PLUGIN_DATA}` for state. The only exception is the `plugins` field of an eval case, see "Evals".
- Keep `SKILL.md` under 500 lines; move reference material into files next to it.
- No secrets, no Git LFS.

## Releases

- Each plugin has its own version and its own `CHANGELOG.md`: version, date, then Added, Changed, Fixed or Removed. A breaking change also needs migration steps.
- Major: a contract changed, or an agent or skill was renamed or removed. Minor: something was added. Patch: a fix.
- Raise `version` and add the `CHANGELOG.md` entry in the same pull request as the change.
- A release is the tag `<plugin>--v<version>`, created from `main` after the merge, dependencies first:

```bash
claude plugin tag plugins/<plugin-name> --dry-run
claude plugin tag plugins/<plugin-name> --push
```

## Evals

Eval cases live in `plugins/<plugin-name>/evals/`. `claude plugin eval` does not load dependencies, and without them the plugin itself does not load. So every case of a plugin with `dependencies` lists the plugin and all its dependencies on one line, relative to the case folder:

```yaml
plugins: ["../..", "../../../<dependency-name>"]
```

Run such a suite from the repository root. `--no-publish` keeps the report off claude.ai:

```bash
claude plugin eval . --eval-dir plugins/<plugin-name>/evals --no-publish
```

## Catalog site

`site/` builds the catalog website from `marketplace.json` and `plugins/`. The format of the author's data and everything that stops the build are in CONTRIBUTING.md, "Show a plugin in the catalog".

- A new skill, agent, command, hook or MCP server gets `descriptionUk` and `keywordsUk` in `metadata.catalog.components` of `plugin.json`. A new plugin gets them in `metadata.catalog`, with `examples`.
- After renaming or removing a component, change its key in `components`: a key that matches nothing stops the build.
- `category` and `tags` go to the marketplace entry, `dependencies` only to `plugin.json`.
- Images in a plugin's `README.md` are files of that plugin: no images from other sites, no badges.
- The build never runs code of the plugins, and their texts are untrusted. Only `Readme.astro` inserts HTML, after cleaning.
- Every text of the interface is in both `site/src/i18n/uk.json` and `en.json`.

Run in `site/` with Node.js 24 (`site/.nvmrc`):

```bash
npm ci
npm run dev            # http://localhost:4321/sidor-ai-marketplace/uk/
npm run build          # the real plugins
npm run lint
npm run typecheck
npm run test:coverage
npm run test:e2e       # test catalogs; needs `npx playwright install chromium`
npm run test:perf      # size budgets and Lighthouse with 500 artifacts
```

After a change in `plugins/` or `marketplace.json`, run `npm run build`. After a change in `site/`, run all of them except `dev`.

## Specifications and plans

Save every working document to `docs/temp/`: specifications as `SPEC-<topic>.md`, plans as `PLAN-<topic>.md`, task lists as `TODO-<topic>.md`. This overrides the default locations of skills and commands, such as `spec/` or `tasks/`.

`docs/temp/` is git-ignored: keep it that way and do not link to it from tracked files.

## Before committing

```bash
claude plugin validate .
claude plugin validate ./plugins/<plugin-name>
node scripts/check-plugins.mjs
```

CI is stricter than `claude plugin validate`: it fails on every warning except an empty catalog.

`scripts/check-plugins.mjs` covers what the validator misses, such as invalid YAML in frontmatter and `.yaml` files; the rules are in the script. It needs Ruby for its YAML parser. After changing it, run `node --test scripts/check-plugins.test.mjs`.
