#!/usr/bin/env bash
set -eu
shared="$(dirname "$0")/../shared"
cp -R "$shared/shop/." .
cp -R "$shared/gift-wrapping/." .
printf 'node_modules/\n' > .gitignore
git init --quiet --initial-branch=main
git add .
git -c user.name=eval -c user.email=eval@example.com commit --quiet --message Initial
cp -R "$(dirname "$0")/../plan-verifier-finds-missing/change/." .
cp -R "$(dirname "$0")/change/." .
