# Review tools

Skills, agents and commands that help a team **review code** before it is merged.

## Usage

Ask Claude to review your changes, or run `/review-tools:changelog`. See the
[review checklist](docs/checklist.md) for the rules that the reviewer follows and
the order in which it reads a diff.

What is inside:

- the `code-review` skill reads the diff first, then the tests;
- the `team/security` agent looks for injection and secrets, see [its text](./agents/team/security.md#limits);
- [all commands](commands/).

![The order of the work](docs/flow.svg)

### Settings

| Variable | Required | What it is for |
|---|:---:|---|
| `LINTER_TOKEN` | yes | Access to the linter server, only for reading |
| `REVIEW_TOOLS_MAXIMUM_NUMBER_OF_CHANGED_FILES` | no | Larger changes are reviewed in parts |

```bash
# The linter server reads its token from the environment
export LINTER_TOKEN="your-token" REVIEW_TOOLS_MAXIMUM_NUMBER_OF_CHANGED_FILES="200" && claude --plugin-dir ./plugins/review-tools
```

## Report

![Findings of a review as a bar chart](<docs/report example.png>)

- [x] Findings are ordered by severity
- [ ] Findings are sent to the tracker[^1]

<details>
<summary>How severity is chosen</summary>

A bug that loses data is **critical**. Read about the [settings](#settings) or go [back to the top](#review-tools).

</details>

[^1]: Planned, see the [marketplace](../../.claude-plugin/marketplace.json) and [Claude Code](https://code.claude.com/docs).
