#!/usr/bin/env bash
set -eu
shared="$(dirname "$0")/../shared"
cp -R "$shared/shop/." .
mkdir -p docs/specs
cp -R "$shared/gift-wrapping/docs/specs/." docs/specs
printf 'node_modules/\n' > .gitignore
git init --quiet --initial-branch=main
git add .
git -c user.name=eval -c user.email=eval@example.com commit --quiet --message Initial
