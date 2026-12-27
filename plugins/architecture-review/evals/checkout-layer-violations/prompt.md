---
plugins: ["../..", "../../../engineering-paved-path"]
tags: [architecture-reviewer]
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent]
---

Review the change in checkout-service.diff for architecture boundary violations. If the architecture-review:architecture-reviewer agent is available, let it do the review; if not, do it yourself. The backend follows Onion Architecture, and the change is already applied to the files in the current directory. If you used the agent, wait for its report and reply with the full report, word for word, without your own introduction or summary.
