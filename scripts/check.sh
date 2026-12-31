#!/bin/sh
# Every local gate, in two lanes: ESLint takes longer than all the others together, so it runs beside them. More lanes
# would finish no sooner, and would use more memory. Every gate runs, even after one fails, and the last line says that
# all passed or names the gates that failed. Each gate is a script in package.json, where Knip looks for the packages
# the gates use.
lint_output=$(mktemp)
npm run check:lint >"$lint_output" 2>&1 &
lint_pid=$!
trap 'kill "$lint_pid" 2>/dev/null; rm -f "$lint_output"' EXIT
trap 'exit 1' HUP INT TERM

failed_gates=
for gate in check:format check:unused-code build check:tests check:frozen-versions check:scripts; do
  npm run "$gate" || failed_gates="$failed_gates $gate"
done
wait "$lint_pid" || failed_gates="$failed_gates check:lint"
cat "$lint_output"
[ -z "$failed_gates" ] || { echo "Failed:$failed_gates" >&2; exit 1; }
echo "All gates passed."
