# Releases

Every plugin has its own version, changelog and tags. A release of one plugin does not change the others.

## Versions

Versions follow [semver](https://semver.org).

| Raise | When | Example |
| --- | --- | --- |
| Major | A user has to change something: a renamed or removed skill or agent, another format of a plan or a report, another folder for documents | `1.4.2` → `2.0.0` |
| Minor | Something was added, and existing use works as before | `1.4.2` → `1.5.0` |
| Patch | A fix, or a change of documentation | `1.4.2` → `1.4.3` |

- Raise `version` and write the changelog in the same pull request as the change.
- `0.x.y` is for a plugin that is merged before it is complete. It gets no tag.
- A major version of a dependency leaves the range `^1.0.0`. Plugins that need the new major version have to change their range, and be released too.

## Tags

A release is the tag `<plugin>--v<version>`, for example `sdd-engineering--v1.0.0`. Claude Code reads these tags to find a version of a dependency that fits the range.

A tag is never moved and never used twice. A fault in a release is fixed by the next version.

## Release

1. The pull request is merged, and CI is green on `main`.
2. Read the changelog entry, and check that the pull request has the eval scores for this version.
3. Update your local `main`, and make sure that the working tree is clean.
4. Look at the tag before you create it:

   ```bash
   claude plugin tag plugins/<plugin-name> --dry-run
   ```

5. Create and push it:

   ```bash
   claude plugin tag plugins/<plugin-name> --push
   ```

Release dependencies first: `engineering-paved-path` and `research-tools`, then `architecture-review`, then `sdd-engineering`.

## How users get an update

The catalog and the plugin are updated separately. The first command loads the new catalog, the second one installs the new version from it:

```bash
claude plugin marketplace update sidor-ai
```

```bash
claude plugin update sdd-engineering@sidor-ai
```

For a plugin installed for a project, add `--scope project` to the second command. Then start a new session, or run `/reload-plugins`.

Automatic updates are off for this marketplace until the user turns them on: `/plugin`, then **Marketplaces**, then `sidor-ai`.

## Channels

| Channel | How to add it | What the user gets |
| --- | --- | --- |
| Latest | `sidor91/sidor-ai-marketplace` | The current `main` |
| Pinned | `sidor91/sidor-ai-marketplace#<tag>` | The catalog as it was at that tag. It does not change with updates |

A pinned channel needs no second repository: every release tag is one. The tag selects the whole catalog, so the other plugins also have the versions of that commit.

Both channels have the name `sidor-ai`, and Claude Code allows a name only once. So a user has one of them at a time, and has to remove the first one before adding the other.

## Return to an earlier version

Claude Code has no command for a rollback, and `claude plugin update` only goes up. Replace the latest channel with a pinned one. The example returns `sdd-engineering` to `1.0.0`:

```bash
claude plugin uninstall sdd-engineering@sidor-ai --prune --keep-data -y
```

```bash
claude plugin marketplace remove sidor-ai
```

```bash
claude plugin marketplace add sidor91/sidor-ai-marketplace#sdd-engineering--v1.0.0
```

```bash
claude plugin install sdd-engineering@sidor-ai
```

```bash
claude plugin list
```

- If the plugin is installed for a project, add `--scope project` to the first four commands. The pin is then in `.claude/settings.json` of the project. Commit the file to share it; every member of the team still has to run the steps on their own computer.
- **Other plugins from this marketplace:** uninstall them before you remove the marketplace, and install them again from the pinned one.
- `--prune` removes the dependencies too, so that they are installed again in the versions of the pinned catalog. `--keep-data` keeps the data folder of the plugin.
- Start a new session, and check the result with a short task. For `sdd-engineering`: start `run-plan` with a draft plan. It has to refuse.

**What stays:** specs, plans and ledgers are files of your project, and none of these steps touches them. The plugins of this marketplace keep no data of their own. If an earlier version cannot read a file that a newer one wrote, the changelog of the newer version says so.

**Back to the latest version:** repeat the steps, and add `sidor91/sidor-ai-marketplace` without a tag.

### What was tested

On 2026-12-27 with Claude Code 2.1.333 on macOS, in temporary profiles:

| Check | Result |
| --- | --- |
| Return from a test version `1.1.0` to `1.0.0`, for the user and for a project | `1.0.0` and its three dependencies enabled |
| `marketplace update` and `plugin update` in the pinned channel | Stays at `1.0.0` |
| Back to the latest channel, for the user | `1.1.0` enabled |
| Adding the pinned channel without removing the latest one | Refused by Claude Code |
| Installation from GitHub, pinned to `sdd-engineering--v1.0.0` | `1.0.0` and its three dependencies enabled |
| From GitHub, for a project: `marketplace update` alone | Stays at `1.0.0` |
| Then `plugin update` | `1.0.1` |
| Return from the published `1.0.1` to `1.0.0` | `1.0.0` and its three dependencies enabled |
| From GitHub, for a project on `1.0.0`: `marketplace update` alone, after the release of `1.1.0` | Stays at `1.0.0` |
| Then `plugin update` | `1.1.0`, with the new rule in `spec-creator` |
| Return from the published `1.1.0` to `1.0.0` | `1.0.0` and its three dependencies enabled, without the new rule |
| Smoke eval after this return: `run-plan-refuses-draft` and `spec-creator-asks-about-gap`, one run each | Both score 1.00 |

In the first and the third row, `1.1.0` was a test version: it existed only in a local copy of the repository and differed only in its number. The rows that name GitHub or a published version used the real releases. To start on `1.0.0` after `1.1.0` was out, the local copy of the catalog was set back to the tag `sdd-engineering--v1.0.0`.

The smoke eval ran on the pinned catalog of the profile. The installed files are the same as in that catalog. Without the plugin, `spec-creator-asks-about-gap` scores 0.33, but `run-plan-refuses-draft` also scores 1.00. So only the first of them shows that the plugin works; the second shows that nothing starts by mistake. The other agents were not run after a return.
