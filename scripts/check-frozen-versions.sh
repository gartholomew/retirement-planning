#!/bin/sh
# A committed schema version's snapshot, fixture and upgrade never change: plans already stored depend on them. Nor do
# a committed link version's snapshots and fixture: links already sent depend on them.
# Fails when a file under src/storedPlan/versions or src/planLink/versions, tests aside, differs from the merge base
# with the pull request's base branch (main outside a pull request) other than by being added. In a stack, a layer's
# base is the layer below, so an edit to a version a lower layer adds fails here at once, not after that layer merges.
target=origin/${GITHUB_BASE_REF:-main}
base=$(git merge-base HEAD "$target") || {
  echo "Frozen versions check: can't find the merge base with $target." >&2
  exit 1
}
changed=$(git diff --name-only --diff-filter=DMRT "$base" -- src/storedPlan/versions src/planLink/versions ':(exclude)src/storedPlan/versions/*/*.test.ts')
if [ -n "$changed" ]; then
  echo "Committed schema and link versions are never edited. Add a new version instead of changing:" >&2
  echo "$changed" >&2
  exit 1
fi
