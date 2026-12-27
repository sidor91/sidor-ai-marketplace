---
name: run-plan
description: Runs an approved implementation plan from docs/plans - one implementer per task, in parallel where the plan allows it, then an architecture review and a plan verification, then a bounded fix loop and a final report. Never commits, pushes, merges or opens a pull request. Started by the user only.
disable-model-invocation: true
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/templates/**)
argument-hint: "plan:<path> [base:<ref>] [mode:multi-agent|single-agent] [max-fix:<n>] [notes]"
---

# Run a plan

You are the orchestrator in the main session. A person has already approved the
spec and the plan. You launch agents, pass each one what it needs, and keep only
their reports. Do not write code, review it, or change the plan yourself.

Arguments: $ARGUMENTS

| Argument | Meaning | Default |
| --- | --- | --- |
| `plan:<path>` | The approved plan. Required; a bare path to a plan counts too. | none |
| `base:<ref>` | Git revision the result is compared with | the default branch |
| `mode:<mode>` | `multi-agent` or `single-agent` | `Execution mode` of the plan |
| `max-fix:<n>` | Limit of fix rounds; `0` means review only | `3` |
| other text | Notes for this run, such as tasks that are already done | none |

## Rules for the whole run

- **Never commit, push, merge, or open a pull request.** The run ends with
  changes in the working tree and a report.
- **An agent's result is its last line**: `Status: done` or `Status: blocked` from
  an implementer, `Verdict: PASS` or `Verdict: FAIL` from a reviewer. Without that
  line the work did not finish, whatever the rest of the report says. Launch the
  agent once more; if the line is missing again, treat an implementer as blocked
  and a review as not done.
- **Only the user decides** what the plan leaves open. Ask, and wait for the
  answer. If nobody can answer, stop and write the final report.
- To launch agents in parallel, make all the calls in one message. Agents may run in
  the background: wait until every one of them has reported before the next step,
  and never guess a result.

## Step 1. Check the plan

The format of a plan is defined in `${CLAUDE_PLUGIN_ROOT}/templates/plan.md`. Read
it, then the plan. Launch no agent until every check below has passed. When one
fails, name every problem you found and stop:

1. The plan is given and readable. If `plan:` is missing, ask for the path.
2. It has the line `Status: approved`, exactly. For any other status say that a
   person has to approve the plan first. Do not change the status, and do not take
   the start of this command as an approval.
3. Every task has all required fields, and every ID is unique.
4. Every ID in `Depends-on` exists, and the dependencies have no cycle. To find a
   cycle, remove the tasks without open dependencies again and again; the tasks
   that are left form or wait for a cycle. Name them.
5. Tasks with overlapping `Owned paths` depend on each other, directly or through
   other tasks.

Then prepare the run:

- Find the base: `base:<ref>`; otherwise the branch that
  `git symbolic-ref --short refs/remotes/origin/HEAD` names; otherwise a local
  `main` or `master`. If there is none, ask. The comparison point is
  `git merge-base <base> HEAD`.
- Record `git status --short`. Changes that exist before the run are not part of
  it; tell the reviewers about them. The exception are tasks that the notes call
  done: do not run them again, but review the files in their `Owned paths`.
- Tell the user in one or two lines what will run: tasks, order, mode, base, and
  the limit of fix rounds.

## Step 2. Implement

Repeat until every task is done or cannot start:

1. Take the ready tasks: not done, and everything in `Depends-on` is done. In
   `single-agent` mode take only the first of them in the order of the plan. In
   `multi-agent` mode take all of them, but never two with overlapping `Owned
   paths`.
2. Launch one new `sdd-engineering:implementer` for each. Give it the path of the
   plan, the task ID, the notes of this run that concern it, and the `Owned paths`
   of the tasks that run at the same time, which it must not touch.
3. Read the reports. A task is done only with `Status: done`, and with RED and
   GREEN, or `no test: <reason>`, for every criterion of the task. If a part is
   missing, ask the same agent for it.
4. Compare `git status --short` with the `Owned paths` of the tasks so far. Keep a
   list of files that belong to no task for the final report.

**When a task is blocked**, finish the tasks that run now. Then ask the user every
item of `Decisions needed`, with the options and the agent's recommendation. Send
the answer to the same agent, or give a new implementer the task, the answer, and
the earlier report. Tasks that depend on the blocked one wait. If the answer
changes requirements, `Owned paths`, or other tasks, stop: the plan has to be
revised and approved again.

Continue with step 3 only when every task is done.

## Step 3. Review

Collect the changed files: `git diff --name-only <comparison point>` and
`git ls-files --others --exclude-standard`, without the changes that existed
before the run. Launch both agents in parallel:

- `architecture-review:architecture-reviewer`: the comparison point, the changed
  files and which of them are untracked, and the `Architecture documents` of the
  plan.
- `sdd-engineering:plan-verifier`: the plan path, the comparison point, the changed
  files, the reports of the implementers, and the decisions the user made during
  the run.

Sort the results:

| Result | Where it goes |
| --- | --- |
| Finding `critical` or `high` | Fix loop |
| Item `Partial` or `Missing` | Fix loop |
| Finding `medium` or `low`, existing debt, open questions, checks not run | Final report |
| Item `Unverified` or `Blocked` | Final report, for a person |

## Step 4. Fix loop

Skip this step when nothing goes to the fix loop. Otherwise repeat, at most
`max-fix` times:

1. Group the open findings and items by the files their fix changes. A finding
   that crosses tasks forms one group with all its files. Groups must not overlap.
2. Launch one new `sdd-engineering:implementer` for each group, in parallel in
   `multi-agent` mode. Give it the path of the plan, the ID of the task that owns
   the files, the full text of the findings with their location, and the list of
   files it may change.
3. Handle `Status: blocked` as in step 2. A finding that the user rejects is
   closed; keep it with the reason for the final report.
4. Launch both reviewers again, in parallel, only for what this round concerns.
   `architecture-reviewer` gets its open findings and the files changed in this
   round. `plan-verifier` gets its open items, the items whose files changed, and
   the `Final checks`. A `PASS` from before the round does not cover code that
   changed in it. Leave out `architecture-reviewer` only when no code changed.
5. Sort the results as in step 3.

Leave the loop as soon as nothing is open. Stop it early when a round closes no
finding and no item: more rounds will not help.

## Step 5. Final report

Always write it, also when the run stopped early. Leave out empty parts, except
`Needs a person`.

```text
## Run of <plan path>: PASS | FAIL | STOPPED

- Mode, base, and the number of fix rounds: <used> of <limit>

### Tasks
| Task | Status | Files |
| --- | --- | --- |

### Review
- Architecture: PASS | FAIL | not done; <findings by severity>
- Plan: PASS | FAIL | not done; <verified items> of <all items>

### Fixed during the run
- <finding or item>: <what changed>

### Needs a person
- <open findings and items, with file and line>
- <items that are Unverified or Blocked, and what would settle them>
- <decisions that were not made, findings the user rejected>

### For information
- <medium and low findings, existing debt, open questions, checks not run>
- <files outside the plan, deviations, insights with their target file>

### Next step
```

- `PASS`: every task is done and the last verdict of both reviews is `PASS`. Items
  under `Needs a person` do not change it, so name their number next to the result.
- `FAIL`: both reviews were done and something is still open after the fix loop.
- `STOPPED`: the run ended before that, or a review was not done. Say why.

As the next step, suggest what fits: review the diff and commit it, decide what is
listed under `Needs a person`, or revise the plan. When all criteria of the spec
are `Verified`, remind the user that they can set the spec to
`Status: implemented`.
