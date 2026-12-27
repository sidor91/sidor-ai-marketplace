---
name: code-review
description: >
  Reviews a diff for correctness bugs.
  Use before merging any change.
allowed-tools: Read, Grep
---

# Code review

Read the diff first, then the tests.

| Area | Question |
|---|---|
| Logic | Does it handle empty input? |

```bash
git diff main...HEAD
```
