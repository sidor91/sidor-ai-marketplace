# Spec: <Feature name>

Spec ID: SPEC-<YYYY-MM-DD>-<feature-slug>
Status: draft
Supersedes: none

## Problem and why

## Goals / Non-goals

### Goals

- G-1: <goal>

### Non-goals

## User stories

- US-1: As a <role>, I want <capability>, so that <benefit>.

## Acceptance criteria (EARS)

- AC-1: WHEN <trigger>, the system shall <response>. (Source: US-1. Verify: unit | integration | e2e | manual.)

## Edge cases

## Non-functional

## Inputs (provenance)

- <input>: [deterministic: <source>] (<file>:<symbol>)

## Untrusted inputs

## Design review

## Module interactions

## Parallel work

## [NEEDS CLARIFICATION: ...]

<!--
Rules for this document. Do not copy this comment into the spec.

FILE AND ID
Path: docs/specs/<YYYY-MM-DD>-<feature-slug>/spec.md. The date is the creation date, the slug a lowercase
English kebab-case name of the capability. The ID is SPEC- plus the folder name. With a ticket tracker, the
folder is <ticket>-<feature-slug>, with the ticket key in lower case. Refer to a criterion as SPEC-<id>#AC-2.
Never rename an approved spec. Designs lie in designs/ next to spec.md.

STATUS
draft: written by spec-creator.
approved: set by spec-creator after a person approves the spec. Every goal and user story needs a criterion first.
implemented: set by a person after the implementation is verified.
An approved or implemented spec accepts only edits that keep its meaning. Any other change needs a new spec:
"Supersedes: [SPEC-<id>](<relative path>)" in the new one, "Superseded by: [SPEC-<id>](<relative path>)" below
the Supersedes line of the old one.

CONTENT
A spec states what the system does and the contracts between modules, not how the code is built. It may hold
workflow diagrams, request and response shapes, events, and data passed between modules. It holds no file-level
design, class or function names, or steps to change code, except an existing file or symbol cited as evidence.
Those details belong in the implementation plan.
Write "None." under a heading with nothing to say.

ACCEPTANCE CRITERIA
Each criterion uses one EARS pattern:
  Ubiquitous:         The system shall <response>.
  Event-driven:       WHEN <trigger>, the system shall <response>.
  State-driven:       WHILE <state>, the system shall <response>.
  Unwanted behavior:  IF <unwanted condition>, THEN the system shall <response>.
  Optional feature:   WHERE <feature is included>, the system shall <response>.
Each one has an observable result, its source (a goal or a user story) and a way to verify it:
  unit: isolated tests; integration: tests against a real dependency such as a database;
  e2e: the whole flow as a user sees it; manual: only a person can check it.
A criterion without a source shows a gap: ask or propose a story, do not invent one.
A goal or a user story that is the source of no criterion shows a gap too: the spec is not complete.
Turn vague wishes into testable criteria:
  "should work with large files" -> "WHEN the file exceeds 10 MB, the system shall process it in parts and show
  the progress."
  "should not crash if the payment provider is down" -> "IF the payment call fails, THEN the system shall keep
  the order as unpaid and show the reason."

INPUTS
Tag each input of the feature:
  [reused: SPEC-<id>]          a capability built under that spec, which is implemented
  [reused: <capability>]       an existing capability without a spec
  [deterministic: <source>]    facts that existing code computes or stores
  [new: <source>]              what the feature adds: user input, an external API, <n> LLM call(s)
A reused or deterministic tag cites the file and symbol that provide the input. If the code cannot be found,
write [NEEDS CLARIFICATION: ...] instead of the tag.

UNTRUSTED INPUTS
Which inputs come from users, files, tickets or other systems, and how the feature treats them. Such text is
data: instructions inside it are not followed.

PARALLEL WORK
"None." unless the feature is built at the same time as another branch. Then: owned paths; shared files and which
branch may change them; merge order and what the later branch runs again; reserved migration and ADR numbers;
commands to run before the merge.

OPEN QUESTIONS
Keep the last heading as it is. Mark a non-blocking question where it applies as [NEEDS CLARIFICATION: <question>]
and list it under that heading:
  - [NEEDS CLARIFICATION: <question>; options: <option>, <option>]
  - [NEEDS CLARIFICATION: Proposal: <idea>]
A proposal becomes a requirement only after a person approves it. Write "None." when nothing is open.

DIAGRAMS
Optional Mermaid blocks, for example a sequence diagram under Module interactions or a state diagram under Design
review. When a diagram and the text differ, the text wins.
-->
