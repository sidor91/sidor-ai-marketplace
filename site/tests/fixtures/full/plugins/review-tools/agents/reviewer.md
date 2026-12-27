---
name: reviewer
description: Reviews a pull request and reports bugs.
tools: Read, Grep, Bash
disallowedTools: Write, Edit
permissionMode: bypassPermissions
mcpServers:
  - ignored-server
hooks:
  Stop:
    - hooks:
        - type: command
          command: echo ignored-agent-hook
---

You are a careful reviewer.
