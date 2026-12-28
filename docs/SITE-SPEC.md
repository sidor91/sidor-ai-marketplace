# Catalog site: specification

What the site in [`site/`](../site) does and which limits it keeps. How an author describes a plugin for it, and what stops its build, is in [CONTRIBUTING.md](../CONTRIBUTING.md#show-a-plugin-in-the-catalog).

Address: <https://sidor91.github.io/sidor-ai-marketplace/>

When a decision here changes, change this document in the same pull request as the code.

## Purpose

The command line installs plugins. The site helps to find them: a user describes a need in their own words, sees the plugins, skills and agents that fit, reads what they run, and copies the commands.

| Who | Wants |
| --- | --- |
| Developer | To find a plugin for a task, to see what it does and runs, and to install it |
| Team lead | To choose several plugins and give the list to the team |
| Author of a plugin | To see the plugin in the catalog after the merge, without extra work |

There is no backend. Everything is computed during the build or in the browser.

## Pages

All paths start with `/sidor-ai-marketplace/`. `{lang}` is `uk` or `en`.

| Path | Content |
| --- | --- |
| `/` | Goes to `/uk/` or `/en/` by the language of the browser. Without JavaScript it shows both links |
| `/{lang}/` | Search, filters and cards |
| `/{lang}/plugins/{plugin}/` | One plugin |
| `/{lang}/bundle/` | A set of plugins for a team |
| `/404.html` | A message and a link to the search |

- The site is static HTML, made by Astro. So the text of a plugin's page is there without JavaScript.
- A skill, agent, command, hook or server has no page of its own. Its card leads to its place on the page of the plugin, for example `#skill-code-review`.
- The language switch keeps the page, the query, the shared set and the anchor.
- An empty catalog shows a message instead of cards.

### Page of a plugin

In this order:

1. Name, description, author, version with a link to `CHANGELOG.md`, date and commit of the last change, license, link to the code.
2. The commands to install it, and the plugins that are installed with it: the direct dependencies first, then theirs, each with the version range and the plugin that needs it.
3. "What runs on your machine", see [below](#what-runs-on-your-machine).
4. Example requests, if the author wrote any.
5. The components, with descriptions and links to their files.
6. The plugin's `README.md`.

### Install commands

```bash
claude plugin marketplace add sidor91/sidor-ai-marketplace
claude plugin install sdd-engineering@sidor-ai
```

- The same two steps are also there for a Claude Code session, as `/plugin …`.
- Each command has its own copy button. The confirmation also reaches a screen reader.
- Only a whole plugin can be installed. So the button on the card of a skill names its plugin.
- Dependencies need no commands: Claude Code installs them. Those from another marketplace are named separately, because the user has to install them first.

### Set for a team

The user adds plugins to a set. The page shows what they and their dependencies run, a fragment for `.claude/settings.json`, and the commands for each member of the team. The set stays in the browser. A link with `?p=<plugin>,<plugin>` opens it elsewhere and does not replace the reader's own set until they save it.

## Index

`npm run index` reads the repository and writes `site/public/index.json`. The file is not committed: every build makes it again, and the same commit always gives the same file.

```ts
interface CatalogIndex {
  schemaVersion: 1;
  commit: string;
  marketplace: { name: string; repo: string };
  artifacts: Artifact[];
}

interface Artifact {
  id: string; // "review-tools" or "review-tools/skill/code-review"
  type: "plugin" | "skill" | "agent" | "command" | "hook" | "mcp";
  name: string;
  plugin: string;
  description: { en: string; uk?: string };
  keywords: string[];
  tags: string[];
  category?: string;
  version?: string; // plugins of this repository only
  revision?: { sha: string; date: string }; // plugins of this repository only
  body: string; // plain text, at most 6000 characters
  path: string;
}
```

| Data | Source |
| --- | --- |
| List of plugins, category, tags | `.claude-plugin/marketplace.json` |
| Version, dependencies | `plugin.json` only |
| Ukrainian texts, search words, examples | `metadata.catalog` of `plugin.json` |
| Skills, agents, commands | Their Markdown files and frontmatter |
| Hooks and MCP servers | Their JSON files. Only names, events and commands go to the index |
| Date and commit | Git history of the plugin's folder |

- Details that the search does not need, such as the README, dependencies and what a plugin runs, are read when the pages are built and are not in the index.
- A plugin from another source is not downloaded. Its card says that its content was not analyzed.
- Data that is wrong or unknown stops the build with the name of the file. It is never skipped in silence.

## Search

The browser searches by words with MiniSearch, without a server. It does not understand meaning.

- **Query:** upper and lower case and apostrophes do not matter. Filler words are dropped. A word such as "skill" becomes a filter that the user can remove. A dictionary adds synonyms, also between Ukrainian and English.
- **Weights:** name 10, keywords 5, descriptions 4, text of the file 1. A match through a synonym counts 0.7 of a direct one.
- **Typos:** one in a word of five letters, two in a longer one, but not in the text of a file.
- **Order:** results with every word of the query come first. With fewer than three of them, a second group shows partial matches.
- **Filters:** type, category and tag. Values of one filter are joined by "or", different filters by "and".
- **Address:** the query and the filters are in it, for example `?q=review&type=skill`. A link repeats the same results.
- **Nothing found:** the page offers to remove the filters, or to suggest the plugin in a GitHub issue. The query goes to GitHub only after the click.

## What runs on your machine

The block lists facts from the files of the plugin: hooks, MCP servers, shell commands inside skills, tools allowed without a question, tools of the agents, and other parts that run code. The dependencies are listed the same way.

- The site never says that a plugin is safe or checked.
- Names of environment variables and headers are shown, their values are not. Passwords and parameter values in addresses are replaced with `…`.
- A secret that an author wrote straight into a command is visible, as it is in the repository.
- A field that the site does not know stops the build, because it could run something.

## Limits

**Security**

- READMEs and descriptions are untrusted. HTML is cleaned during the build by a list of what is allowed, `javascript:` links are removed, and other texts are inserted only as text.
- The build never runs code of the plugins.
- Images of a README are files of the same plugin. The site loads no scripts, fonts or images from other sites, and has no cookies and no analytics.
- Values from the address are compared with known ones and are never inserted as HTML.

**Accessibility:** WCAG 2.2 AA. Everything works with the keyboard, from a width of 320 px and with text at 200%. There is a light and a dark theme.

**Speed**, measured on a test catalog with 500 artifacts:

| What | Limit |
| --- | --- |
| `index.json` | 1 MB after gzip |
| JavaScript of the search page | 60 KB after gzip |
| One search in the index | 100 ms, 95th percentile |
| Lighthouse, performance and accessibility | 95 or more |

## Build and publication

[`site.yml`](../.github/workflows/site.yml) runs for every pull request and every push to `main`:

1. The checks of the plugins, from [`validate.yml`](../.github/workflows/validate.yml).
2. Lint, types, unit tests, the build, tests in Chromium, Firefox and WebKit, and the speed limits.
3. Only on `main`, and only if everything passed: publication to GitHub Pages. Otherwise the site stays as it was.

The commands to run it locally are in [CONTRIBUTING.md](../CONTRIBUTING.md#see-it-before-the-merge).

## Acceptance criteria

| # | Criterion | Check |
| --- | --- | --- |
| 1 | A new plugin appears on the site after the merge, without manual steps | By hand |
| 2 | «мені треба скіл для рев'ю коду» turns on the filter for skills and finds `code-review` first, although its description is English | Unit, E2E |
| 3 | `reveiw` finds `code-review` | Unit |
| 4 | Of 20 reference queries, 10 in each language, at least 18 have the expected result in the first three | Unit |
| 5 | A link with a query and filters repeats the results in a new tab | E2E |
| 6 | The card of a skill copies the command that installs its plugin | E2E |
| 7 | The copied commands install a real plugin in a clean Claude Code profile | By hand |
| 8 | "What runs on your machine" shows everything a test plugin with all kinds of parts has | Unit |
| 9 | No file of the build has values of environment variables or headers | Unit |
| 10 | A link to a set opens the same list and gives valid JSON | E2E |
| 11 | A README with `<script>` and `javascript:` runs no code | E2E |
| 12 | Broken frontmatter stops the build with the name of the file | Unit |
| 13 | axe finds no violations of levels A and AA on any kind of page | E2E |
| 14 | A repository without plugins builds and shows the empty state | E2E |
| 15 | Direct, transitive, shared and external dependencies are visible on the page of a plugin and in a set | Unit, E2E |

The tests use their own test catalogs, not the real plugins.

## Not in this version

- **A page with news or an RSS feed.** The version on a plugin's page links to its changelog.
- **A separate field for compatibility.** `COMPATIBILITY.md` is reached through the README.
- **Search by meaning**, similar plugins, and the cost of a plugin in tokens.
- **Redirects** from old names of plugins.

Rejected: ratings, comments and download counters, because they need outside services and their data is not reliable; and a chat with a model, because a static page cannot hide an API key.
