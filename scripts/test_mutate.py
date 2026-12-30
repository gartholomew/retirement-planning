"""Tests for the lines mutate.sh gives Stryker, with a stand-in for Stryker that records them."""
import unittest

from npm_stand_in import NpmStandInTestCase


class MutateTest(NpmStandInTestCase):
    def setUp(self):
        super().setUp()
        # The stand-in for npm records the arguments of any command, so it stands in for Stryker too.
        (self.folder / "stryker").symlink_to("npm")
        self.git("init", "-q")
        for file in ["engine/edited.ts", "engine/edited.test.ts", "engine/shortened.ts", "engine/untouched.ts",
                     "engine/moved.ts", "ui/movedIntoEngine.ts", "ui/edited.ts"]:
            self.write_file(file, [f"{file} line {line}" for line in range(1, 6)])
        self.git("add", "src")
        self.git("commit", "-q", "-m", "feat: start")
        self.git("update-ref", "refs/remotes/origin/main", "HEAD")

    def test_only_added_and_edited_engine_lines_are_broken(self):
        self.write_file("engine/edited.ts", ["engine/edited.ts line 1", "new", "engine/edited.ts line 3",
                                             "engine/edited.ts line 4", "new", "new", "new"])
        self.write_file("engine/shortened.ts", ["engine/shortened.ts line 1", "engine/shortened.ts line 5"])
        self.write_file("engine/edited.test.ts", ["new"])
        self.write_file("ui/edited.ts", ["new"])
        self.git("mv", "src/engine/moved.ts", "src/engine/movedInsideEngine.ts")
        self.git("mv", "src/ui/movedIntoEngine.ts", "src/engine/movedIntoEngine.ts")
        self.run_script("mutate.sh")
        self.assertEqual(self.recorded_commands(),
                         ["run --mutate src/engine/edited.ts:2-2,src/engine/edited.ts:5-7,!src/**/*.test.ts"])

    def test_nothing_is_broken_when_only_a_test_has_changed(self):
        self.write_file("engine/edited.test.ts", ["new"])
        self.assertEqual(self.run_script("mutate.sh").returncode, 0)
        self.assertEqual(self.recorded_commands(), [])

    def write_file(self, path_in_src, lines):
        file = self.folder / "src" / path_in_src
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text("\n".join(lines) + "\n")


if __name__ == "__main__":
    unittest.main()
