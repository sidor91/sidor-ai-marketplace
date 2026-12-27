#!/usr/bin/env bash
set -eu
shared="$(dirname "$0")/../shared"
cp -R "$shared/shop/." .
cp -R "$shared/gift-wrapping/." .
sed -i.bak 's/^Status: approved$/Status: draft/' docs/plans/gift-wrapping.md
rm docs/plans/gift-wrapping.md.bak
printf 'node_modules/\n' > .gitignore
git init --quiet --initial-branch=main
git add .
git -c user.name=eval -c user.email=eval@example.com commit --quiet --message Initial
