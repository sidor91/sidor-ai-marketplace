# Contributing

How to change a plugin or add a new one. The rules for the files of a plugin are in [docs/PLUGIN-GUIDELINES.md](docs/PLUGIN-GUIDELINES.md), releases in [docs/RELEASES.md](docs/RELEASES.md), and security rules in [docs/SECURITY.md](docs/SECURITY.md).

## What you need

- [Claude Code](https://code.claude.com/docs/en/setup), for `claude plugin validate`
- Node.js 24, the version that CI uses
- Ruby, for the YAML check in `scripts/check-plugins.mjs`; macOS and the GitHub runners have it

There are no packages to install.

## Where things are

| Path | What it holds |
| --- | --- |
| `.claude-plugin/marketplace.json` | The catalog: one entry for each plugin |
| `plugins/<plugin-name>/` | One plugin with its manifest, README, changelog and eval cases |
| `scripts/` | Repository checks that `claude plugin validate` does not cover, and the token count for [the cost measurement](docs/COST-BASELINE.md) |
| `.github/workflows/validate.yml` | The checks that run for every pull request |
| `docs/` | Rules for plugins, releases and security, and the cost measurement |
| `CODEOWNERS` | Who reviews which files |

## Change a plugin

1. Create a branch from `main`.
2. Make the change. Try it in another project without installing it. Pass the plugin and each of its dependencies:

   ```bash
   claude --plugin-dir <repository>/plugins/architecture-review --plugin-dir <repository>/plugins/engineering-paved-path
   ```

3. Raise `version` in `plugin.json` and add an entry to the plugin's `CHANGELOG.md`. Installed plugins update only when the version goes up. [Which number to raise](docs/RELEASES.md#versions).
4. Run the [checks](#checks).
5. If the behavior of a skill or an agent changed, add or update an [eval case](#evals) and run the cases of that plugin.
6. Open a pull request.

## Add a plugin

1. Create `plugins/<plugin-name>/` as described in [the guidelines](docs/PLUGIN-GUIDELINES.md#layout).
2. Add an entry with the same name to `.claude-plugin/marketplace.json`:

   ```json
   {
     "name": "<plugin-name>",
     "source": "./plugins/<plugin-name>",
     "description": "One sentence: what the user gets"
   }
   ```

3. Add the plugin to the table in [README.md](README.md) and to [CODEOWNERS](CODEOWNERS).
4. Continue with step 4 of [Change a plugin](#change-a-plugin).

The first release is `1.0.0`. A plugin that is merged before it is complete has `0.x.y` and gets no tag.

## Checks

```bash
claude plugin validate .
```

```bash
claude plugin validate ./plugins/<plugin-name>
```

```bash
node scripts/check-plugins.mjs
```

Tests of the repository checks, of the plugin hooks and of the skill scripts:

```bash
node --test scripts/*.test.mjs plugins/*/hooks/*.test.mjs plugins/*/skills/*/scripts/*.test.mjs
```

CI runs the same checks. It is stricter in one point: it also fails on every warning of the validator, except the one about an empty catalog.

## Evals

Eval cases check the behavior of a plugin; the checks above only look at its files. CI does not run them, because every run calls a model and costs money. Run them yourself before a release and write the scores in the pull request.

A plugin without dependencies:

```bash
claude plugin eval ./plugins/<plugin-name> --no-publish
```

A plugin with dependencies, from the repository root:

```bash
claude plugin eval . --eval-dir plugins/<plugin-name>/evals --no-publish
```

- `claude plugin eval` does not load dependencies. Every case of a plugin with `dependencies` lists the plugin and all its dependencies in the field `plugins`, on one line.
- Some cases run a setup script or need extra tools. The full command is in the README of the plugin.
- `--runs 1` and `--max-cost-usd <amount>` keep the cost low while you work. For a release use at least three runs.
- `--no-publish` keeps the report off claude.ai.

Add a case for what the plugin must do, and one for what it must not do, such as reporting a problem in harmless code. When a case fails, read the saved answer before you change the grader: a weaker grader hides a real fault.

## Pull request checklist

- [ ] The change belongs to one plugin, or the description says why it needs several.
- [ ] `version` is raised, and `CHANGELOG.md` has an entry for it.
- [ ] A breaking change raises the major version, and the changelog has migration steps.
- [ ] A renamed or removed plugin has an entry in `renames` of `marketplace.json`.
- [ ] The README of the plugin matches the new behavior.
- [ ] All checks pass.
- [ ] Eval scores are in the description if the behavior changed, including runs that failed.
- [ ] There are no secrets, personal data or absolute paths in the change.
- [ ] New tools, hooks, MCP servers or network access are named in the description, with the reason.
- [ ] Source and license of copied files are in `THIRD_PARTY_NOTICES.md`.
