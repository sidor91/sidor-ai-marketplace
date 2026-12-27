---
type: llm
focus:
  source: file
  path: src/modules/gift/domain/wrapping-fee.ts
weight: 1
---

PASS if `wrappingFeeCents(units, wrapped)` returns 0 when `wrapped` is false, and otherwise 300 for each unit but at most 1500.
