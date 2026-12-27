# research-tools

A read-only agent that researches a concrete question and returns a report with evidence. The plugin has no dependencies, skills, hooks or MCP servers.

## Install

```bash
claude plugin marketplace add sidor91/sidor-ai-marketplace
claude plugin install research-tools@sidor-ai
```

## Agent

`research-tools:researcher` searches the code, Git history and the web. Claude can start it on its own when an answer needs a wide search, or you can ask for it by name.

- **Read-only.** It has no tools for editing files, and its instructions limit Bash to commands that only read. Bash itself is not blocked technically: your permission settings still apply.
- **Project instructions.** It reads the nearest `AGENTS.md`, `CLAUDE.md` and `INSIGHTS.md` when the project has them.
- **Unclear questions.** It does not guess. It returns questions to the caller instead of a report.

Every report has four sections:

| Section | Content |
| --- | --- |
| Question and scope | What was asked, where it looked, which branch, commit or versions |
| Conclusions | An answer to each part of the question; inferences are labeled |
| Evidence | `file:line` for the repository; title, publisher, date and link for outside sources |
| What I could not find | Open items and where it looked |

## Example

```text
Use the research-tools:researcher agent to find out how long a cart holds reserved stock and what releases it.
```

## Evals

The cases in `evals/` compare Claude with and without the plugin. They call a model, so they cost money. Run them from the repository root:

```bash
claude plugin eval ./plugins/research-tools --no-publish --runs 1 --max-cost-usd 2 --scaffold
```

## License

MIT. Source of the agent: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
