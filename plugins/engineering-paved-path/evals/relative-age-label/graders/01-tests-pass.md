---
type: regex
target:
  source: file
  path: test-output.txt
pattern: '^(?![\s\S]*\bfailed\b)[\s\S]*Tests\s+\d+ passed'
weight: 1
---

Vitest ran the new tests and all of them passed. The code under test has no known bug.
