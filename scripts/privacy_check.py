#!/usr/bin/env python3
"""Privacy check: keep a real household's details out of what this repo publishes.

Checks text against a denylist that lives outside the repo, one term per line.
Blank lines and lines starting with # are skipped. Matching ignores case and
matches whole words only. A hit reports the denylist line number, never the
term, so the term stays out of transcripts and terminal logs.

Denylist: $RP_PRIVACY_DENYLIST, else ~/.config/retirement-planning/denylist.txt.
When it is missing, the check blocks. Creating it, empty if need be, opts a machine in.

Two modes:
  privacy_check.py         Check text on stdin; exit 1 on a hit or a missing denylist.
                           Used by scripts/git-hooks.
  privacy_check.py --hook  Check a Claude Code PreToolUse payload on stdin; exit 2 on a hit,
                           a missing denylist or a crash, which blocks the tool call.
                           Checks what would be published:
                           gh and git commit/tag commands, the files they read a body or
                           message from, and Write or Edit content for files in the repo.

Setup on a new clone:
  git config core.hooksPath scripts/git-hooks
  mkdir -p ~/.config/retirement-planning && touch ~/.config/retirement-planning/denylist.txt
"""
import json
import os
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
DENYLIST = Path(os.environ.get("RP_PRIVACY_DENYLIST",
                               Path.home() / ".config" / "retirement-planning" / "denylist.txt"))

# Commands whose text, or the files they read, can end up on GitHub.
PUBLISHING = re.compile(r"(?:^|[\s;&|(])gh\s|\bgit\s+(?:commit|tag)\b")
# Arguments naming a file a command reads its body or message from, including `cat FILE` and `< FILE`.
FILE_ARGS = re.compile(r"(?:(?:--body-file|--input|--file|-F|\bcat)[=\s]+|(?<!<)<(?!<)\s*)(\S+)|=@(\S+)")
# cd and git -C targets, and NAME=/path assignments: local paths that are never published.
LOCAL_PATH = re.compile(r"(?:\bcd|(?<!\S)-C)\s+\S+|\b\w+=['\"]?[/~]\S*")
ASSIGNMENT = re.compile(r"\b([A-Za-z_]\w*)=(\S+)")
VARIABLE = re.compile(r"\$\{?(\w+)\}?")


def load_denylist():
    """The denylist's terms with their line numbers, or None when there is no denylist."""
    if not DENYLIST.is_file():
        return None
    terms = []
    for number, line in enumerate(DENYLIST.read_text(encoding="utf-8-sig").splitlines(), start=1):
        term = line.strip()
        if term and not term.startswith("#"):
            terms.append((number, re.compile(rf"(?<!\w){re.escape(term)}(?!\w)", re.IGNORECASE)))
    return terms


def first_hit(terms, text):
    return next((number for number, pattern in terms if pattern.search(text)), None)


def without_local_paths(command):
    # Paths in argument positions stay on this machine and can hold an owner's name; paths in a body are checked.
    command = FILE_ARGS.sub(lambda m: " " if re.search(r"/|=@", m.group(0)) else m.group(0), command)
    return LOCAL_PATH.sub(" ", command)


def files_read_by(command, cwd):
    # Resolves simple NAME=value assignments made earlier in the same command, such as S=/tmp/x.
    variables = {name: value.strip("'\"") for name, value in ASSIGNMENT.findall(command)}
    for match in FILE_ARGS.finditer(command):
        raw = (match.group(1) or match.group(2)).strip("'\"()").split("=@", 1)[-1]
        expanded = VARIABLE.sub(lambda m: variables.get(m.group(1), os.environ.get(m.group(1), m.group(0))), raw)
        path = Path(cwd, os.path.expanduser(expanded))
        if path.is_file():
            yield path


def hook_texts(payload):
    """Yield (label, text) for whatever this tool call would publish."""
    tool, args = payload.get("tool_name"), payload.get("tool_input") or {}
    if tool == "Bash":
        command = args.get("command", "")
        if PUBLISHING.search(command):
            yield "command", without_local_paths(command)
            for path in files_read_by(command, payload.get("cwd") or os.getcwd()):
                yield f"file {path}", path.read_text(encoding="utf-8", errors="replace")
    elif tool in ("Write", "Edit"):
        path = Path(args.get("file_path", "")).resolve()
        if path.is_relative_to(REPO):
            yield f"content for {path.relative_to(REPO)}", args.get("content") or args.get("new_string") or ""


def check_text(terms, text):
    if terms is None:
        print(f"privacy check: no denylist at {DENYLIST}. {OPT_IN}", file=sys.stderr)
        return 1
    line = first_hit(terms, text)
    if line:
        print(f"privacy check: denylist line {line} matched", file=sys.stderr)
        return 1
    return 0


def check_hook(terms, payload):
    for label, text in hook_texts(payload):
        if terms is None:
            print(f"Blocked by scripts/privacy_check.py: no denylist at {DENYLIST} to check the {label} against. "
                  f"{OPT_IN}", file=sys.stderr)
            return 2
        line = first_hit(terms, text)
        if line:
            print(f"Blocked by scripts/privacy_check.py: denylist line {line} matches the {label}. "
                  "Remove or generalize the private detail and retry.", file=sys.stderr)
            return 2
    return 0


def main():
    if "--hook" not in sys.argv[1:]:
        # A crash here exits 1, which the git hooks already treat as a block.
        return check_text(load_denylist(), sys.stdin.read())
    try:
        return check_hook(load_denylist(), json.load(sys.stdin))
    except Exception as crash:
        # Claude Code lets a tool call through on any exit code but 2.
        # Printing only the exception's type keeps the checked text out of the log.
        print(f"Blocked by scripts/privacy_check.py: it crashed with {type(crash).__name__}.", file=sys.stderr)
        return 2


OPT_IN = "Create it, empty if need be, to opt this machine in."


if __name__ == "__main__":
    sys.exit(main())
