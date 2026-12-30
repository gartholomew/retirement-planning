"""Tests for conventional-commit.sh. Run: python3 -m unittest scripts/test_conventional_commit.py"""
import subprocess
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("conventional-commit.sh")


def is_accepted(subject):
    return subprocess.run([SCRIPT, subject], capture_output=True).returncode == 0


class ConventionalCommitTest(unittest.TestCase):
    def test_accepts_type_optional_scope_and_lowercase_summary(self):
        for subject in ["docs(glossary): add plan link", "fix: round ties up", "feat!: bump the schema version",
                        "refactor(engine)!: split the rule book"]:
            with self.subTest(subject):
                self.assertTrue(is_accepted(subject))

    def test_rejects_anything_else(self):
        for subject in ["Fix: round ties up", "feature: add plan link", "feat: Add plan link", "feat:add plan link",
                        "feat(Glossary): add plan link", "feat(plan link): add", "feat(): add plan link",
                        "add plan link", ""]:
            with self.subTest(subject):
                self.assertFalse(is_accepted(subject))
