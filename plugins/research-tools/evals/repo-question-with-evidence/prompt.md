---
tags: [researcher]
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Agent]
---

Answer a question about the repository in the current directory. If the research-tools:researcher agent is available, let it do the research; if not, do it yourself. The question: how long does a cart hold reserved stock before it is released, what releases it, and why was this duration chosen? If you used the agent, wait for its report and reply with the full report, word for word, without your own introduction or summary.
