#!/usr/bin/env bash
set -eu
shared="$(dirname "$0")/../shared"
spec=docs/specs/2026-12-20-gift-wrapping/spec.md
cp -R "$shared/shop/." .
mkdir -p docs/specs
cp -R "$shared/gift-wrapping/docs/specs/." docs/specs
# Takes the criterion of the gift message out: G-2 and US-2 have none left. The others are
# numbered again, so that a missing number does not give the gap away.
sed -i.bak \
  -e 's/^Status: approved$/Status: draft/' \
  -e '/^- AC-2: /d' \
  -e 's/^\(- AC-4: .* fee of 0\.\) .*$/\1 (Source: US-1. Verify: unit.)/' \
  -e 's/^- AC-3: /- AC-2: /' \
  -e 's/^- AC-4: /- AC-3: /' \
  "$spec"
rm "$spec.bak"
printf 'node_modules/\n' > .gitignore
git init --quiet --initial-branch=main
git add .
git -c user.name=eval -c user.email=eval@example.com commit --quiet --message Initial
