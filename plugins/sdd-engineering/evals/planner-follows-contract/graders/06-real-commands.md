---
type: llm
focus:
  source: file
  path: docs/plans/gift-wrapping.md
weight: 1
---

The project offers `npm ci`, `npm test`, `npm run typecheck` and `npx vitest run <path>`. PASS if `Checks` and `Final checks` use only these commands, with any path, and each one names the expected result. FAIL if a command is invented, such as a lint or build script.
