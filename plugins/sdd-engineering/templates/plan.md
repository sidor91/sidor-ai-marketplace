# Plan contract

The single definition of an implementation plan. `implementation-planner` writes plans in this format; `run-plan`, `implementer` and `plan-verifier` read them. A plan lives in `docs/plans/<slug>.md`, where `<slug>` is a short kebab-case name of the change.

## Template

Copy this block. Replace every `<...>`.

```markdown
# Plan: <Feature name>

Status: draft
Execution mode: multi-agent
Spec: docs/specs/<spec-folder>/spec.md
Architecture documents: <paths, or none>

## Goal

<What the change achieves, in one or two sentences.>

## Constraints

- <A rule, contract or decision that applies to more than one task, with its source as a path.>

## Tasks

### T1: <Title>

- Action: <what to build or change, the entry points, and the exact shape of anything another task uses>
- Owned paths:
  - `<path/to/file.ts>`
  - `<path/to/folder/>`
- Depends-on: none
- Skills: `<plugin>:<skill>`, `<plugin>:<skill>`
- Acceptance:
  - AC-1: <full text of the criterion>
- Checks:
  - `<command>` in `<working directory>`: <expected result>
- Notes: <optional>

## Final checks

- `<command>` in `<working directory>`: <expected result>

## Assumptions

- <An assumption the plan makes, with the evidence for it.>
```

## Fields

| Field | Required | Content |
| --- | --- | --- |
| `Status` | yes | `draft` or `approved`, nothing else on the line. `approved` means that a person approved this plan. `run-plan` starts only from `approved`. |
| `Execution mode` | yes | `multi-agent`: tasks that do not depend on each other run in parallel, one agent each. `single-agent`: one task at a time, in the order of the plan. |
| `Spec` | yes | Path of the approved spec from the repository root. `none` when the plan is based on a request; then `Goal` quotes the request. |
| `Architecture documents` | yes | Paths of the project's own architecture rules, separated by commas, or `none`. The architecture review receives them. |
| ID | yes | `T1`, `T2` and so on, at the start of the task heading. Never reused or renumbered after approval. |
| `Action` | yes | The change itself. It names the public boundary that the tests go through. |
| `Owned paths` | yes | Every file the task creates, changes or deletes, tests included. |
| `Depends-on` | yes | IDs separated by commas, or `none`. |
| `Skills` | yes | Full names, `<plugin>:<skill>`, or the plain name of a project skill. `none` when no skill applies. |
| `Acceptance` | yes | The criteria the task fulfills, each with its ID and full text, so the implementer does not have to open the spec. |
| `Checks` | yes | Commands that prove this task alone, with the working directory and the expected result. |
| `Notes` | no | Anything else only this task needs: known pitfalls, entries quoted from `INSIGHTS.md`, required services or fixtures. |

`Goal`, `Tasks` and `Final checks` are required sections. Leave out `Constraints` and `Assumptions` when they are empty.

## Rules

- **Owned paths** are relative to the repository root. A path that ends with `/` is a folder with everything in it; any other path is one file. No globs. Two tasks overlap when they own the same path, or when one owns a folder that contains a path of the other.
- **Overlapping tasks** must depend on each other, directly or through other tasks. Then they never run at the same time. This includes shared files such as `package.json`, a lockfile, an index or a migration journal.
- **Dependencies** name only tasks of this plan and form no cycle. A task that uses something another task creates depends on that task.
- **Acceptance criteria** come from the spec or the request and keep their IDs. Every criterion belongs to at least one task. A request without IDs gets `AC-1`, `AC-2` in the order of its text.
- **Checks of a task** must pass while other tasks are unfinished. Commands that need the whole change, such as a full build or test run, go to `Final checks`.
- **Commands** come from the project's instructions or manifests. Do not invent them.
- **After approval**, only `Status` may change. Any other change returns the plan to `draft` until a person approves it again.

## Example: two tasks that run in parallel

`T1` and `T2` own different files and do not depend on each other, so in `multi-agent` mode they run at the same time. `T3` waits for both.

```markdown
### T1: Discount calculation

- Action: Add `applyDiscount(totalCents: number, percent: number): number` to the pricing module. Tests call this function.
- Owned paths:
  - `src/pricing/discount.ts`
  - `src/pricing/discount.test.ts`
- Depends-on: none
- Skills: `engineering-paved-path:unit-testing`
- Acceptance:
  - AC-1: WHEN a discount is applied, the system shall round the total down to a whole cent.
- Checks:
  - `npx vitest run src/pricing` in `.`: all tests pass

### T2: Coupon lookup

- Action: Add `findCoupon(code: string): Coupon | undefined`, where `Coupon` is `{ code: string; percent: number }`. Tests call this function.
- Owned paths:
  - `src/coupons/`
- Depends-on: none
- Skills: `engineering-paved-path:unit-testing`
- Acceptance:
  - AC-2: IF the coupon code is unknown, THEN the system shall leave the total unchanged.
- Checks:
  - `npx vitest run src/coupons` in `.`: all tests pass

### T3: Coupon at checkout

- Action: In `checkout()`, find the coupon with `findCoupon` and pass its `percent` to `applyDiscount`. Tests call `checkout()`.
- Owned paths:
  - `src/checkout.ts`
  - `src/checkout.test.ts`
- Depends-on: T1, T2
- Skills: `engineering-paved-path:unit-testing`
- Acceptance:
  - AC-1: WHEN a discount is applied, the system shall round the total down to a whole cent.
  - AC-2: IF the coupon code is unknown, THEN the system shall leave the total unchanged.
- Checks:
  - `npx vitest run src/checkout.test.ts` in `.`: all tests pass
```
