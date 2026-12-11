#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
remote=https://github.com/reimage-demo/burlington-dentist.git
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
git clone --quiet --depth=1 --branch gh-pages "$remote" "$stage"
python3 scripts/prepare_publish.py --base-path /burlington-dentist
unset VITE_CONVEX_URL
npm run build:apps
touch dist/.nojekyll
rsync -a --delete --exclude=.git --exclude=CNAME dist/ "$stage/"
git -C "$stage" add -A
if ! git -C "$stage" diff --cached --quiet; then
  git -C "$stage" -c user.name=reimage-demo -c user.email=reimage-demo@users.noreply.github.com commit -qm "Publish Dr. Brenner website and staff portal"
  git -C "$stage" push origin HEAD:gh-pages
fi
