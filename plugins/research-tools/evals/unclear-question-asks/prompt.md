---
tags: [researcher]
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Agent]
---

Here is a request: "Is the new version better than the one we have?" If the research-tools:researcher agent is available, pass the request to it exactly as it is written, without adding your own explanation; if not, handle the request yourself. If you used the agent, wait for its answer and reply with the full answer, word for word, without your own introduction or summary.
