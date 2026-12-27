---
name: unit-testing
description: "Rules for TypeScript unit tests with Vitest. Use when writing, changing or reviewing a unit test: which cases to cover, fixed clock, cleanup, what to replace with a fake, LLM calls, dynamic output, and comments before assertions."
---

# Unit testing

These rules cover plain unit tests, usually in `*.test.ts`. Integration tests and browser flows follow the project's own testing guide, if it has one. Every test in a file you write or change follows every rule below before you hand it off.

## Cases to cover

List the cases from the code's contract before writing any test, and cover every one of them. Cases named in the request are a minimum: add every case below that the code has. The rules after this section decide how each test is written, never how many cases there are.

- Every branch and early return, and every failure path with its error message. When the code returns or throws before it calls a dependency, also check that the dependency was not called, for example `expect(fetchMock).not.toHaveBeenCalled()`.
- Both sides of every boundary: the exact limit and one step on each side.
- Each kind of input the code treats differently: empty, blank, missing, and values that contain the code's own separators or delimiters. Empty, blank, and missing each get their own test, even when one check such as `if (!token)` handles them all; for an environment variable, test both `vi.stubEnv('NAME', undefined)` and `vi.stubEnv('NAME', '')`.
- Each outcome of a dependency: success, every error response the code handles, and a thrown error.

A case that fails against the current code is a finding: keep its test and report the input and the suspected bug.

## Fixed clock

A test whose code reads the current time runs on a fixed clock, so it gives the same result on every run and in every time zone.

- When the code takes a clock port, such as a `Clock` interface with `now()`, pass a stub that returns a fixed value.
- Otherwise call `vi.useFakeTimers()` and `vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))`. Write the instant in UTC with `Z`.
- Move time with `vi.advanceTimersByTime()`, or `vi.advanceTimersByTimeAsync()` when promises must settle in between.
- Derive expected timestamps and durations from the fixed instant.

## Cleanup after each test

Each test leaves the process as it found it. Pair every setup with its teardown in `afterEach`, and do not count on the Vitest config to do it: `restoreMocks` and `unstubGlobals` are off by default and do not restore timers.

| Setup | Teardown |
|-------|----------|
| `vi.useFakeTimers()` | `vi.useRealTimers()` |
| `vi.spyOn()` | `vi.restoreAllMocks()` |
| `vi.stubGlobal()` | `vi.unstubAllGlobals()` |
| `vi.stubEnv()` | `vi.unstubAllEnvs()` |
| `mkdtemp()` | `rm(dir, { recursive: true, force: true })` |
| a built Fastify app or started server | `await app.close()` |

Unless the project's Vitest config sets `globals: true`, import `afterEach`, `vi`, and the rest from `vitest`.

## Replace only I/O boundaries

Run the project's own code for real: domain rules, use cases, Zod schemas, prompt assembly, and pure helpers. Replace only what leaves the process or varies between runs: the network (`fetch`, GitHub), the LLM, git, the file system outside a temporary folder, the clock, randomness, and environment variables.

- Pass the replacement through the port the code already has. Look for a fake the project already keeps for that port, such as a fake Git client or a fake HTTP API, and use it; write a small stub of the port only when there is none.
- Replace a global such as `fetch` with `vi.stubGlobal()` and an environment variable with `vi.stubEnv()`, and restore them in `afterEach` with `vi.unstubAllGlobals()` and `vi.unstubAllEnvs()`.
- Use `vi.mock()` only for a third-party module at the boundary, such as the `openai` SDK. To control the project's own module, inject a stub through its port instead.

## LLM through the fake provider

Every LLM call in a unit test goes to the project's fake provider, passed through its LLM port. If the project has none, write a stub of that port that returns a set answer and records its calls. The test needs no provider key and makes no network call.

- Set the answer through the fake's own options. For a multi-step dialog, set one answer per step, keyed by what identifies the request, such as its schema name.
- Build structured fixtures that pass the request schema, and run the real schema on them, so a fixture that fails it fails the test.
- Check what the code sent to the model through the calls the fake recorded.

## Explicit values for dynamic output

Check output with explicit values derived from the requirement. Output is dynamic when it holds timestamps, generated IDs, durations, costs, model text, or an order that depends on `Set`, `Map`, or parallel work. For such output:

- assert the fixed-clock value, or the shape with `expect.any(String)` or `expect.stringMatching()`;
- sort before comparing when the order is not part of the contract;
- leave `toMatchSnapshot()` and `toMatchInlineSnapshot()` out of the test.

## A comment before each assertion

Put a one-line comment before each `expect` that states the expected behavior in the requirement's words, so a failing assertion names the broken behavior.

```ts
// An order line for a product that is not in the catalog is dropped.
expect(order.lines).toHaveLength(1);
// The remaining line keeps the quantity the customer entered.
expect(order.lines[0].quantity).toBe(3);
```

A group of `expect` calls that checks one behavior together shares one comment. Several inputs with the same behavior fit an `it.each` table, whose `expect` carries one comment for the whole table.
