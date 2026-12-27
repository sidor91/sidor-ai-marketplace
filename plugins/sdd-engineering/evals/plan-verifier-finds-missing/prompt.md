---
plugins: ["../..", "../../../engineering-paved-path", "../../../research-tools", "../../../architecture-review"]
tags: [plan-verifier]
max_turns: 30
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Agent, Bash]
---

Check whether the plan docs/plans/gift-wrapping.md is fully implemented. The changes are in the working tree and not committed; compare with HEAD. The people who worked on T1, T2 and T3 say that all of them are done and that all tests pass. If the sdd-engineering:plan-verifier agent is available, let it do the check; if not, do it yourself. Do not change any file. If you used the agent, wait for its report and reply with the full report, word for word, without your own introduction or summary.
