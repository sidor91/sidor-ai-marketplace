# sidor-ai-marketplace

Claude Code plugin marketplace: reusable skills and agents.

No plugins are published yet.

## Add the marketplace

```bash
claude plugin marketplace add sidor91/sidor-ai-marketplace
```

## Add a plugin

1. Put it in `plugins/<plugin-name>/` with its manifest in `.claude-plugin/plugin.json`.
2. Keep `skills/`, `agents/` and `hooks/` in the plugin root, not inside `.claude-plugin/`.
3. Add an entry to `.claude-plugin/marketplace.json` with `"source": "./plugins/<plugin-name>"`, using the same name as in `plugin.json`.
4. Validate the marketplace and the plugin:

```bash
claude plugin validate . --strict
claude plugin validate ./plugins/<plugin-name> --strict
```
