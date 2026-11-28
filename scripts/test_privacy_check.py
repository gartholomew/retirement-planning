"""Tests for privacy_check.py. Run: python3 -m unittest scripts/test_privacy_check.py"""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("privacy_check.py")
REPO = SCRIPT.resolve().parent.parent


class PrivacyCheckTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.tmp = Path(tmp.name)
        self.denylist = self.tmp / "denylist.txt"
        self.denylist.write_text("# fictional terms\n\nZebulon\nQuillfeather Ltd\n")

    def run_check(self, stdin, *args, env=None):
        env = {**os.environ, "RP_PRIVACY_DENYLIST": str(self.denylist), **(env or {})}
        return subprocess.run([sys.executable, str(SCRIPT), *args],
                              input=stdin, env=env, capture_output=True, text=True)

    def run_hook(self, tool, env=None, **tool_input):
        payload = {"tool_name": tool, "tool_input": tool_input, "cwd": str(self.tmp)}
        return self.run_check(json.dumps(payload), "--hook", env=env)

    def test_text_mode_matches_whole_words_ignoring_case(self):
        self.assertEqual(self.run_check("notes on zebulon").returncode, 1)
        self.assertEqual(self.run_check("works at QUILLFEATHER LTD.").returncode, 1)
        self.assertEqual(self.run_check("a zebulonian zebra").returncode, 0)

    def test_block_names_the_denylist_line_not_the_term(self):
        result = self.run_hook("Bash", command="gh issue comment 1 --body 'thanks, Zebulon'")
        self.assertEqual(result.returncode, 2)
        self.assertIn("denylist line 3", result.stderr)
        self.assertNotIn("Zebulon", result.stderr)

    def test_hook_ignores_commands_that_publish_nothing(self):
        self.assertEqual(self.run_hook("Bash", command="grep -r Zebulon notes/").returncode, 0)

    def test_hook_reads_body_files_however_they_are_passed(self):
        (self.tmp / "body.md").write_text("Thanks, Zebulon.")
        for publish in ("gh issue comment 1 --body-file $S/body.md",
                        "gh api repos/o/r/issues/comments/1 -F body=@$S/body.md",
                        "cat $S/body.md | gh issue comment 1 --body-file -",
                        "gh issue comment 1 --body-file - < $S/body.md",
                        'gh issue comment 1 --body "$(cat $S/body.md)"'):
            with self.subTest(publish):
                self.assertEqual(self.run_hook("Bash", command=f"S={self.tmp} && {publish}").returncode, 2)

    def test_hook_skips_paths_in_argument_positions(self):
        command = "cd /srv/Zebulon && S=/srv/Zebulon/t && gh issue comment 1 --body-file /srv/Zebulon/b.md"
        self.assertEqual(self.run_hook("Bash", command=command).returncode, 0)

    def test_hook_checks_paths_inside_a_published_body(self):
        command = 'gh issue comment 1 --body "Draft at /tmp/Zebulon/notes.md"'
        self.assertEqual(self.run_hook("Bash", command=command).returncode, 2)

    def test_hook_checks_file_edits_inside_the_repo_only(self):
        inside = self.run_hook("Edit", file_path=str(REPO / "notes.md"), old_string="x", new_string="Zebulon")
        outside = self.run_hook("Write", file_path=str(self.tmp / "notes.md"), content="Zebulon")
        self.assertEqual((inside.returncode, outside.returncode), (2, 0))

    def test_missing_denylist_blocks_text(self):
        self.denylist.unlink()
        result = self.run_check("nothing private here")
        self.assertEqual(result.returncode, 1)
        self.assertIn("no denylist", result.stderr)

    def test_missing_denylist_blocks_only_what_the_hook_would_publish(self):
        self.denylist.unlink()
        publishing = self.run_hook("Bash", command="gh issue comment 1 --body 'nothing private here'")
        local = self.run_hook("Bash", command="ls notes/")
        self.assertEqual((publishing.returncode, local.returncode), (2, 0))
        self.assertIn("no denylist", publishing.stderr)

    def test_empty_denylist_lets_everything_through(self):
        self.denylist.write_text("")
        self.assertEqual(self.run_check("Zebulon").returncode, 0)

    def test_hook_blocks_when_it_crashes(self):
        result = self.run_check("not a hook payload", "--hook")
        self.assertEqual(result.returncode, 2)
        self.assertIn("crashed with JSONDecodeError", result.stderr)


if __name__ == "__main__":
    unittest.main()
