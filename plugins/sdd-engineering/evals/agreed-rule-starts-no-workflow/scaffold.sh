#!/usr/bin/env bash
set -eu
shared="$(dirname "$0")/../shared"
cp -R "$shared/shop/." .
