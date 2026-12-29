#!/bin/sh
# A committed schema version's snapshot, fixture and upgrade never change: plans already stored depend on them. Nor do
# a committed link version's snapshots and fixture: links already sent depend on them.
# Fails when a file under src/storedPlan/versions or src/planLink/versions, tests aside, differs from the merge base
# with the pull request's base branch (main outside a pull request) other than by being added. In a stack, a layer's
# base is the layer below, so an edit to a version a lower layer adds fails here at once, not after that layer merges.
# TODO(https://github.com/gartholomew/retirement-planning/issues/421): shortcut: lets the upgrades to versions 2, 3, 4 and
# 9 change once, to exactly the contents with these hashes; allow only additions.
target=origin/${GITHUB_BASE_REF:-main}
base=$(git merge-base HEAD "$target") || {
  echo "Frozen versions check: can't find the merge base with $target." >&2
  exit 1
}
changed=$(git diff --name-only --diff-filter=DMRT "$base" -- src/storedPlan/versions src/planLink/versions ':(exclude)src/storedPlan/versions/*/*.test.ts')
disallowed=$(for path in $changed; do
  case "$path $(git hash-object "$path" 2>/dev/null)" in
  "src/storedPlan/versions/v2/upgrade.ts da0df9eae1ddbc35d2b6e924e76ab8f868483380" | \
  "src/storedPlan/versions/v3/upgrade.ts 9e7586671928ac05865b32a648377cd151c84c92" | \
  "src/storedPlan/versions/v4/upgrade.ts c2c6acaa3ec23f22124573a12e4155c06a3e86e3" | \
  "src/storedPlan/versions/v9/upgrade.ts 1eabc1dc3223c1a485715cd9453a8360bbbb0c3a") ;;
  *) echo "$path" ;;
  esac
done)
if [ -n "$disallowed" ]; then
  echo "Committed schema and link versions are never edited. Add a new version instead of changing:" >&2
  echo "$disallowed" >&2
  exit 1
fi
