# Third-party notices

The following parts were written by Serhii Sydorenko in [`sidor91/dev-digest`](https://github.com/sidor91/dev-digest) (MIT, Copyright (c) 2026 Ivan Lapa).

| Part | Source | Commit |
| --- | --- | --- |
| `agents/` | `.claude/agents/{spec-creator,implementation-planner,implementer,plan-verifier}.md` | `35cbe276` |
| `hooks/` | `.claude/hooks/{guard-common,spec-creator-write-guard,planner-write-guard,planner-bash-guard}.mjs` and their tests | `35cbe276` |
| `templates/{spec,prd,adr}.md` | `docs/{specs,prd,adr}/_template.md` and `docs/specs/README.md` | `35cbe276` |
| `skills/run-plan/` | `.claude/skills/run-plan/SKILL.md` | `1aaf3d07` |
| `skills/workflow-retro/` | `.claude/skills/workflow-retro/SKILL.md`, `scripts/{workflow-retro,sdd-usage}.mjs` and their tests | `35cbe276` |

`templates/plan.md`, `hooks/guard.mjs`, `hooks/templates.mjs`, the tests of these two scripts and `evals/` are new.

## Changes

- Removed project names, paths, package lists, commands and the parts for Codex. The agents use the project's own documents and commands instead.
- The skills come from the plugin `engineering-paved-path`; the agents name them in full.
- Plans follow one contract, `templates/plan.md`, and are saved in `docs/plans/`. Specs are saved only in `docs/specs/`.
- Reports of `implementer` and `plan-verifier` have a fixed format and end with a status or a verdict.
- `run-plan` uses the new contract, takes the base of the diff as an argument, checks the plan before it starts, and no longer refers to agents and skills that are not part of this plugin.
- `workflow-retro` reviews runs of `run-plan` from the session, the plan and the transcripts, and never edits the files of an installed plugin. Its scripts print no absolute paths and add the result of each agent.
- The guards run through one dispatcher that depends on the agent, and find the project from the working directory of the call. A guard that cannot start no longer blocks.

## MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
