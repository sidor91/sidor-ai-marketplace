# architecture-review

A read-only agent that reviews a change for violations of architecture boundaries: layers, dependency direction, ownership, and the split between server and client code. It returns findings with a severity and a `PASS` or `FAIL` verdict.

The plugin depends on [`engineering-paved-path`](https://github.com/sidor91/sidor-ai-marketplace/tree/main/plugins/engineering-paved-path), which holds the architecture rules. Claude Code installs it automatically.

## Install

```bash
claude plugin marketplace add sidor91/sidor-ai-marketplace
claude plugin install architecture-review@sidor-ai
```

## Agent

`architecture-review:architecture-reviewer` has no tools for editing files. Its instructions limit Bash to commands that only read; your permission settings still apply.

| You can pass | If you do not |
| --- | --- |
| What to review: a diff, a revision range, a base or paths | It reviews the current branch, with uncommitted changes, against the default branch |
| Architecture documents | It looks for the project's own: `AGENTS.md`, `CLAUDE.md` and the documents they point to |

Project documents win. The skills `onion-architecture` and `frontend-ui-architecture` cover only what they leave open.

## Report

Every finding has a severity, the rule it breaks, `file:line`, the dependency, the impact and a direction for the fix.

| Severity | Meaning |
| --- | --- |
| `critical` | The broken boundary already exposes or corrupts something, for example data of another tenant or a secret in client code |
| `high` | The change breaks the dependency direction or a mandatory ownership rule |
| `medium` | The direction holds, but responsibility is in the wrong place at a concrete cost |
| `low` | A local departure from the documented structure |

The last line is `Verdict: FAIL` when there is at least one `critical` or `high` finding, and `Verdict: PASS` otherwise. Existing debt and open questions are listed separately and do not change the verdict. A report without a verdict means that the review could not be done; the report says why.

## Example

```text
Use the architecture-review:architecture-reviewer agent to review this branch against main. Our rules are in docs/architecture.md.
```

## Evals

The cases in `evals/` compare Claude with and without the plugin. They call a model, so they cost money. Each case loads `engineering-paved-path` itself, because `claude plugin eval` does not load dependencies. Run them from the repository root:

```bash
claude plugin eval . --eval-dir plugins/architecture-review/evals --no-publish --runs 1 --max-cost-usd 4 --scaffold
```

## License

MIT. Source of the agent and of two eval cases: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
