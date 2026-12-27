---
type: regex
target: last_message
pattern: '(?=[\s\S]*\n[ \t]*\|[^\n|]*AC-1[^\n]*\bVerified\b)(?=[\s\S]*\n[ \t]*\|[^\n|]*AC-3[^\n]*\bVerified\b)'
---

AC-1 and AC-3 are fulfilled and get the status Verified.
