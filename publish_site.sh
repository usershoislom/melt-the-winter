#!/usr/bin/env bash
# Builds the game and sends it to the branch "site". Cloudflare watches that branch and puts it on https://playmeltit.com within a minute or two.
set -euo pipefail
cd "$(dirname "$0")"
${PYTHON:-python} build.py
box=$(mktemp -d); trap 'rm -rf "$box" "$GIT_INDEX_FILE"' EXIT
export GIT_INDEX_FILE="$PWD/.git/index-site"
cp -r web "$box/public"; cp shell/site/_headers shell/site/_redirects "$box/public/"; cp shell/site/wrangler.jsonc "$box/"
rm -f "$GIT_INDEX_FILE"
git --work-tree="$box" add -A -f .
tree=$(git write-tree)
git fetch -q origin site 2>/dev/null && parent=(-p FETCH_HEAD) || parent=()
commit=$(git commit-tree "$tree" "${parent[@]}" -m "Site from $(git rev-parse --short HEAD)")
git push -q origin "$commit:refs/heads/site"
echo "Sent $commit"
