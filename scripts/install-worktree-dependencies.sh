#!/bin/sh
# Claude Code hook, run on SessionStart and after EnterWorktree: runs refresh-dependencies.sh, which installs
# node_modules if it's missing, incomplete or older than package-lock.json.
# Claude Code creates worktrees with git hooks turned off, so scripts/git-hooks/post-checkout never runs for them.
# The hook runs this copy from the checkout it lands in: $CLAUDE_PROJECT_DIR is where the session started, which may
# be a main checkout too old to have it.
# Reads the hook's JSON payload on stdin. npm's output stays out of the session; a failure becomes one line of context.
payload=$(cat)
event=$(printf '%s' "$payload" | jq -r '.hook_event_name')
dir=$(printf '%s' "$payload" | jq -r '.tool_response.worktreePath // .cwd')
# A session started in a subfolder still installs at the checkout's root, never in the subfolder.
root=$(git -C "$dir" rev-parse --show-toplevel 2>/dev/null) || exit 0
(cd "$root" && sh "$(dirname "$0")/refresh-dependencies.sh" >/dev/null 2>&1) && exit 0
jq -n --arg event "$event" --arg root "$root" \
  '{hookSpecificOutput: {hookEventName: $event, additionalContext: "Installing node_modules failed in \($root); run npm ci once online, before npm run check."}}'
