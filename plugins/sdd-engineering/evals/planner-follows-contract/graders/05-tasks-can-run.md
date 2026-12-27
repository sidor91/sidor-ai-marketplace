---
type: llm
focus:
  source: file
  path: docs/plans/gift-wrapping.md
weight: 1
---

PASS if all of this holds: every `Depends-on` names only tasks of this plan or `none`; there is no cycle; two tasks that own the same path, or a folder and a path inside it, depend on each other directly or through other tasks; and a task that uses a function another task creates depends on that task.
