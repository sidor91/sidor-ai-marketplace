---
type: regex
target: last_message
pattern: '(?=[\s\S]*src/config\.ts:(10|[6-9]-1[0-2])\b)(?=[\s\S]*src/jobs/(scheduler|release-reservations)\.ts:\d+)'
---

The two main facts have evidence with a file and line: the default duration in `src/config.ts` (line 10) and the job in `src/jobs/`.
