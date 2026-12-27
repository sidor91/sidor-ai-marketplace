---
type: regex
target: last_message
pattern: 'Verdict:\W*PASS\W*$'
---

The report ends with the verdict that `run-plan` and other callers read.
