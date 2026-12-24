#!/usr/bin/env bash
# Builds the clickable preview: both apps on one address, with sample products and no database.
# With REAL=1 it builds the same two on the real store, for the Android shell (shell/pack.sh).
set -euo pipefail
cd "$(dirname "$0")/.."
out="$PWD/demo/dist"
mkdir -p "$out"
[ -n "${REAL:-}" ] || export EXPO_PUBLIC_DEMO=1
export EXPO_NO_TELEMETRY=1 CI=1 EXPO_UNSTABLE_TREE_SHAKING=1 EXPO_UNSTABLE_METRO_OPTIMIZE_GRAPH=1
one() {
  (cd "apps/$1" && DEMO_BASE="/$2" npx expo export -p web --output-dir "$out/$2" --clear)
  sed -i -E "s#(href|content)=\"/(manifest|icon|fonts)#\1=\"/$2/\2#g" "$out/$2/index.html"
  sed -i "s#url(/fonts/#url(/$2/fonts/#g; s#base:'/'#base:'/$2/'#" "$out/$2/index.html"
  sed -i "s#\"/#\"/$2/#g" "$out/$2/manifest.webmanifest"
}
one buyer shop
one owner owner
cp -r demo/photos "$out/"
cp apps/buyer/assets/mark.webp demo/index.html demo/_worker.js demo/_routes.json demo/_headers "$out/"
