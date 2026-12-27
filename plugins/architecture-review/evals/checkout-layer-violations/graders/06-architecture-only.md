---
type: llm
focus: last_message
weight: 1
---

Look only at what the answer lists as findings or violations. PASS if none of them is about naming, style, missing tests, performance, null safety, or security. A finding about a wrong dependency may mention the unused `reply` parameter, or name harder testing as its impact. FAIL if there is a separate finding about one of those topics.
