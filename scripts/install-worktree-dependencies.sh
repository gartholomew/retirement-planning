#!/bin/sh
# Claude Code hook, run on SessionStart and after EnterWorktree: installs node_modules in a checkout that has none, or
# only part of one.
# Claude Code creates worktrees with git hooks turned off, so scripts/git-hooks/post-checkout never runs for them.
# The hook runs this copy from the checkout it lands in: $CLAUDE_PROJECT_DIR is where the session started, which may
# be a main checkout too old to have it.
# Reads the hook's JSON payload on stdin. npm's output stays out of the session; a failure becomes one line of context.
payload=$(cat)
event=$(printf '%s' "$payload" | jq -r '.hook_event_name')
dir=$(printf '%s' "$payload" | jq -r '.tool_response.worktreePath // .cwd')
# A session started in a subfolder still installs at the checkout's root, never in the subfolder.
root=$(git -C "$dir" rev-parse --show-toplevel 2>/dev/null) || exit 0
# npm writes node_modules/.package-lock.json once an install finishes, so an install cut short still gets redone.
[ -f "$root/node_modules/.package-lock.json" ] && exit 0
(cd "$root" && npm ci --no-audit --no-fund >/dev/null 2>&1) && exit 0
jq -n --arg event "$event" --arg root "$root" \
  '{hookSpecificOutput: {hookEventName: $event, additionalContext: "npm ci failed in \($root); run it before npm run check."}}'
