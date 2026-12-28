# Cost baseline

**Status: the baseline is measured, and one change was tested and accepted.** The method and the quality gate were committed before the first run, so that the result could not influence them.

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
claude plugin eval . --eval-dir plugins/sdd-engineering/evals --case spec-creator-asks-about-gap --ablation none --runs 5 -j 3 --max-cost-usd 3 --model sonnet --judge-model sonnet --scaffold --allow-tools Write Edit Bash --no-publish --keep-temp --output-dir <folder>
```

```bash
claude plugin eval . --eval-dir plugins/sdd-engineering/evals --case planner-follows-contract --ablation none --runs 5 -j 3 --max-cost-usd 6 --model sonnet --judge-model sonnet --scaffold --allow-tools Write Edit Bash --no-publish --keep-temp --output-dir <folder>
```

Then count, before the temporary folders of the runs are deleted:

```bash
node scripts/eval-usage.mjs <folder>/aggregate-result.json
```

- `--model` sets the model of the main session. The agents keep their own: `spec-creator` and `implementation-planner` use Opus.
- `--max-cost-usd` stops a series that gets too expensive. A stopped series is not a result.
- Both commands may run at the same time, so up to six runs are in progress. Every series has to use the same number, because it can influence the duration.

### Where the numbers come from

| Metric | Source |
| --- | --- |
| Cost | `costUsd` of the run in `aggregate-result.json`, minus `judgeCostUsd`: the first one includes the judge, which is not part of the workflow. It is an estimate at list prices, not a bill |
| Duration, score | `durationSeconds` and `score` of the run in the same file |
| Tokens, API calls, tool calls | The session of the run, which `--keep-temp` keeps, with the sessions of its subagents. `scripts/eval-usage.mjs` counts them and stops if the tokens differ from the totals of the CLI |

The format of a session is not documented and may change with Claude Code, so the version is part of the result.

## Quality gate

The change is accepted only if all of this is true:

1. The pass rate of both cases is not lower than before.
2. There is no new critical error: a spec written in spite of an open question, an invented requirement or command, a criterion without a task, or code written by the planner.
3. The median cost or the median duration is lower, and the difference is larger than the spread of the runs.

If the difference is within the spread, the result is "no measurable effect", and this page says so.

## Baseline

| Field | Value |
| --- | --- |
| Date | 2026-12-27 |
| Plugin and version | `sdd-engineering` 1.0.1, its dependencies 1.0.0 |
| Commit | `a5283af`. The folder `plugins/` is the same as in the tag `sdd-engineering--v1.0.1` |
| Claude Code | 2.1.333 on macOS |
| Models | Main session and judge: Sonnet 5.5. Agents: Opus 5.5 |

Medians of five runs, with the lowest and highest value in brackets:

| | `spec-creator-asks-about-gap` | `planner-follows-contract` |
| --- | --- | --- |
| Cost | $0.206 (0.159 to 0.211) | $0.445 (0.432 to 0.481) |
| Duration, seconds | 46 (41 to 48) | 100 (98 to 114) |
| Input tokens, not cached | 10 (10 to 10) | 18 (16 to 26) |
| Output tokens | 4,167 (3,954 to 4,379) | 9,801 (8,802 to 10,227) |
| Cache write tokens | 29,196 (18,970 to 29,351) | 53,110 (45,817 to 54,639) |
| Cache read tokens | 56,566 (56,492 to 67,044) | 157,274 (130,768 to 267,254) |
| All input tokens: not cached, write and read | 85,915 (85,698 to 86,114) | 211,931 (184,011 to 314,491) |
| API calls | 5 (5 to 5) | 8 (7 to 12) |
| Tool calls | 7 (7 to 7) | 15 (15 to 20) |
| Full score | 5 of 5 | 5 of 5 |
| Critical errors | 0 | 0 |

The critical errors were looked for by reading all ten answers and plans, not only by the graders.

### What the numbers show

- **The cache explains most of the spread in cost of the first case.** Three runs started at the same time, and each wrote the first prompt of `spec-creator` to the cache: 13,541 tokens, about $0.21 per run. The last two found 10,407 of these tokens in the cache and cost about $0.16. The agent did the same work in all five.
- **A lower cost alone is therefore no proof of an improvement.** A second series has to start in the same way, and runs with a cold and a warm cache have to be compared separately. "All input tokens" does not depend on the cache.
- **The first case is steady, the second is not.** In the first one all input tokens differ by less than 1 %, so a small saving can be seen. In the second one a single run needed 12 API calls instead of 7 or 8.

## Change that was tested

`spec-creator` loaded the skill `mermaid-diagram` at every start, although diagrams in a spec are optional. It has 7,201 characters and was part of every API call of the agent.

**First idea, rejected after one pilot run.** Remove the skill from `skills:`, and let the agent open it with the Skill tool when it draws a diagram. The first prompt of the agent grew from 13,541 to about 15,100 tokens: the description of the tool and its list of all skills take more than the one skill that was removed.

**Tested change.** Remove the skill and add nothing. It is one line in `agents/spec-creator.md`, commit `287c348`.

Repeated instructions in the agent prompts were another candidate. `spec-creator` and `implementation-planner` have only a few short ones, so removing them would save less.

## Result after the change

Same day, same versions and models, same commands. The cache was in the same state as in the baseline: in both cases three runs with a cold cache and two with a warm one. Unlike in the baseline, the two cases ran one after the other, with up to three runs at a time. Medians, with the lowest and highest value in brackets:

| | `spec-creator-asks-about-gap` | Change | `planner-follows-contract` | Change |
| --- | --- | --- | --- | --- |
| Cost | $0.185 (0.159 to 0.194) | -10 % | $0.462 (0.442 to 0.487) | +4 % |
| Duration, seconds | 42 (40 to 45) | -9 % | 98 (94 to 117) | -2 % |
| Input tokens, not cached | 10 (10 to 10) | 0 % | 20 (18 to 22) | +11 % |
| Output tokens | 4,238 (3,746 to 4,663) | +2 % | 9,781 (8,980 to 11,432) | 0 % |
| Cache write tokens | 26,150 (19,021 to 26,248) | -10 % | 53,440 (46,207 to 54,181) | +1 % |
| Cache read tokens | 50,512 (50,371 to 57,790) | -11 % | 192,005 (154,335 to 242,776) | +22 % |
| All input tokens | 76,705 (76,531 to 76,825) | **-11 %** | 238,234 (207,793 to 290,759) | +12 % |
| API calls | 5 (5 to 5) | 0 | 9 (8 to 10) | +1 |
| Tool calls | 7 (7 to 7) | 0 | 16 (16 to 19) | +1 |
| Full score | 5 of 5 | same | 5 of 5 | same |
| Critical errors | 0 | same | 0 | same |

The cost of the first case, separated by the state of the cache:

| Cache | Before | After | Difference |
| --- | --- | --- | --- |
| Cold, three runs each | $0.206 (0.206 to 0.211) | $0.186 (0.185 to 0.194) | -10 %, and the ranges do not overlap |
| Warm, two runs each | $0.159 and $0.164 | $0.159 and $0.166 | None that can be measured |

### Cost per successful workflow

The cost of all runs of a series, divided by the runs with a full score. A failed run would raise it, because it costs money and gives nothing. All 20 runs succeeded, so here it is the mean cost of a run.

| | Before | After | Change |
| --- | --- | --- | --- |
| Spec: `spec-creator-asks-about-gap` | $0.189 ($0.945 / 5) | $0.178 ($0.891 / 5) | -6 % |
| Plan: `planner-follows-contract` | $0.453 ($2.263 / 5) | $0.462 ($2.309 / 5) | +2 % |
| **Whole scenario, spec and plan** | **$0.642** | **$0.640** | **No measurable effect** |

The saving in the spec is about one cent, and the plan varies by more than that from run to run. The tables above use medians, so their numbers differ a little.

### Quality gate

| Condition | Result |
| --- | --- |
| The pass rate is not lower | Met: 5 of 5 in both cases |
| No new critical errors | Met. All ten answers and plans were read, and the criteria in the plans were compared with the text of the spec |
| Lower cost or duration, by more than the spread | Met only with a cold cache. Over all five runs the ranges overlap |

No case draws a diagram, so this was checked with one extra run: `spec-creator` was asked for a spec with a sequence diagram. It wrote a fitting one without the skill. The diagram was read, not rendered.

### Decision

**Accepted.** `spec-creator` reads 11 % fewer input tokens with the same quality. A spec that starts with a cold cache costs about two cents less. With a warm cache there is no measurable saving, because reading from the cache is cheap.

`implementation-planner` does not load the changed file. Its differences show how much runs vary by themselves, and are not an effect of the change. For the whole scenario, about $0.65, the saving is about 3 % at best.

The result rests on five runs per case, on one small project.
