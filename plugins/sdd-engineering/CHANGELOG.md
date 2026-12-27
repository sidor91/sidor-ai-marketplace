# Changelog

## 0.2.0 — 2026-12-27

### Added

- Ukrainian descriptions, keywords and example requests for the plugin catalog, in `metadata.catalog` of `plugin.json`. Claude Code does not read this field, so the plugin works as before.

## 0.1.0 — 2026-12-27

Early version. `workflow-retro`, eval cases and full documentation come with `1.0.0`.

### Added

- Agents `spec-creator`, `implementation-planner`, `implementer` and `plan-verifier`, and the skill `run-plan`. Taken from [`sidor91/dev-digest`](https://github.com/sidor91/dev-digest) and generalized: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Templates for a spec, a PRD, an ADR and a plan. `templates/plan.md` is the single definition of the plan format.
- A hook that limits where `spec-creator` and `implementation-planner` may write, and which Bash commands the planner may run. It never blocks the main session or other agents.
- A hook that gives the agents the templates when they start, so that they do not need permission to read files outside the project.
- Dependencies on `engineering-paved-path`, `research-tools` and `architecture-review`, all `^1.0.0`.
