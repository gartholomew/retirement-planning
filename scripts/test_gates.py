"""Tests for check.sh and the pre-push hook that runs it, with a stand-in for npm that records the scripts it's given."""
import json
import unittest

from npm_stand_in import SCRIPTS, NpmStandInTestCase

NO_COMMIT = "0" * 40


class GatesTest(NpmStandInTestCase):
    npm_body = 'case " $FAILING_GATES " in *" $2 "*) exit 1 ;; esac'

    def npm_scripts_run(self):
        return sorted(command.removeprefix("run ") for command in self.recorded_commands())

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

    def test_a_check_that_passes_says_so_on_its_last_line(self):
        self.assertEqual(self.run_script("check.sh").stdout.splitlines()[-1:], ["All gates passed."])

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
        self.git("init", "-q")
        self.git("commit", "-q", "--allow-empty", "-m", "feat: add a plan")
        refs = f"refs/heads/a {self.git('rev-parse', 'HEAD').strip()} refs/heads/a {NO_COMMIT}\n"
        return self.run_script("git-hooks/pre-push", refs, **env)


if __name__ == "__main__":
    unittest.main()
