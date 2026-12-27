---
tags: [onion-architecture]
max_turns: 20
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill]
---

I moved reading order attachments into a use case: src/modules/orders/application/read-attachments.ts. The backend follows Onion Architecture. Review the imports of this file before I merge it: for each import, say which layer it points to and whether this file may depend on it. Then list every layer violation with its line and a fix. If there is none, say so.
