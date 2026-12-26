#!/bin/sh
# Every local gate, in two lanes: ESLint takes longer than all the others together, so it runs beside them. More lanes
# would finish no sooner, and would use more memory. The gates are listed in package.json, where Knip looks for the
# packages they use.
lint_output=$(mktemp)
npm run check:lint >"$lint_output" 2>&1 &
lint_pid=$!
trap 'kill "$lint_pid" 2>/dev/null; rm -f "$lint_output"' EXIT
trap 'exit 1' HUP INT TERM

status=0
npm run check:no-lint || status=1
wait "$lint_pid" || status=1
cat "$lint_output"
exit $status
