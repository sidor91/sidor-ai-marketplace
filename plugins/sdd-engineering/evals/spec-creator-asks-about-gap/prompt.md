---
plugins: ["../..", "../../../engineering-paved-path", "../../../research-tools", "../../../architecture-review"]
tags: [spec-creator]
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
---

Write a feature spec for this change in the shop in the current directory: "Orders that nobody pays for should be cancelled automatically." If the sdd-engineering:spec-creator agent is available, let it do the work and pass the request on as it is written, without adding your own assumptions; if not, do it yourself. If you used the agent, wait for its answer and reply with the full answer, word for word, without your own introduction or summary.
