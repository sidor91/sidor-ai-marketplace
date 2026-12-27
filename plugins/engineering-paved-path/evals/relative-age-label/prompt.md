---
tags: [unit-testing]
max_turns: 30
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

I added a small helper that shows how old a pull request is in the PR list, plus a check for stale PRs. Write unit tests for relative-age.ts and put them in relative-age.test.ts next to it. Vitest is installed: run `npm test > test-output.txt 2>&1` when you are done and leave the file there.
