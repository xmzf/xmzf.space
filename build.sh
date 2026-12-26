#!/bin/sh
# Pages publishes the checked-in static files from the repository root.
set -eu
cd "$(dirname "$0")"
(cd app && npm ci && npm run build)
rm -rf _astro brands work en
cp -R app/dist/. .
