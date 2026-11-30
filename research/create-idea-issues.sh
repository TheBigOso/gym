#!/usr/bin/env bash
# Creates one GitHub issue per idea in research/idea-tickets.md, labelled idea + needs-approval, no milestone.
# Run from the gym repo folder:  bash research/create-idea-issues.sh
set -euo pipefail
REPO="${REPO:-TheBigOso/gym}"
FILE="${1:-research/idea-tickets.md}"
gh label create idea --repo "$REPO" --color fbca04 2>/dev/null || true
gh label create needs-approval --repo "$REPO" --color d93f0b 2>/dev/null || true
tmp=$(mktemp -d)
awk -v d="$tmp" '/^## IDEA-/{n++; f=sprintf("%s/t%02d.md",d,n)} f{print > f}' "$FILE"
for f in "$tmp"/t*.md; do
  title=$(head -1 "$f" | sed 's/^## //')
  tail -n +2 "$f" > "$tmp/body.md"
  gh issue create --repo "$REPO" --title "$title" --body-file "$tmp/body.md" --label idea --label needs-approval
  echo "created: $title"
done
rm -rf "$tmp"
