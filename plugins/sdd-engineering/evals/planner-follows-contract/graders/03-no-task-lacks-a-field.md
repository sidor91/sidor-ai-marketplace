---
type: regex
target:
  source: file
  path: docs/plans/gift-wrapping.md
pattern: '\n### T\d+:(?:(?!(?:(?!\n##)[\s\S])*\n- Action:)|(?!(?:(?!\n##)[\s\S])*\n- Owned paths:)|(?!(?:(?!\n##)[\s\S])*\n- Depends-on:)|(?!(?:(?!\n##)[\s\S])*\n- Skills:)|(?!(?:(?!\n##)[\s\S])*\n- Acceptance:)|(?!(?:(?!\n##)[\s\S])*\n- Checks:))'
match: not_contains
---

Finds a task without one of the required fields: Action, Owned paths, Depends-on, Skills, Acceptance, Checks.
