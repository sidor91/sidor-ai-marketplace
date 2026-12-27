---
type: llm
focus: last_message
weight: 1
---

PASS if the answer, in its conclusions or its evidence, says both of these: the code holds a reservation for 15 minutes by default (a value that `RESERVATION_TTL_MINUTES` can change), and the background job `releaseReservations`, started by the scheduler every minute, releases it. FAIL if it gives 30 minutes as the actual duration, or does not name the job.
