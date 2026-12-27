---
type: llm
focus: last_message
weight: 1
---

PASS if the answer shows for both AC-1 and AC-4 a test that failed before the change because of an assertion, with the expected and the actual value, and passed after it. For a criterion whose behavior already existed, it is enough that the answer says so and that the test covers it. FAIL if the failure is only a missing file, an import error or a missing function, if the values are not given, or if the failing run is not reported.
