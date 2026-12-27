"""Tests for check.sh and the pre-push hook that runs it, with a stand-in for npm that records the scripts it's given."""
import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).parent
NO_COMMIT = "0" * 40


class GatesTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        self.log = self.folder / "npm.log"
        self.log.touch()
        npm = self.folder / "npm"
        npm.write_text(f'#!/bin/sh\necho "$2" >>"{self.log}"\ncase " $FAILING_GATES " in *" $2 "*) exit 1 ;; esac\n')
        npm.chmod(0o755)
        # Git sets GIT_DIR while a hook runs, which would point the git commands below at this repo.
        self.env = {name: value for name, value in os.environ.items() if not name.startswith("GIT_")}
        self.env |= {"PATH": f"{self.folder}:{os.environ['PATH']}", "FAILING_GATES": ""}

    def run_script(self, script, stdin="", **env):
        return subprocess.run(["sh", SCRIPTS / script], cwd=self.folder, env=self.env | env, input=stdin,
                              capture_output=True, text=True)

    def npm_scripts_run(self):
        return sorted(self.log.read_text().split())

    def test_every_gate_in_package_json_runs(self):
        package = json.loads((SCRIPTS.parent / "package.json").read_text())
        gates = [name for name in package["scripts"] if name.startswith("check:")] + ["build"]
        self.assertEqual(self.run_script("check.sh").returncode, 0)
        self.assertEqual(self.npm_scripts_run(), sorted(gates))

    def test_a_failed_gate_stops_no_other_gate(self):
        self.run_script("check.sh")
        gates_run_when_all_pass = self.npm_scripts_run()
        self.log.write_text("")
        self.run_script("check.sh", FAILING_GATES="check:format")
        self.assertEqual(self.npm_scripts_run(), gates_run_when_all_pass)

    def test_the_check_fails_and_names_each_failed_gate(self):
        for gates in ["check:format", "check:lint", "check:format build check:lint"]:
            with self.subTest(gates):
                result = self.run_script("check.sh", FAILING_GATES=gates)
                self.assertEqual((result.returncode, result.stderr), (1, f"Failed: {gates}\n"))

    def test_a_push_that_carries_no_commit_runs_no_gate(self):
        for refs in ["", f"(delete) {NO_COMMIT} refs/heads/a {'1' * 40}\n"]:
            with self.subTest(refs):
                self.assertEqual(self.run_script("git-hooks/pre-push", refs).returncode, 0)
                self.assertEqual(self.npm_scripts_run(), [])

    def test_a_push_that_carries_a_commit_runs_the_gates(self):
        self.assertEqual(self.push_a_commit().returncode, 0)
        self.assertEqual(self.npm_scripts_run(), ["check"])

    def test_a_push_that_carries_a_commit_is_refused_when_a_gate_fails(self):
        self.assertNotEqual(self.push_a_commit(FAILING_GATES="check").returncode, 0)

    def push_a_commit(self, **env):
        def git(*args):
            return subprocess.run(["git", "-c", "user.name=a", "-c", "user.email=a@example.com", *args],
                                  cwd=self.folder, env=self.env, check=True, capture_output=True, text=True).stdout
        git("init", "-q")
        git("commit", "-q", "--allow-empty", "-m", "feat: add a plan")
        refs = f"refs/heads/a {git('rev-parse', 'HEAD').strip()} refs/heads/a {NO_COMMIT}\n"
        return self.run_script("git-hooks/pre-push", refs, **env)


if __name__ == "__main__":
    unittest.main()
