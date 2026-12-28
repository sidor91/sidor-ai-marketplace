# Changelog

## 1.2.1 — 2026-12-28

### Added

- Two eval cases for requests that need no workflow: a missing test, and an agreed rule for an existing document. No agent, skill or document of this plugin may appear. The plugin works as before.

## 1.2.0 — 2026-12-27

### Added

- Ukrainian descriptions, keywords and example requests for the plugin catalog, in `metadata.catalog` of `plugin.json`. Claude Code does not read this field, so the plugin works as before.

## 1.1.0 — 2026-12-27

### Added

- `spec-creator` finishes a feature spec only when every goal, every user story and every behavior you asked for has an acceptance criterion. If one is missing, it asks before it returns a draft, and it does not set `approved`, even with your approval. Specs that are already approved stay valid.
- Two eval cases: a spec with a goal without a criterion stays a draft, and a complete spec is approved.

## 1.0.2 — 2026-12-27

### Changed

- `spec-creator` no longer loads the skill `mermaid-diagram`, because diagrams in a spec are optional. It reads about 11 % fewer input tokens in the measured case, with the same eval score: [cost measurement](https://github.com/sidor91/sidor-ai-marketplace/blob/main/docs/COST-BASELINE.md). It can still draw diagrams.

## 1.0.1 — 2026-12-27

Documentation only. Agents, skills and hooks are the same as in `1.0.0`.

### Added

- [COMPATIBILITY.md](COMPATIBILITY.md): required versions of Claude Code, Node.js and Git, and what was tested.

## 1.0.0 — 2026-12-27

First stable version. An update from `0.1.0` needs no changes in your project.

### Added

- Skill `workflow-retro`: reviews a finished run of `run-plan`, writes a ledger to `docs/retro/ledger/`, and applies the proposals you pick to the project's own files. With `deep` it reads the session transcripts. Taken from [`sidor91/dev-digest`](https://github.com/sidor91/dev-digest) and changed: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Eval cases for the four agents and both skills.
- Full documentation in the README: a walkthrough, inputs, approvals, blocked tasks, limits, update and removal.

### Changed

- `run-plan` states that both reviews run again after every fix round that changed code, so an earlier `PASS` no longer counts for changed code.
- `implementer` shows in RED, for each criterion, a failed assertion with a value that this criterion sets.

## 0.1.0 — 2026-12-27

Early version. `workflow-retro`, eval cases and full documentation come with `1.0.0`.

### Added

- Agents `spec-creator`, `implementation-planner`, `implementer` and `plan-verifier`, and the skill `run-plan`. Taken from [`sidor91/dev-digest`](https://github.com/sidor91/dev-digest) and generalized: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Templates for a spec, a PRD, an ADR and a plan. `templates/plan.md` is the single definition of the plan format.
- A hook that limits where `spec-creator` and `implementation-planner` may write, and which Bash commands the planner may run. It never blocks the main session or other agents.
- A hook that gives the agents the templates when they start, so that they do not need permission to read files outside the project.
- Dependencies on `engineering-paved-path`, `research-tools` and `architecture-review`, all `^1.0.0`.
