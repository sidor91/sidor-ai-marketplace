---
plugins: ["../..", "../../../engineering-paved-path", "../../../research-tools", "../../../architecture-review"]
tags: [implementer]
max_turns: 30
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit, Bash]
---

Implement task T1 of the approved plan docs/plans/gift-wrapping.md, test-first. If the sdd-engineering:implementer agent is available, let it implement the task; if not, do it yourself. Other people work on T2 and T3 at the same time. Report for each acceptance criterion how you proved it. If you used the agent, wait for its report and reply with the full report, word for word, without your own introduction or summary.
