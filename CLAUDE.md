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
└── README.md
```

Only `plugin.json` goes inside the plugin's `.claude-plugin/`.

## Rules

- Names are kebab-case and do not start with `claude-` or `anthropic-`.
- The plugin name is the same in the folder, `plugin.json` and the marketplace entry.
- Do not set `version` in `plugin.json` or the marketplace entry: each commit is then a new version.
- Renaming or removing a published plugin needs a `renames` entry in `marketplace.json`.
- Every skill and agent has a `description`. Every agent has a `name`.
- Plugin agents ignore `hooks`, `mcpServers` and `permissionMode`. Put hooks in `hooks/hooks.json` and MCP servers in `.mcp.json`.
- A plugin is self-contained: no `../` paths. Use `${CLAUDE_PLUGIN_ROOT}` for its files and `${CLAUDE_PLUGIN_DATA}` for state.
- Keep `SKILL.md` under 500 lines; move reference material into files next to it.
- No secrets, no Git LFS.

## Specifications and plans

Save every working document to `docs/temp/`: specifications as `SPEC-<topic>.md`, plans as `PLAN-<topic>.md`, task lists as `TODO-<topic>.md`. This overrides the default locations of skills and commands, such as `spec/` or `tasks/`.

`docs/temp/` is git-ignored: keep it that way and do not link to it from tracked files.

## Before committing

```bash
claude plugin validate .
claude plugin validate ./plugins/<plugin-name>
```

CI is stricter than these commands: it fails on every warning except a missing `version` and an empty catalog.
