# Plugin guidelines

Rules for the files of a plugin in this marketplace. For the steps of a change see [CONTRIBUTING.md](../CONTRIBUTING.md).

Rules marked **CI** fail the build. The others are checked in review.

## What belongs in a plugin

A plugin holds parts that work in any project, that one kind of user needs together, and that are released together.

| Kind | Example | Where it goes |
| --- | --- | --- |
| Reusable | A skill, agent, hook or eval case that names no product | A plugin |
| Specific to one project | Its `CLAUDE.md`, product specs, module names | That project |
| Optional integration | An MCP server, or anything that needs the network or credentials | A separate plugin, so that nobody gets it by accident |
| Local | Caches, personal memory, experiments | Nowhere |

Before you add a file, answer three questions: who owns it, who uses it and when, and why it is released together with the rest of the plugin.

Knowledge and process are separate. Technical rules, such as how to write tests, live once in `engineering-paved-path`. Other plugins refer to them and do not copy them.

## Layout

```text
plugins/<plugin-name>/
├── .claude-plugin/plugin.json     only the manifest goes here
├── skills/<skill-name>/SKILL.md
├── agents/<agent-name>.md
├── hooks/hooks.json
├── .mcp.json
├── evals/<case-name>/
├── README.md
├── CHANGELOG.md
├── LICENSE
└── THIRD_PARTY_NOTICES.md         if files come from elsewhere
```

A plugin has only the parts it needs. `README.md` and `CHANGELOG.md` are always there. `COMPATIBILITY.md` is added when a plugin needs a certain version of Claude Code or other programs.

## Manifest

```json
{
  "name": "my-plugin",
  "version": "1.0.0",
  "description": "One sentence: what the user gets",
  "author": { "name": "Your Name" },
  "repository": "https://github.com/sidor91/sidor-ai-marketplace",
  "license": "MIT",
  "keywords": ["review"],
  "dependencies": [
    { "name": "engineering-paved-path", "version": "^1.0.0" }
  ]
}
```

- The name is in kebab-case and does not start with `claude-` or `anthropic-`. It is the same in the folder, the manifest and the marketplace entry.
- `version` is required and follows semver. **CI**
- `version` is not repeated in the marketplace entry. **CI**
- The manifest is the source of truth for what the plugin contains. The marketplace entry has only the name, the source and a description.

## Dependencies

```text
sdd-engineering ──┬──> research-tools
                  ├──> architecture-review ──> engineering-paved-path
                  └──────────────────────────> engineering-paved-path
```

- Add a dependency only if the plugin does not do its job without it. Users get it with your plugin.
- Give a range, such as `^1.0.0`. It accepts new features and fixes, but no breaking change.
- Dependencies must not form a circle.
- Use the full name for a part of another plugin: `engineering-paved-path:unit-testing`, `research-tools:researcher`. Use it for your own agents and skills too when another agent or skill starts them.
- Release the dependency before the plugin that needs it.

## Paths

- A plugin is self-contained: no `../` path may leave its folder. The only exception is the field `plugins` of an eval case. **CI**
- No absolute paths. After installation the files are in another folder.
- `${CLAUDE_PLUGIN_ROOT}` is the folder of the plugin, and `${CLAUDE_SKILL_DIR}` is the folder of the skill. Use the second one for scripts next to a `SKILL.md`.
- `${CLAUDE_PLUGIN_DATA}` is for state. Files written to the plugin folder are lost with the next update.
- Do not assume how the user's project is organized. Take paths and commands as inputs, or from the project's instructions. If something is missing, ask; do not guess.

## Skills

- `description` is required. It says what the skill does and when to use it: Claude decides by this text.
- `SKILL.md` has fewer than 500 lines. **CI** Longer material goes to files next to it, which are read only when needed.
- A skill that starts a costly or far-reaching process has `disable-model-invocation: true`, so that only the user can start it.

## Agents

- `name` is required. **CI** So is `description`.
- `tools` lists only what the agent needs. An agent that reviews has no `Write` or `Edit`.
- `hooks`, `mcpServers` and `permissionMode` do not work in plugin agents. **CI** Hooks go to `hooks/hooks.json`, MCP servers to `.mcp.json`.
- An agent cannot ask the user. It returns its question to the caller.
- Do not repeat the text of a skill in an agent. List the skill in `skills:` if the agent always needs it, or name it for use on demand.

## Hooks and scripts

- A hook runs for the whole session of the user. Limit it with a matcher, and let everything pass that does not concern the plugin, also when the hook itself fails.
- Scripts use only what Node.js provides, and have tests next to them: `*.test.mjs`. **CI** runs them.

## README and changelog

The README says what the plugin does, how to install it, what it contains, and shows one example. It also names what the plugin writes, what it runs, and its limits.

The changelog has a section for each version: `## 1.2.0 — 2026-12-27`, then Added, Changed, Fixed or Removed.

## YAML

Frontmatter and `.yaml` files must be valid YAML. **CI** A value that contains a colon followed by a space needs quotes.
