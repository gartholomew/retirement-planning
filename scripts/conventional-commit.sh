#!/bin/sh
# Check that a commit subject or pull request title is a Conventional Commit (see AGENTS.md).
# The commit-msg hook and CI's pull request title check both run this, so one regex serves both.
# `!` marks a change that bumps the schema version.
types='build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test'
printf '%s\n' "$1" | grep -Eq "^($types)(\([a-z]+\))?!?: [a-z]" && exit 0
echo "Not a Conventional Commit: $1" >&2
echo "Write 'type(scope): summary', the scope optional and one lowercase word, the summary imperative and starting lowercase." >&2
exit 1
