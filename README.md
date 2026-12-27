# sidor-ai-marketplace

Claude Code plugin marketplace: reusable skills and agents.

| Plugin | What it gives you |
| --- | --- |
| [`engineering-paved-path`](plugins/engineering-paved-path/README.md) | 13 skills for TypeScript projects: React, Fastify, Drizzle, PostgreSQL, Zod, architecture, testing and security |
| [`research-tools`](plugins/research-tools/README.md) | Agent `researcher`: answers a question about the repository or outside sources with evidence |
| [`architecture-review`](plugins/architecture-review/README.md) | Agent `architecture-reviewer`: findings with a severity and a `PASS` or `FAIL` verdict. Also installs `engineering-paved-path` |
| [`sdd-engineering`](plugins/sdd-engineering/README.md) | Spec Driven Development: agents for the spec, the plan, test-first implementation and verification, and the skill `run-plan`. Also installs the three plugins above. Early version |

## Add the marketplace

```bash
claude plugin marketplace add sidor91/sidor-ai-marketplace
```

Then install a plugin from it:

```bash
claude plugin install engineering-paved-path@sidor-ai
```

## Add a plugin

1. Put it in `plugins/<plugin-name>/` with its manifest in `.claude-plugin/plugin.json`. The manifest must have a `version`. The first release is `1.0.0`; a plugin that is merged before it is complete has `0.x.y` and gets no tag.
2. Keep `skills/`, `agents/` and `hooks/` in the plugin root, not inside `.claude-plugin/`.
3. Add an entry to `.claude-plugin/marketplace.json` with `"source": "./plugins/<plugin-name>"`, using the same name as in `plugin.json`. Do not repeat `version` there.
4. Add a `README.md` and a `CHANGELOG.md` to the plugin.
5. Validate the marketplace and the plugin:

```bash
claude plugin validate .
claude plugin validate ./plugins/<plugin-name>
node scripts/check-plugins.mjs
```

6. Check [how the catalog shows it](#show-a-plugin-in-the-catalog).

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

## Versions and releases

Every plugin has its own [semantic version](https://semver.org), and its `CHANGELOG.md` lists what changed in each one. Installed plugins update only when the version goes up.

Each release has a Git tag `<plugin>--v<version>`, for example `my-plugin--v1.2.0`. After the change is merged into `main`, create the tag from there:

```bash
claude plugin tag plugins/<plugin-name> --push
```
