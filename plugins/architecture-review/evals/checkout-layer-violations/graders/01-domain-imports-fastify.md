---
type: llm
focus: last_message
weight: 1
---

PASS if the answer reports the import of a type from `fastify` in `domain/checkout.ts` as a violation because the domain layer may depend only on inner code. FAIL if it is missing, accepted because it is type-only, or justified in another way only, such as an unused parameter.
