# Compatibility

What `sdd-engineering` needs, and what it was tested with.

## Requirements

| What | Version | Why |
| --- | --- | --- |
| Claude Code | 2.1.110 or later | Earlier versions do not install the dependencies that are declared only in `plugin.json`, and without them the plugin does not load |
| Node.js, in `PATH` | A supported version; CI uses 24 | Runs the hooks and the script of `workflow-retro deep` |
| Git | Any recent version | The agents compare the result with a commit, so the project needs at least one |

One command needs more: `claude plugin uninstall --prune` exists since Claude Code 2.1.121.

The minimum comes from the [changelog of Claude Code](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md). It was not tested; the versions below were. Check yours with `claude --version`, and update if something does not work.

## Tested

| Version of the plugin | Claude Code | System | What ran |
| --- | --- | --- | --- |
| `1.0.0` | 2.1.333 | macOS | Installation, all eval cases, and the whole way from a request to the retro |
| `1.2.1` | 2.1.333 | macOS | The eval cases `small-test-starts-no-workflow` and `agreed-rule-starts-no-workflow`, three runs each |
| `1.1.0` | 2.1.333 | macOS | All eight eval cases, three runs each |
| `1.0.2` | 2.1.333 | macOS | The eval cases of `spec-creator` and `implementation-planner` |
| `1.0.0` | The latest at the time of the CI run | Linux | Validation, and the tests of the hooks and scripts. No agents |

Windows was not tested.

## Dependencies

| Plugin | Range |
| --- | --- |
| `engineering-paved-path` | `^1.0.0` |
| `research-tools` | `^1.0.0` |
| `architecture-review` | `^1.0.0` |

They are installed together with this plugin, and `claude plugin list` shows an error if a version does not fit.

## Projects

The workflow does not depend on a language or framework: commands and architecture rules come from your project. The skills in `engineering-paved-path` are about TypeScript, so in other projects the agents have only your own rules.

If the project names no command that can check a criterion, `implementation-planner` asks you for one and does not invent it.
