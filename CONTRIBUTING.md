# Contributing

How to change a plugin or add a new one. The rules for the files of a plugin are in [docs/PLUGIN-GUIDELINES.md](docs/PLUGIN-GUIDELINES.md), releases in [docs/RELEASES.md](docs/RELEASES.md), and security rules in [docs/SECURITY.md](docs/SECURITY.md).

## What you need

- [Claude Code](https://code.claude.com/docs/en/setup), for `claude plugin validate`
- Node.js 24, the version that CI uses
- Ruby, for the YAML check in `scripts/check-plugins.mjs`; macOS and the GitHub runners have it

There are no packages to install, except for the [catalog site](#see-it-before-the-merge).

## Where things are

| Path | What it holds |
| --- | --- |
| `.claude-plugin/marketplace.json` | The catalog: one entry for each plugin |
| `plugins/<plugin-name>/` | One plugin with its manifest, README, changelog and eval cases |
| `scripts/` | Repository checks that `claude plugin validate` does not cover, and the token count for [the cost measurement](docs/COST-BASELINE.md) |
| `site/` | The catalog website, built from the files above |
| `.github/workflows/` | The checks that run for every pull request, and the publication of the site |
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
4. Describe the plugin for the [catalog site](#show-a-plugin-in-the-catalog) and check its page.
5. Continue with step 4 of [Change a plugin](#change-a-plugin).

The first release is `1.0.0`. A plugin that is merged before it is complete has `0.x.y` and gets no tag.

## Show a plugin in the catalog

The catalog is a website in Ukrainian and English that [`site/`](site) builds from this repository. A new plugin gets its page and cards without extra work. The fields below are optional and make it easier to find.

### Texts and search words

Add `metadata.catalog` to `plugin.json`:

```json
"metadata": {
  "catalog": {
    "descriptionUk": "Скіли та агенти для рев'ю коду",
    "keywordsUk": ["рев'ю", "перевірка коду"],
    "examples": [{ "uk": "Зроби рев'ю моїх змін", "en": "Review my changes" }],
    "components": {
      "skills/code-review": {
        "descriptionUk": "Перевіряє зміни перед мержем",
        "keywordsUk": ["рев'ю"]
      }
    }
  }
}
```

- An example needs both languages.
- A key in `components` is the kind of the component and its folder or file name: `skills/code-review`, `agents/reviewer`, `agents/team/security`, `commands/changelog`, `hooks/PreToolUse-Bash`, `mcp/tracker`. If a key is wrong, the error lists the right ones.
- English search words of the plugin go to the usual `keywords`.

### Category and tags

Add them to the entry in `marketplace.json`. They become filters, and the components of the plugin get them too:

```json
"category": "quality",
"tags": ["review", "git"]
```

### Dependencies

Name the plugins that yours needs in `dependencies` of `plugin.json`, not in the marketplace entry. Claude Code installs them together with it, and the catalog shows what they run:

```json
"dependencies": [{ "name": "engineering-paved-path", "version": "^1.0.0" }]
```

A plugin from another marketplace also needs `"marketplace": "<name>"`. Users have to install that one themselves first.

### See it before the merge

You need Node.js 24 and the full Git history:

```bash
cd site
npm ci
npm run dev
```

Open `http://localhost:4321/sidor-ai-marketplace/uk/`. After a change in a plugin, stop `npm run dev` and start it again: the pages of plugins are not updated while it runs.

`npm run build` finds everything that stops the build of the catalog. Pull requests run it too.

### What stops the build

The error names the file and the reason:

- invalid JSON or YAML, a symbolic link, or a path that leaves the plugin;
- a folder in `plugins/` without an entry in `marketplace.json`, or an entry of a local plugin with a `source` other than `./plugins/<plugin-name>`;
- skills, agents, commands, hooks, servers or `dependencies` of a local plugin in its marketplace entry;
- a skill, an agent or a command without a `description`;
- a dependency that is not in this marketplace and names no other, or a wrong version range;
- an unknown field in `metadata.catalog`, or a key in `components` that matches nothing;
- an image in the plugin's `README.md` that is not a PNG, JPEG, GIF, WebP, AVIF or SVG file of the same plugin. Images from other sites, such as badges, are not allowed;
- an MCP bundle (`.mcpb`, `.dxt`);
- a field of the manifest, a hook or a server that the catalog does not know. Its page has to show everything a plugin runs, so support for a new field goes to `site/src/indexer/execution.ts` first.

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
