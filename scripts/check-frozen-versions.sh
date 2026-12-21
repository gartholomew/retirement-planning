#!/bin/sh
# A committed schema version's snapshot, fixture and upgrade never change: plans already stored depend on them.
# Fails when a file under src/plan/versions or src/storedPlan/versions, tests aside, differs from the merge base with
# the pull request's base branch (main outside a pull request) other than by being added. In a stack, a layer's base
# is the layer below, so an edit to a version a lower layer adds fails here at once, not after that layer merges.
# TODO(https://github.com/gartholomew/retirement-planning/issues/247): shortcut: a file under src/plan/versions may
# also move to the same path under src/storedPlan/versions when its only change is @/plan/ becoming @/storedPlan/;
# allow only additions, under src/storedPlan/versions alone.
target=origin/${GITHUB_BASE_REF:-main}
base=$(git merge-base HEAD "$target") || {
  echo "Frozen versions check: can't find the merge base with $target." >&2
  exit 1
}
changed=$(git diff --name-only --no-renames --diff-filter=DMT "$base" -- src/plan/versions src/storedPlan/versions ':(exclude)src/plan/versions/*/*.test.ts' ':(exclude)src/storedPlan/versions/*/*.test.ts')
edited=$(for path in $changed; do
  case $path in
  src/plan/*)
    [ ! -e "$path" ] &&
      git show "$base:$path" | sed 's|@/plan/|@/storedPlan/|g' | cmp -s - "src/storedPlan/${path#src/plan/}" ||
      echo "$path"
    ;;
  *) echo "$path" ;;
  esac
done)
if [ -n "$edited" ]; then
  echo "Committed schema versions are never edited. Add a new version instead of changing:" >&2
  echo "$edited" >&2
  exit 1
fi
