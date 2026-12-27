---
name: engineering-insights
description: Reads the nearest INSIGHTS.md when a task starts and records substantive, evidenced discoveries or open questions in the owning module before the final response. Use in projects that keep INSIGHTS.md files, or when the user asks to start one.
---

# Engineering Insights

An `INSIGHTS.md` keeps what a module taught earlier sessions: what works, what failed, and why. This skill applies only to projects that keep such files.

**No `INSIGHTS.md` in the project and no request from the user to start one: stop here.** Read nothing, create nothing, and continue the task without mentioning it.

## Workflow

1. After the first prompt, identify the modules it concerns. Inspect only what you need to resolve unclear ownership. Before substantive work or an answer about any module, read its `INSIGHTS.md` in full. Repeat when the scope expands to another module. Exception: an agent whose plan task quotes the relevant entries reads those and searches the file for its task's terms; it reads the file in full only before adding an entry (step 4).
2. Find the file by walking up from the files the task changes or asks about to the repository root: the nearest `INSIGHTS.md` belongs to that module. Use it for lessons specific to the module and the next one up for broader behavior. For a cross-module finding, use the file of the module that owns the behavior. Read the root `INSIGHTS.md` if present and relevant to repository-wide infrastructure. Create a new `INSIGHTS.md` only when the user asks for it.
3. Keep candidates in the session context as you work. Before the final response, look for verified user corrections, failed approaches, unexpected test results, and reasons behind non-obvious decisions. Keep findings that would change a future decision or prevent repeat investigation and are hard to infer from a routine reading of the code. For `What Doesn't Work`, record the conditions under which the approach failed and what showed it failed.
4. Reread each existing target file in full immediately before updating it. Compare candidates by meaning across all sections and within the batch. If the relevant conditions and takeaway are already covered, skip the candidate. If a new condition, version, or exception changes the recommended action, append only that refinement and reference the earlier entry. For a confirmed contradiction, append a dated correction that identifies the earlier entry by date and subject. For an unresolved contradiction, use `Open Questions` and record the evidence and the next check. Leave files untouched when there are no qualifying entries. If a new finding cannot be saved, because the current mode is read-only or no `INSIGHTS.md` covers the owning module, report it with its target path.
5. Append each qualifying entry at the end of its section as `- YYYY-MM-DD — <condition or symptom>. <reusable action or conclusion>. <evidence>.` Preserve existing entries. For code or tests, cite the repository-relative path and the relevant symbol or test name. For reproduction, include the command and the observed result. For documentation, link to the relevant section.
6. Use these level-two headings in order: `What Works` for verified approaches, `What Doesn't Work` for verified dead ends, `Codebase Patterns` for local conventions and decisions with their rationale, `Tool & Library Notes` for tool and dependency behavior, `Recurring Errors & Fixes` for repeat failures and proven fixes, `Session Notes` for dated summaries that add context, and `Open Questions` for unresolved issues with what is known and the next check.
