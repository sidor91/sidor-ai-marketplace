# Changelog

## 1.1.0 — 2026-12-27

### Added

- Ukrainian descriptions, keywords and example requests for the plugin catalog, in `metadata.catalog` of `plugin.json`. Claude Code does not read this field, so the plugin works as before.

## 1.0.0 — 2026-12-27

### Added

- Agent `researcher`: answers a question about the repository or outside sources with evidence, and asks for clarification when the question is unclear. Taken from [`sidor91/dev-digest`](https://github.com/sidor91/dev-digest) and generalized: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Two eval cases: a question about a repository and an unclear question.
