#!/bin/sh
# Claude Code hook, run after Edit and Write: formats the file with Prettier, so `prettier --check` doesn't fail later.
# The file may be in another checkout than the session's, such as a worktree, so it's formatted from its own checkout,
# with that checkout's Prettier and config. A file outside any checkout, such as a memory file, stays as written.
# Reads the hook's JSON payload on stdin. Stays silent and exits 0 even when Prettier fails: a file can be unparseable
# partway through several edits, and tsc, eslint and `npm run check` report a broken file anyway.
file=$(jq -r '.tool_input.file_path')
root=$(git -C "$(dirname "$file")" rev-parse --show-toplevel 2>/dev/null) || exit 0
[ -x "$root/node_modules/.bin/prettier" ] || exit 0
(cd "$root" && node_modules/.bin/prettier --write --ignore-unknown --log-level silent "$file")
exit 0
