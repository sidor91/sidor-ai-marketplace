# Third-party notices

This plugin contains skills written by other people. This file lists where each skill comes from, the commit its files were compared with, and its license. All sources below use the MIT License; its text is at the end of this file.

The files were taken from [`sidor91/dev-digest`](https://github.com/sidor91/dev-digest) at commit `35cbe276` (MIT, Copyright (c) 2026 Ivan Lapa), which already contained copies of the third-party skills.

## Skills from public skill repositories

At the listed commit, every file taken from the source is byte-identical to the file in `dev-digest`.

| Skill | Source | Commit | Copyright |
| --- | --- | --- | --- |
| `drizzle-orm-patterns` | [`giuseppe-trisciuoglio/developer-kit`](https://github.com/giuseppe-trisciuoglio/developer-kit), `plugins/developer-kit-typescript/skills/drizzle-orm-patterns` | `08a045b2694b090d9d93019f6395c1cbbc0f1011` | Copyright (c) 2025 Giuseppe Trisciuoglio |
| `fastify-best-practices` | [`mcollina/skills`](https://github.com/mcollina/skills), `skills/fastify` | `3e2ffbb90fda9e31d84011c765252b00bfc2d4d6` | Copyright (c) 2026 Matteo Collina |
| `postgresql-table-design` | [`wshobson/agents`](https://github.com/wshobson/agents), `plugins/database-design/skills/postgresql` | `b6a3da4aa8092f1b970d3ff3e9bbdfa0ad1f74bb` | Copyright (c) 2024 Seth Hobson |
| `typescript-expert` | [`sickn33/antigravity-awesome-skills`](https://github.com/sickn33/antigravity-awesome-skills), `skills/typescript-expert` | `bd1a0d360ae10b107b535f55fd50061ff5f6cbc9` | Copyright (c) 2026 Antigravity User; see below for earlier authors |
| `zod` | [`pproenca/dot-skills`](https://github.com/pproenca/dot-skills), `skills/.curated/zod` | `c34c29a4b4fa079a18d9d3ee9f727aa11197ff3b` | Copyright (c) 2025 (the license file names no holder) |

### Earlier authors of `typescript-expert`

- `sickn33/antigravity-awesome-skills` took the skill from [`vudovn/antigravity-kit`](https://github.com/vudovn/antigravity-kit), commit `63938f3f0cac02f9bde0ebcd0f46f73bcf2e531d`: MIT, Copyright (c) 2026 VUDOVN. Only `SKILL.md` was changed since then.
- Most of the text of `SKILL.md` also appears in the older agent `src/agents/typescript/typescript-expert.md` of [`carlrannaberg/claudekit`](https://github.com/carlrannaberg/claudekit): MIT, Copyright (c) 2024 claudekit contributors.
- At the listed commit, `sickn33/antigravity-awesome-skills` licenses its original non-code text under CC BY 4.0 unless an upstream notice says otherwise. This skill has such an upstream (MIT), and a later version of the same repository declares `license: MIT` for it.

## Skills by Ivan Lapa

| Skill | First public copy found | Commit with identical files |
| --- | --- | --- |
| `react-best-practices` | [`burnjohn/quick-blog`](https://github.com/burnjohn/quick-blog), `.claude/skills/react-best-practices` | `5be90996af1790a60996a54f14febc5ad0eec32d` |
| `react-testing-library` | the same repository, `.claude/skills/react-testing-library` | `5be90996af1790a60996a54f14febc5ad0eec32d` |
| `security` | the same repository, `.claude/skills/security` | `5be90996af1790a60996a54f14febc5ad0eec32d` |
| `mermaid-diagram` | the same repository, `.claude/skills/mermaid-diagram` | `5be90996af1790a60996a54f14febc5ad0eec32d` |

`dev-digest` does not record a source for these four skills. The commits in `quick-blog` are by Ivan Lapa, who also holds the copyright of `dev-digest`. `quick-blog` has no license file, so the license comes from `dev-digest`: MIT, Copyright (c) 2026 Ivan Lapa. No earlier source was found, and none of the four names one; this does not prove that there is none.

`security/references.md` lists other security skills, among them `agamm/claude-code-owasp` and `getsentry/skills`, as reading for its author. No text shared with the current `agamm/claude-code-owasp` skill was found.

## Skills by Serhii Sydorenko

`onion-architecture`, `frontend-ui-architecture`, `unit-testing` and `engineering-insights` were written in `dev-digest` (MIT) and generalized for this plugin.

## Changes

- `fastify-best-practices`: removed `tile.json`.
- `security`: the description says that the examples target Express and MongoDB; in `references.md` the install command of `agamm/claude-code-owasp` is replaced with a pointer to its README.
- `react-testing-library`: the section "Complete Spec Template" moved from `SKILL.md` to `examples.md`; the text is the same.
- `onion-architecture`, `frontend-ui-architecture`, `unit-testing`, `engineering-insights`: project names, paths and helpers replaced with general rules and neutral examples. `agents/openai.yaml` and the old eval harness removed.
- `drizzle-orm-patterns`, `mermaid-diagram`, `postgresql-table-design`, `react-best-practices`, `typescript-expert`, `zod`: no changes. `zod` came without `metadata.json`, which its `README.md` and `AGENTS.md` mention.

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
