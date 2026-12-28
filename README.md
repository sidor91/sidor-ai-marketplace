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

## Catalog site

[`site/`](site) builds a website in Ukrainian and English from this repository: search over all plugins and what is inside them, what a plugin runs on your machine, and the commands to install it. [How it shows a plugin](CONTRIBUTING.md#show-a-plugin-in-the-catalog). [Specification](docs/SITE-SPEC.md).

## Update a plugin

```bash
claude plugin marketplace update sidor-ai
```

```bash
claude plugin update engineering-paved-path@sidor-ai
```

Start a new session afterwards. To go back to an earlier version, see [Return to an earlier version](docs/RELEASES.md#return-to-an-earlier-version).

## Documentation

| Document | What it is for |
| --- | --- |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Change a plugin or add one: steps, checks, eval cases, pull request checklist |
| [docs/PLUGIN-GUIDELINES.md](docs/PLUGIN-GUIDELINES.md) | Rules for the files of a plugin: layout, manifest, dependencies, paths |
| [docs/RELEASES.md](docs/RELEASES.md) | Versions, tags, updates, channels and the return to an earlier version |
| [docs/SECURITY.md](docs/SECURITY.md) | Report a problem, rules for secrets and permissions, what to do after an unsafe release |
| [docs/COST-BASELINE.md](docs/COST-BASELINE.md) | What the `sdd-engineering` workflow costs, and how it is measured |

Every plugin has its own [semantic version](https://semver.org) and `CHANGELOG.md`.
