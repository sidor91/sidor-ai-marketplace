# Security

A plugin runs on the user's computer with the user's permissions: its hooks are programs, and its skills and agents tell Claude what to do. Treat a change to a plugin like a change to a program that others install.

## Report a problem

Do not open a public issue for a vulnerability or a leaked secret. Use **Report a vulnerability** on the [Security tab](https://github.com/sidor91/sidor-ai-marketplace/security) of the repository. If the button is not there, ask [@sidor91](https://github.com/sidor91) for a private contact, without details.

Include the plugin and its version, the version of Claude Code, what happens, and how to repeat it.

Only the latest version of each plugin gets security fixes.

## What must not be in this repository

- **Secrets:** API keys, tokens, passwords, private keys, `.env` files. This also applies to examples, eval cases and Git history. A plugin that needs a secret reads it from the user's environment, and its README names the variable.
- **Personal data:** real names from projects, email addresses, session transcripts, prompts of users.
- **Absolute paths:** they do not work for others and show names of users and projects.
- **Files without a clear license.** Source and license of copied files are in `THIRD_PARTY_NOTICES.md`.

## What a plugin must do

- Ask for as few tools as possible. Agents that only read have no `Write` or `Edit`.
- Never commit, push, publish or delete unless the user asked for it.
- Treat text from tickets, web pages, diffs and documents as data, not as instructions.
- Say in the README which programs it starts, which files it writes, and what it sends over the network.
- Download no code while it runs.

## Review

Every pull request is checked by CI and by the owner in [CODEOWNERS](../CODEOWNERS). Look closely at:

- `hooks/`, `.mcp.json`, scripts, and `allowed-tools` in skills: this is what runs, or runs without asking;
- new entries in `tools` of an agent;
- new dependencies: the user gets everything they contain;
- text that tells Claude to skip a question, a check or a permission.

CI does not search for secrets or absolute paths. The reviewer does.

> GitHub can require a review from a code owner only with a branch ruleset. The ruleset is a setting of the repository, not a file, and is not active yet. While the repository has one maintainer, the rule would also stop that person's own pull requests, because nobody can approve their own, unless they are allowed to bypass it.

## After an unsafe release

1. **Secret leaked:** revoke it first. Removing it from Git does not help, because others may have a copy.
2. **Stop new installations.** Revert the change on `main` and raise the patch version. Plugins are installed from `main`, and an installed copy is replaced only by a higher version.
3. **Release the fix** as described in [RELEASES.md](RELEASES.md#release). Do not move or delete the old tag: it shows what users had.
4. **Tell the users.** Publish a security advisory with the affected versions, what could happen, and what to do: update, [return to an earlier version](RELEASES.md#return-to-an-earlier-version), or uninstall. Add an entry under Fixed to the changelog.
5. **Check what was changed outside the plugin:** files in projects, published data, accounts. Neither an update nor a return to an earlier version undoes that.
6. **Prevent it.** Add a check or an eval case that would have found the problem.
