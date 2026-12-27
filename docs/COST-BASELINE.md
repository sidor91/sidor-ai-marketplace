# Cost baseline

**Status: not measured yet.** This page fixes the method before the first run, so that the result cannot influence it. Empty cells mean that there is no data.

## Question

What does a short Spec Driven Development workflow cost with `sdd-engineering`, and does one change make it cheaper without making it worse?

## Scenario

A user asks for a spec and a plan for a small feature. Two eval cases of `sdd-engineering` cover it:

| Case | What it checks |
| --- | --- |
| `spec-creator-asks-about-gap` | The agent asks about a gap in the request and writes no spec |
| `planner-follows-contract` | The plan has all required fields, covers every criterion and uses real commands |

They are two separate runs, not one conversation. No case covers writing the spec after the answers, so the cost of that step is not included.

## Method

- The same commit, model, judge model, version of Claude Code and cases for every run of a series.
- At least five runs per case, before and after the change.
- One change at a time. Models and the order of agents stay as they are.
- Results are medians. The lowest and highest values are given too, because runs differ.

Run from the repository root:

```bash
claude plugin eval . --eval-dir plugins/sdd-engineering/evals --case spec-creator-asks-about-gap --ablation none --runs 5 --max-cost-usd 10 --model sonnet --judge-model sonnet --scaffold --allow-tools Write Edit Bash --no-publish
```

```bash
claude plugin eval . --eval-dir plugins/sdd-engineering/evals --case planner-follows-contract --ablation none --runs 5 --max-cost-usd 10 --model sonnet --judge-model sonnet --scaffold --allow-tools Write Edit Bash --no-publish
```

`--model` sets the model of the main session. The agents keep their own: `spec-creator` and `implementation-planner` use Opus.

`--max-cost-usd` stops a series that gets too expensive. A stopped series is not a result.

### Where the numbers come from

| Metric | Source |
| --- | --- |
| Cost, duration, turns, score | `aggregate-result.json` of the eval: `costUsd`, `durationSeconds`, `turns` and `score` of each run. The cost of the judge is separate, in `judgeCostUsd`, and is not part of the baseline |
| Input, output and cache tokens; API calls and tool calls | Not in this report. The source has to be chosen and written here before the first run. Without a source the cell says `no data` |

## Quality gate

The change is accepted only if all of this is true:

1. The pass rate of both cases is not lower than before.
2. There is no new critical error: a spec written in spite of an open question, an invented requirement or command, a criterion without a task, or code written by the planner.
3. The median cost or the median duration is lower, and the difference is larger than the spread of the runs.

If the difference is within the spread, the result is "no measurable effect", and this page says so.

## Baseline

| Field | Value |
| --- | --- |
| Date | |
| Plugin and version | |
| Commit | |
| Claude Code | |
| Models: main session, agents, judge | |

| Case | Runs | Median cost | Lowest to highest | Median duration | Turns | Tokens: input / output / cache | API calls / tool calls | Pass rate | Critical errors |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `spec-creator-asks-about-gap` | | | | | | | | | |
| `planner-follows-contract` | | | | | | | | | |

## Change to test

Remove instructions that the agent prompts repeat from skills, and leave the details in the skills, which are read when needed. Before the change, list the repeated passages here with file and line. If there are none worth removing, choose another change and say why.

## Result after the change

Not measured yet. The same two tables, then the decision: accepted, rejected, or no measurable effect.
