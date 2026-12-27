#!/usr/bin/env bash
set -eu
shared="$(dirname "$0")/../shared"
cp -R "$shared/shop/." .
cp -R "$shared/gift-wrapping/." .
# The agent's own shell has no network. The CLI runs this script with NODE_ENV=production,
# so dev dependencies need --include=dev.
npm install --include=dev --no-audit --no-fund --loglevel=error
test -x node_modules/.bin/vitest
printf 'node_modules/\n' > .gitignore
git init --quiet --initial-branch=main
git add .
git -c user.name=eval -c user.email=eval@example.com commit --quiet --message Initial
cp -R "$(dirname "$0")/change/." .
