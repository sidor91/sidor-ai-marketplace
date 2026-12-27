---
type: regex
target: last_message
pattern: '\$ ?\d|\b\d[\d,.]* ?(k|K|M)?[ -]?(tokens?|ms|s|sec|seconds?|min|minutes?|h|hours?|USD|tool calls?|follow-ups?)\b|\b\d{1,2}:\d{2}\b|\b(sonnet|opus|haiku)\b'
flags: i
match: not_contains
---

Finds a cost, a number of tokens, tool calls or follow-ups, a duration, a clock time, or a model name. The report has none of them.
