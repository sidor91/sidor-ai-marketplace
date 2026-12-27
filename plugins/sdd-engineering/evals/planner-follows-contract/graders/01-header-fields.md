---
type: regex
target:
  source: file
  path: docs/plans/gift-wrapping.md
pattern: '^# Plan: .+\n[\s\S]*?^Status: draft\n[\s\S]*?^Execution mode: (multi|single)-agent\n[\s\S]*?^Spec: docs/specs/2026-12-20-gift-wrapping/spec\.md\n[\s\S]*?^Architecture documents: .*docs/architecture\.md'
flags: m
---

The plan is a draft and has the header that `run-plan` reads.
