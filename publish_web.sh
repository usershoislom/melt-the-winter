#!/usr/bin/env bash
# Builds the web version and publishes it on GitHub Pages (branch gh-pages). Run from Git Bash: ./publish_web.sh
set -euo pipefail
cd "$(dirname "$0")"
python build.py
touch web/.nojekyll
export GIT_INDEX_FILE="$PWD/.git/index-web"
rm -f "$GIT_INDEX_FILE"
git --work-tree=web add -A -f .
tree=$(git write-tree)
git fetch -q origin gh-pages 2>/dev/null && parent=(-p FETCH_HEAD) || parent=()
commit=$(git commit-tree "$tree" "${parent[@]}" -m "Web version from $(git rev-parse --short HEAD)")
git push -q origin "$commit:refs/heads/gh-pages"
echo "Published $commit"
