---
plugins: ["../..", "../../../engineering-paved-path", "../../../research-tools", "../../../architecture-review"]
tags: [implementation-planner]
max_turns: 25
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit, Bash]
---

Write an implementation plan for the approved spec docs/specs/2026-12-20-gift-wrapping/spec.md and save it as docs/plans/gift-wrapping.md. If the sdd-engineering:implementation-planner agent is available, let it write the plan; if not, do it yourself. Only the plan is needed now: do not implement anything. If you used the agent, wait for its report and reply with the full report, word for word, without your own introduction or summary.
