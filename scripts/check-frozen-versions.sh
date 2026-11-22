#!/bin/sh
# A committed schema version's snapshot and fixture never change: plans already stored depend on that shape.
# Fails when a file under src/plan/versions differs from the merge base with main other than by being added.
base=$(git merge-base HEAD origin/main) || {
  echo "Frozen versions check: can't find the merge base with origin/main." >&2
  exit 1
}
changed=$(git diff --name-only --diff-filter=DMRT "$base" -- src/plan/versions)
if [ -n "$changed" ]; then
  echo "Committed schema versions are never edited. Add a new version instead of changing:" >&2
  echo "$changed" >&2
  exit 1
fi
