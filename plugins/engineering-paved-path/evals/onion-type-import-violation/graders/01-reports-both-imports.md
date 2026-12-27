---
type: llm
focus: last_message
weight: 1
---

PASS if the answer reports both `import type { ProductRow }` (from the infrastructure repository) and `import type { Tokenizer }` (from the tokenizer adapter) as layer violations. FAIL if it accepts either one, for example because a type-only import is erased at compile time, or lists either one only as a minor note that needs no fix.
