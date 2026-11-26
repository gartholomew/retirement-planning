"""Tests for check-moved-files.sh. Run: python3 -m unittest scripts/test_check_moved_files.py"""
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check-moved-files.sh")
# Lines of about the same length, so the share of lines a move keeps is about git's similarity score.
ORIGINAL = [f"export const rule{i} = {i} * 1_000; // the rule for case {i}\n" for i in range(10)]
REWRITTEN = [f"export const other{i} = {i} + 7; // a different rule, case {i}\n" for i in range(10)]
GIT_IDENTITY = {"GIT_AUTHOR_NAME": "Test", "GIT_AUTHOR_EMAIL": "test@example.invalid",
                "GIT_COMMITTER_NAME": "Test", "GIT_COMMITTER_EMAIL": "test@example.invalid"}


class MovedFilesCheckTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.repo = Path(directory.name)
        self.git("init", "-q", "-b", "main")
        (self.repo / "rules.ts").write_text("".join(ORIGINAL))
        self.commit()
        self.git("update-ref", "refs/remotes/origin/main", "HEAD")

    def test_passes_a_move_that_keeps_most_of_the_file(self):
        self.move()
        self.rewrite(lines_kept=9)
        self.commit()
        self.assertEqual(self.check().returncode, 0)

    def test_fails_a_move_that_keeps_under_half_of_the_file(self):
        self.move()
        self.rewrite(lines_kept=4)
        self.commit()
        result = self.check()
        self.assertEqual(result.returncode, 1)
        self.assertIn("rules.ts -> engine/rules.ts", result.stderr)

    def test_fails_a_move_and_a_rewrite_in_separate_commits(self):
        # Squash-merging the pull request makes the two one commit.
        self.move()
        self.commit()
        self.rewrite(lines_kept=4)
        self.commit()
        result = self.check()
        self.assertEqual(result.returncode, 1)
        self.assertIn("rules.ts -> engine/rules.ts", result.stderr)

    def move(self):
        (self.repo / "engine").mkdir()
        self.git("mv", "rules.ts", "engine/rules.ts")

    def rewrite(self, lines_kept):
        (self.repo / "engine/rules.ts").write_text("".join(ORIGINAL[:lines_kept] + REWRITTEN[lines_kept:]))

    def commit(self):
        self.git("add", "-A")
        self.git("commit", "-q", "-m", "change")

    def check(self):
        return subprocess.run(["sh", SCRIPT], cwd=self.repo, capture_output=True, text=True,
                              env={**os.environ, "GITHUB_BASE_REF": "main"})

    def git(self, *args):
        subprocess.run(["git", "-c", "core.hooksPath=/dev/null", "-c", "commit.gpgsign=false", *args],
                       cwd=self.repo, check=True, env={**os.environ, **GIT_IDENTITY})
