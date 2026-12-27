#!/usr/bin/env bash
# Copies the fixture and installs Vitest: the agent's own shell has no network.
# The CLI runs this script with NODE_ENV=production, so dev dependencies need --include=dev.
set -eu
cp -R "$(dirname "$0")/files/." .
npm install --include=dev --no-audit --no-fund --loglevel=error
test -x node_modules/.bin/vitest
