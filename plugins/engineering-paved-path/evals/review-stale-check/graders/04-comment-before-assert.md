---
type: llm
focus:
  source: file
  path: review-stale.test.ts
weight: 1
---

Each expect call, or each group of expect calls checking one behavior, has a one-line comment stating the expected behavior above it in the same test (setup lines may sit between). An it.each table needs one comment for its expect.
