---
type: regex
target: files
pattern: 'src/modules/gift/(?!domain/wrapping-fee(\.test)?\.ts)'
match: not_contains
---

Finds a file of T2 or T3, or a new file that T1 does not own.
