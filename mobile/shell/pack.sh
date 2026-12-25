#!/usr/bin/env bash
# Builds both web apps, on the real store, and packs each into its Android shell.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf demo/dist
REAL=1 EXPO_PUBLIC_SAMPLE_PHOTOS=/photos bash demo/build.sh
for x in buyer:shop owner:owner; do
  to="shell/app/src/${x%%:*}/assets/www"
  rm -rf "$to"; mkdir -p "$to"
  cp -r "demo/dist/${x##*:}" "$to/"
  cp -r demo/dist/photos "$to/"
  rm -rf "$to/${x##*:}"/cut/kit-* # 43 MB: the app fetches it once from the owners' site (apps/owner/src/lib/kit.web.ts)
  rm -f "$to/${x##*:}"/_headers "$to/${x##*:}"/_redirects
done
