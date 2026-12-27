# sidor-ai-marketplace

Claude Code plugin marketplace: reusable skills and agents.

| Plugin | What it gives you |
| --- | --- |
| [`engineering-paved-path`](plugins/engineering-paved-path/README.md) | 13 skills for TypeScript projects: React, Fastify, Drizzle, PostgreSQL, Zod, architecture, testing and security |
| [`research-tools`](plugins/research-tools/README.md) | Agent `researcher`: answers a question about the repository or outside sources with evidence |
| [`architecture-review`](plugins/architecture-review/README.md) | Agent `architecture-reviewer`: findings with a severity and a `PASS` or `FAIL` verdict. Also installs `engineering-paved-path` |
| [`sdd-engineering`](plugins/sdd-engineering/README.md) | Spec Driven Development: agents for the spec, the plan, test-first implementation and verification, the skill `run-plan` that runs an approved plan, and the skill `workflow-retro` that reviews the run. Also installs the three plugins above |

## Add the marketplace

```bash
claude plugin marketplace add sidor91/sidor-ai-marketplace
```

Then install a plugin from it:

```bash
claude plugin install engineering-paved-path@sidor-ai
```

## Add a plugin

1. Put it in `plugins/<plugin-name>/` with its manifest in `.claude-plugin/plugin.json`. The manifest must have a `version`. The first release is `1.0.0`; a plugin that is merged before it is complete has `0.x.y` and gets no tag.
2. Keep `skills/`, `agents/` and `hooks/` in the plugin root, not inside `.claude-plugin/`.
3. Add an entry to `.claude-plugin/marketplace.json` with `"source": "./plugins/<plugin-name>"`, using the same name as in `plugin.json`. Do not repeat `version` there.
4. Add a `README.md` and a `CHANGELOG.md` to the plugin.
5. Validate the marketplace and the plugin:

```bash
claude plugin validate .
claude plugin validate ./plugins/<plugin-name>
node scripts/check-plugins.mjs
```

## Versions and releases

Every plugin has its own [semantic version](https://semver.org), and its `CHANGELOG.md` lists what changed in each one. Installed plugins update only when the version goes up.

Each release has a Git tag `<plugin>--v<version>`, for example `my-plugin--v1.2.0`. After the change is merged into `main`, create the tag from there:

```bash
claude plugin tag plugins/<plugin-name> --push
```
