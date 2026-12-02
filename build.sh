#!/bin/sh
# Builds the React app and copies the output to the repository root, which is
# what the static host serves.
#
#   cd app && npm ci && npm run build
#
# iSH cannot install into /var/minis (no symlinks), so build in /tmp there:
#   cp -R app /tmp/xmzf-build && cd /tmp/xmzf-build && npm ci && npm run build
#   rm -rf ../xmzf-repo/assets ../xmzf-repo/img
#   cp -R dist/* ../xmzf-repo/
set -e
cd "$(dirname "$0")/app"
npm ci
npm run build
cd ..
rm -rf assets img
cp -R app/dist/assets .
cp -R app/dist/img .
cp app/dist/index.html .
echo "built: $(ls -la index.html assets | head -5)"
