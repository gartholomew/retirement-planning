#!/bin/sh
# Breaks the code one small change at a time, runs the tests that reach each break, and lists the breaks no test catches.
# It leaves out the kinds of break that stryker.config.js skips.
#   npm run mutate                      the lines added or edited since origin/main in tracked engine files
#   npm run mutate -- <file or glob>…   the whole of the files named, tests aside
# Without a file named, it leaves out a break that also covers an unchanged line, such as one of a condition that runs
# over several lines, and the code behind a test that changed when the code didn't. Name the file for those.
if [ $# = 0 ]; then
  base=$(git merge-base HEAD origin/main) || exit 1
  # All of src, so that a file moved into the engine is compared with the file it was. The options keep a user's Git
  # settings from changing the lines listed.
  diff=$(git diff --no-color --no-ext-diff --no-prefix --inter-hunk-context=0 -M -l0 -U0 "$base" -- src) || exit 1
  # A hunk header, such as `@@ -4,2 +6,3 @@`, says where its new lines start and how many there are, with no number for
  # one line. This prints `<file>:6-8` for it, and nothing for a hunk with 0 new lines, which only deletes.
  # Unquoted, so each range is an argument of its own.
  set -- $(printf '%s\n' "$diff" | awk '
    /^\+\+\+ / { file = $2 }
    /^@@ / && file ~ /^src\/engine\/.*\.ts$/ && file !~ /\.test\.ts$/ {
      has_line_count = split($3, new_lines, /[+,]/) == 3
      first_line = new_lines[2]
      line_count = has_line_count ? new_lines[3] : 1
      last_line = first_line + line_count - 1
      if (line_count > 0) print file ":" first_line "-" last_line
    }')
  if [ $# = 0 ]; then
    echo "No line has been added or edited in a tracked engine file since origin/main."
    exit 0
  fi
fi
# Stryker takes the files and line ranges as one list with commas.
IFS=,
exec stryker run --mutate "$*,!src/**/*.test.ts"
