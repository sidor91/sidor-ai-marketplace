# sdd-engineering

Spec Driven Development for Claude Code: a spec that you approve, a plan that you approve, then test-first implementation with an architecture review and a check against the plan.

> **Early version.** `0.1.0` covers the way from a request to the report of `run-plan`. The skill `workflow-retro`, eval cases and full documentation come with `1.0.0`.

## Install

```bash
claude plugin marketplace add sidor91/sidor-ai-marketplace
claude plugin install sdd-engineering@sidor-ai
```

This also installs three plugins it depends on: [`engineering-paved-path`](https://github.com/sidor91/sidor-ai-marketplace/tree/main/plugins/engineering-paved-path), [`research-tools`](https://github.com/sidor91/sidor-ai-marketplace/tree/main/plugins/research-tools) and [`architecture-review`](https://github.com/sidor91/sidor-ai-marketplace/tree/main/plugins/architecture-review).

The limits for two of the agents need Node.js in `PATH`, see [Hooks](#hooks).

## How it works

```text
request
  → spec-creator             writes docs/specs/<date>-<name>/spec.md
  → you approve the spec
  → implementation-planner   writes docs/plans/<name>.md with tasks T1, T2, ...
  → you approve the plan
  → /sdd-engineering:run-plan
        implementer for each task, in parallel where the plan allows it
        → architecture-reviewer and plan-verifier
        → fixes, at most three rounds
        → report
```

| Part | What it does |
| --- | --- |
| Agent `spec-creator` | Writes specs, PRDs and ADRs. Returns blocking questions before it writes anything |
| Agent `implementation-planner` | Writes the plan. Does not write specs |
| Agent `implementer` | Implements one task, test-first. Changes only the files the task owns |
| Agent `plan-verifier` | Checks every task, criterion and check of the plan. Read-only |
| Skill `run-plan` | Runs an approved plan. Only you can start it |

The format of a plan is defined in [templates/plan.md](templates/plan.md). All agents and `run-plan` use this one definition.

## Example

```text
Use the sdd-engineering:spec-creator agent to write a spec: customers can enter a coupon code at checkout.
```

Answer its questions, read the draft and say that you approve it. Claude passes your approval to the agent, which sets `Status: approved`. Then:

```text
Use the sdd-engineering:implementation-planner agent to plan docs/specs/2026-12-27-checkout-coupon/spec.md.
```

Approve the plan the same way and run it:

```text
/sdd-engineering:run-plan plan:docs/plans/checkout-coupon.md
```

| Argument | Default |
| --- | --- |
| `plan:<path>` | Required |
| `base:<ref>` | The default branch |
| `mode:multi-agent` or `mode:single-agent` | `Execution mode` of the plan |
| `max-fix:<n>` | `3` |

`run-plan` stops before it starts any agent when the plan is not approved or its dependencies form a cycle. When an agent is blocked, it asks you. It never commits, pushes, merges or opens a pull request: the result stays in your working tree.

## Hooks

Before every `Write`, `Edit`, `NotebookEdit` and `Bash` call the plugin starts a small Node.js script. It limits two agents:

| Agent | May write | Bash |
| --- | --- | --- |
| `spec-creator` | `.md` files in `docs/specs/`, `docs/prd/` and `docs/adr/`, except templates, folder READMEs, agent instructions and ADRs that are no longer proposed | none |
| `implementation-planner` | `docs/plans/<name>.md` | read-only commands from an allowlist |

The script allows everything that you or any other agent does, even when it gets broken input. For the two agents any error blocks the call.

A second script gives the agents of this plugin the templates from `templates/` when they start. The files lie outside your project, so the agents would otherwise need your permission to read them.

- **Without Node.js** the script cannot start. Claude Code then shows a hook error and allows the call, so only the instructions of the two agents limit them, and the agents ask for permission to read the templates. This is on purpose: otherwise a missing Node.js would block every write in your session.
- **Folders are fixed.** They are looked up from the root of the Git repository or worktree in which the agent works.
- **The other agents** are limited by their instructions and your permission settings, not by the script.

## License

MIT. Source of the agents, templates, hooks and `run-plan`: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
