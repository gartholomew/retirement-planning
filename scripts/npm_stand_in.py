"""A test case with a folder to run scripts in, and a stand-in for npm that records the commands it's given."""
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).parent


class NpmStandInTestCase(unittest.TestCase):
    # What the stand-in does after it records a command.
    npm_body = ""

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        self.log = self.folder / "npm.log"
        self.log.touch()
        npm = self.folder / "npm"
        npm.write_text(f'#!/bin/sh\necho "$*" >>"{self.log}"\n{self.npm_body}\n')
        npm.chmod(0o755)
        # Git sets GIT_DIR while a hook runs, which would point the tests' git commands at this repo.
        self.env = {name: value for name, value in os.environ.items() if not name.startswith("GIT_")}
        self.env["PATH"] = f"{self.folder}:{os.environ['PATH']}"

    def run_script(self, script, stdin="", **env):
        return subprocess.run(["sh", SCRIPTS / script], cwd=self.folder, env=self.env | env, input=stdin,
                              capture_output=True, text=True)

    def git(self, *args):
        return subprocess.run(["git", "-c", "user.name=a", "-c", "user.email=a@example.com", *args], cwd=self.folder,
                              env=self.env, check=True, capture_output=True, text=True).stdout

    def recorded_commands(self):
        return self.log.read_text().splitlines()
