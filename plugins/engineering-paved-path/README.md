# engineering-paved-path

Shared engineering knowledge for TypeScript projects: 13 skills about the frontend, the backend, architecture, tests and security. The plugin has no agents, hooks or MCP servers.

## Install

```bash
claude plugin marketplace add sidor91/sidor-ai-marketplace
claude plugin install engineering-paved-path@sidor-ai
```

## Skills

Claude opens a skill on its own when a task matches its description. To open one yourself, type `/engineering-paved-path:<skill>`.

| Skill | Use it when you |
| --- | --- |
| **Frontend** | |
| `react-best-practices` | write or review React components, hooks and state |
| `frontend-ui-architecture` | decide where UI code belongs, how to split components, or who owns state in a Next.js App Router project |
| **Backend** | |
| `fastify-best-practices` | build or configure a Fastify server: routes, plugins, validation, errors, deployment |
| `onion-architecture` | add or review use cases, ports, adapters and dependency wiring |
| `zod` | write Zod schemas, parse input or handle validation errors |
| `drizzle-orm-patterns` | define a Drizzle schema, write queries, transactions or migrations |
| `postgresql-table-design` | design PostgreSQL tables, types, constraints and indexes |
| **Tests** | |
| `unit-testing` | write or review unit tests with Vitest |
| `react-testing-library` | test React components and hooks |
| **General** | |
| `security` | review code for vulnerabilities or work with auth, user input, uploads and secrets. The examples target Express and MongoDB |
| `typescript-expert` | solve hard type problems, slow type checks, migrations or monorepo setup |
| `mermaid-diagram` | draw a flow, an architecture, a data model or a state machine in Markdown |
| `engineering-insights` | work in a project that keeps `INSIGHTS.md` files. It does nothing in other projects unless you ask to start one |

## Example

```text
Review the imports of src/modules/orders/application/create-order.ts against Onion Architecture.
```

Claude opens `onion-architecture` and reports each import that points outward, with its line and a fix.

## Project rules come first

`onion-architecture` and `frontend-ui-architecture` describe layers and ownership, not your folder names. They use the directories, documents and import checks your project already has.

## Evals

The cases in `evals/` compare Claude with and without the plugin. They call a model, so they cost money. The `unit-testing` cases install Vitest from npm and need a shell. Run them from the repository root:

```bash
claude plugin eval ./plugins/engineering-paved-path --no-publish --runs 1 --max-cost-usd 5 --scaffold --allow-tools Write Edit Bash
```

## License

MIT. Authors and licenses of the third-party skills: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
