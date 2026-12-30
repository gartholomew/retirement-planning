"""Tests for the scripts and Git hooks that install node_modules, with a stand-in for npm that records each install."""
import json
import os
import unittest

from npm_stand_in import SCRIPTS, NpmStandInTestCase

CLEAN_INSTALL = "ci --no-audit --no-fund"
INCREMENTAL_INSTALL = "install --no-save --no-audit --no-fund"


class RefreshDependenciesTest(NpmStandInTestCase):
    # Installs what package-lock.json lists. The pause gives the next file Git writes a later time than the install.
    npm_body = """[ -z "$NPM_FAILS" ] || exit 1
mkdir -p node_modules && cp package-lock.json node_modules/.package-lock.json && sleep 0.02"""

    def setUp(self):
        super().setUp()
        self.package_lock = self.folder / "package-lock.json"
        self.installed_package_lock = self.folder / "node_modules/.package-lock.json"
        self.package_lock.write_text("main's packages")
        self.installed_package_lock.parent.mkdir()

    def finish_install(self, seconds_after_package_lock):
        self.installed_package_lock.write_text(self.package_lock.read_text())
        installed_at = self.package_lock.stat().st_mtime_ns + seconds_after_package_lock * 10**9
        os.utime(self.installed_package_lock, ns=(installed_at, installed_at))

    def test_an_install_cut_short_starts_again_from_nothing(self):
        self.run_script("refresh-dependencies.sh")
        self.assertEqual(self.recorded_commands(), [CLEAN_INSTALL])

    def test_an_install_older_than_package_lock_gets_only_the_changes(self):
        self.finish_install(seconds_after_package_lock=-1)
        self.run_script("refresh-dependencies.sh")
        self.assertEqual(self.recorded_commands(), [INCREMENTAL_INSTALL])

    def test_an_update_that_does_not_finish_starts_again_from_nothing(self):
        self.finish_install(seconds_after_package_lock=-1)
        self.run_script("refresh-dependencies.sh", NPM_FAILS="1")
        self.run_script("refresh-dependencies.sh")
        self.assertEqual(self.recorded_commands(), [INCREMENTAL_INSTALL, CLEAN_INSTALL])

    def test_an_install_no_older_than_package_lock_is_kept(self):
        for seconds in [0, 1]:
            with self.subTest(seconds=seconds):
                self.finish_install(seconds_after_package_lock=seconds)
                self.run_script("refresh-dependencies.sh")
                self.assertEqual(self.recorded_commands(), [])

    def test_a_session_started_in_a_subfolder_installs_at_the_root_of_its_checkout(self):
        self.git("init", "-q")
        subfolder = self.folder / "src"
        subfolder.mkdir()
        payload = json.dumps({"hook_event_name": "SessionStart", "cwd": str(subfolder)})
        self.run_script("install-worktree-dependencies.sh", payload)
        self.assertEqual(self.installed_package_lock.read_text(), "main's packages")

    def test_a_switch_installs_the_packages_of_the_branch_it_goes_to(self):
        self.start_on_branch_that_adds_a_package()
        self.git("switch", "-q", "main")
        self.assertEqual(self.installed_package_lock.read_text(), "main's packages")

    def test_a_pull_installs_the_packages_it_brings(self):
        self.start_on_branch_that_adds_a_package()
        self.git("switch", "-q", "main")
        self.git("merge", "-q", "--ff-only", "adds-a-package")
        self.assertEqual(self.installed_package_lock.read_text(), "main's packages and one more")

    def test_a_rebase_keeps_the_package_its_branch_adds(self):
        self.start_on_branch_that_adds_a_package()
        # A commit that main gained since the branch started, without which the rebase would do nothing.
        later_commit = self.git("commit-tree", "main^{tree}", "-p", "main", "-m", "a").strip()
        self.git("update-ref", "refs/heads/main", later_commit)
        self.git("rebase", "-q", "main")
        self.assertEqual(self.installed_package_lock.read_text(), "main's packages and one more")

    def start_on_branch_that_adds_a_package(self):
        """Checks out a branch that adds a package, with that package installed and Git's hooks on."""
        self.git("init", "-q", "-b", "main")
        self.git("add", "package-lock.json")
        self.git("commit", "-q", "-m", "feat: start")
        self.git("switch", "-q", "-c", "adds-a-package")
        self.package_lock.write_text("main's packages and one more")
        self.git("commit", "-q", "-am", "feat: add a package")
        self.finish_install(seconds_after_package_lock=0)
        self.git("config", "core.hooksPath", str(SCRIPTS / "git-hooks"))


if __name__ == "__main__":
    unittest.main()
