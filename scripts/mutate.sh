#!/bin/sh
# Breaks the code one small change at a time, runs the tests that reach each break, and lists the breaks no test catches.
# It leaves out the kinds of break that stryker.config.js skips.
#   npm run mutate                      the tracked engine files changed since origin/main
#   npm run mutate -- <file or glob>…   the files named, tests aside
if [ $# = 0 ]; then
  base=$(git merge-base HEAD origin/main) || exit 1
  files=$(git diff --name-only --diff-filter=d "$base" -- 'src/engine/*.ts' ':(exclude)*.test.ts') || exit 1
  # Unquoted, so each file is an argument of its own.
  set -- $files
  if [ $# = 0 ]; then
    echo "No tracked engine file has changed since origin/main."
    exit 0
  fi
fi
# Stryker takes the files as one list with commas.
IFS=,
exec stryker run --mutate "$*,!src/**/*.test.ts"
