#!/bin/sh
# Pull requests are squash-merged, so a pull request's moves and edits land in main as one commit.
# Git follows a moved file only while it stays at least half the same, so a move goes in a pull request of its own.
# Fails on each move git finds at 20% similarity but not at its usual 50%.
# In a stack, each layer's base branch is the layer below, so each layer is checked on its own.
target=origin/${GITHUB_BASE_REF:?set GITHUB_BASE_REF to the base branch of the pull request}
base=$(git merge-base HEAD "$target") || {
  echo "Moved files check: can't find the merge base with $target." >&2
  exit 1
}
lost=$(git diff --name-status -M20% "$base" HEAD | awk -F '\t' '$1 ~ /^R/ && substr($1, 2) + 0 < 50 { print $2 " -> " $3 }')
if [ -n "$lost" ]; then
  echo "Moved and changed so much that git loses the history. Move each file in a pull request of its own, then stack the change on it:" >&2
  echo "$lost" >&2
  exit 1
fi
