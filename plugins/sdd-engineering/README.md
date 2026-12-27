# sdd-engineering

Spec Driven Development for Claude Code. You describe a change, approve a spec, approve a plan, and get code that was written test-first, reviewed for architecture, and checked against the plan.

## Install

```bash
claude plugin marketplace add sidor91/sidor-ai-marketplace
claude plugin install sdd-engineering@sidor-ai
```

This installs four plugins: this one and the three it depends on.

| Plugin | What this plugin uses from it |
| --- | --- |
| [`engineering-paved-path`](https://github.com/sidor91/sidor-ai-marketplace/tree/main/plugins/engineering-paved-path) | Skills with rules for React, Fastify, Drizzle, PostgreSQL, tests, security and architecture |
| [`research-tools`](https://github.com/sidor91/sidor-ai-marketplace/tree/main/plugins/research-tools) | Agent `researcher`, for facts the spec needs |
| [`architecture-review`](https://github.com/sidor91/sidor-ai-marketplace/tree/main/plugins/architecture-review) | Agent `architecture-reviewer` |

You also need ([versions](COMPATIBILITY.md)):

- a **Git repository** with at least one commit;
- **Node.js** in `PATH`, for the hooks and for `workflow-retro deep`;
- project instructions in `AGENTS.md`, `CLAUDE.md` or a README that name the commands for tests and other checks. The plan takes its commands from there.

Start a new Claude Code session after the installation.

## How it works

```text
your request
  → spec-creator             asks what is unclear, then writes docs/specs/<date>-<name>/spec.md
  → ✋ you approve the spec
  → implementation-planner   writes docs/plans/<name>.md with tasks T1, T2, ...
  → ✋ you approve the plan
  → /sdd-engineering:run-plan plan:docs/plans/<name>.md
        implementer for each task, test-first, in parallel where the plan allows it
        → architecture-reviewer and plan-verifier, in parallel
        → fix rounds, at most three
        → report
  → /sdd-engineering:workflow-retro     optional: what to improve before the next run
```

| Part | What it does | Changes files |
| --- | --- | --- |
| Agent `spec-creator` | Writes specs, product requirement documents (PRDs) and architecture decision records (ADRs). Asks before it writes when a gap changes the behavior | `docs/specs/`, `docs/prd/`, `docs/adr/` |
| Agent `implementation-planner` | Reviews the requirements and splits the work into tasks | `docs/plans/` |
| Agent `implementer` | Implements one task: a failing test (RED), the code, the passing test (GREEN) | Files its task owns |
| Agent `plan-verifier` | Checks every task, criterion and command of the plan against the code | none |
| Agent `architecture-review:architecture-reviewer` | Finds broken architecture rules | none |
| Skill `run-plan` | Starts the agents in the right order and writes the report | none |
| Skill `workflow-retro` | Reviews a finished run and proposes improvements | `docs/retro/ledger/`, and project files you pick |

Only you can start the two skills. Claude never starts them on its own.

## Walkthrough

The example adds late fees to a small library package.

**1. Ask for a spec.**

```text
Use the sdd-engineering:spec-creator agent to write a spec: members pay a fee for books they return late.
```

The agent answers with questions, such as the rate, a maximum, and whether books that are still out count. Claude shows them to you. Answer in your own words. Then you get the path of a draft with numbered criteria:

```markdown
Status: draft
...
- AC-2: IF 25 cents times the days late of a loan exceeds 500 cents, THEN the system shall set the fee
  of that loan to 500 cents.
```

**2. Approve the spec, and ask for a plan.** Read the draft first: everything after it relies on these criteria.

```text
I approve the spec. Use the sdd-engineering:implementation-planner agent to plan it.
```

Claude passes your approval on, and the status changes to `approved`. For a small change with clear requirements you can skip the spec and give the request to the planner.

**3. Approve the plan.** Look at the tasks, the files each one owns, and the commands. To change something, say so; the plan stays a draft until you approve it.

```text
I approve the plan.
```

**4. Run it.**

```text
/sdd-engineering:run-plan plan:docs/plans/late-return-fees.md
```

**5. Read the report.** It starts with the result:

```text
## Run of docs/plans/late-return-fees.md: PASS
```

| Result | Meaning |
| --- | --- |
| `PASS` | Every task is done, and both reviews passed. `Needs a person` can still list items that only you can check |
| `FAIL` | Something is still open after the last fix round, or a round fixed nothing |
| `STOPPED` | The run could not finish, for example because a question has no answer |

The code is in your working tree. Review the diff and commit it yourself: `run-plan` never commits, pushes, merges or opens a pull request.

**6. Look back, if you like.**

```text
/sdd-engineering:workflow-retro deep
```

## Inputs

`run-plan`:

| Argument | Meaning | Default |
| --- | --- | --- |
| `plan:<path>` | The approved plan | Required |
| `base:<ref>` | Git revision the result is compared with | The default branch |
| `mode:multi-agent` or `mode:single-agent` | Independent tasks in parallel, or one task at a time | `Execution mode` of the plan |
| `max-fix:<n>` | Limit of fix rounds; `0` means review only | `3` |
| other text | Notes for this run, such as tasks that are already done | none |

`workflow-retro`:

| Argument | Meaning | Default |
| --- | --- | --- |
| `deep` | Also read the session transcripts on your computer: tokens, times, failed calls, files read twice | Only what the session shows |
| `--session <id>` | Another session; needs `deep`. `/status` shows the ID | This session |
| a plan path | The run to review | The last run in this session |
| other text | The final report of a run in another session | none |

What the agents take from your project:

| What | Where |
| --- | --- |
| Commands for checks | `Checks` in the plan. The planner takes them from the project's instructions and manifests |
| Architecture rules | Documents of the project, named in the plan. They win over the skills |
| Known pitfalls | The nearest `INSIGHTS.md`, if there is one. The agents suggest new entries and do not write them |

The formats are defined in [`templates/`](templates/). [`plan.md`](templates/plan.md) is the contract between all agents and `run-plan`.

## Where it stops

- **Two approvals.** Only you approve a spec or a plan. The planner does not plan a draft spec, and `run-plan` does not start with a plan whose status is not `approved`. A change to an approved plan makes it a draft again.
- **A requirement without a criterion.** `spec-creator` does not mark a spec as `approved`, even with your approval, while a goal, a user story or a behavior you asked for has no acceptance criterion. It names the gap and what it needs to close it.
- **A plan that cannot run.** `run-plan` checks the plan before it starts an agent: missing fields, unknown or circular dependencies, and tasks that own the same files but do not wait for each other.
- **Fixes.** `critical` and `high` findings and unfinished plan items go to a fix round. The run ends after `max-fix` rounds, or earlier when a round fixes nothing.

### When a task is `blocked`

An implementer stops when a decision belongs to you: the plan can be read in two ways, a file outside its task has to change, a new dependency is needed, or a check still fails after three attempts. `run-plan` shows you the question, the options and a recommendation.

- Your answer fits the plan: the task goes on with it.
- Your answer changes requirements, owned files or other tasks: the run stops. Ask the planner to revise the plan, approve it, and start again. Name the finished tasks in the notes: `/sdd-engineering:run-plan plan:<path> T1 and T2 are done`.

## Retro ledger

`workflow-retro` writes one file per run to `docs/retro/ledger/`. It holds numbers, roles, models, paths inside the project and short paraphrases, but no prompts, secrets or absolute paths, so you can commit it. Read it before you do. A metric without a source is `no data`, never an estimate.

It changes only files of your project, and only the proposals you pick. Proposals about this plugin stay in the ledger, because the next update would overwrite such a change. [Open an issue](https://github.com/sidor91/sidor-ai-marketplace/issues) to pass them on.

## Hooks

Before every `Write`, `Edit`, `NotebookEdit` and `Bash` call the plugin starts a small Node.js script. It limits two agents:

| Agent | May write | Bash |
| --- | --- | --- |
| `spec-creator` | `.md` files in `docs/specs/`, `docs/prd/` and `docs/adr/`, except templates, folder READMEs, agent instructions and ADRs that are no longer proposed | none |
| `implementation-planner` | `docs/plans/<name>.md` | read-only commands from an allowlist |

The script allows everything that you or any other agent does, even when it gets broken input. For the two agents any error blocks the call.

A second script gives the agents of this plugin the templates when they start. The files lie outside your project, so the agents would otherwise need your permission to read them.

## Limits

- **Folders are fixed.** Specs, PRDs, ADRs and plans go to the folders above, starting from the root of the Git repository or worktree in which the agent works. There is no setting for other folders.
- **Without Node.js the hooks do nothing.** Claude Code shows a hook error and allows the call. Then only the instructions of the two agents limit them, and the agents ask for permission to read the templates. This is on purpose: otherwise a missing Node.js would block every write in your session.
- **The other agents** are limited by their instructions and your permission settings, not by a hook.
- **It costs more than a direct request.** A run starts at least three agents, and the agents for the spec, the plan and the architecture review use Opus. For a small fix, ask Claude directly.
- **`workflow-retro deep`** reads the transcripts that Claude Code keeps on your computer. It cannot see sessions on another computer or deleted ones.

## Update and remove

```bash
claude plugin marketplace update sidor-ai
claude plugin update sdd-engineering@sidor-ai
```

Start a new session afterwards. [CHANGELOG.md](CHANGELOG.md) lists the changes; a new major version includes migration steps. To go back to an earlier version, see [Return to an earlier version](https://github.com/sidor91/sidor-ai-marketplace/blob/main/docs/RELEASES.md#return-to-an-earlier-version).

```bash
claude plugin uninstall sdd-engineering@sidor-ai --prune
```

`--prune` also removes the dependencies that no other plugin needs. Your specs, plans and ledgers stay in your project.

## Development

```bash
node --test plugins/sdd-engineering/hooks/*.test.mjs
node --test plugins/sdd-engineering/skills/workflow-retro/scripts/*.test.mjs
```

The cases in `evals/` call a model, so they cost money, and they need a shell and npm. Each case loads the dependencies itself, because `claude plugin eval` does not. Run them from the repository root:

```bash
claude plugin eval . --eval-dir plugins/sdd-engineering/evals --no-publish --runs 1 --max-cost-usd 4 --model sonnet --judge-model sonnet --scaffold --allow-tools Write Edit Bash
```

`--model` sets the model of the main session only; the agents keep their own.

## License

MIT. Source of the agents, templates, hooks and skills: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
