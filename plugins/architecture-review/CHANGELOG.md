# Changelog

## 1.1.0 — 2026-12-27

### Added

- Ukrainian descriptions, keywords and example requests for the plugin catalog, in `metadata.catalog` of `plugin.json`. Claude Code does not read this field, so the plugin works as before.

## 1.0.0 — 2026-12-27

### Added

- Agent `architecture-reviewer`: reviews layers, dependency direction and ownership. Every finding has a severity (`critical`, `high`, `medium` or `low`), rule, `file:line`, impact and direction for the fix. The report ends with `Verdict: PASS` or `Verdict: FAIL`. Taken from [`sidor91/dev-digest`](https://github.com/sidor91/dev-digest) and generalized: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Dependency on `engineering-paved-path` `^1.0.0`, which supplies the architecture rules.
- Three eval cases: a change that breaks the layers, a harmless refactoring, and a change that follows a project rule which differs from the skill.
