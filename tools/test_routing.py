"""Check compatibility commands without touching any real project."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class RoutingTests(unittest.TestCase):
    def route(self, *args):
        return subprocess.run([sys.executable, "-B", ROOT / "tools/new_video.py", *args],
                              capture_output=True)

    def test_engine_options(self):
        for name, option in (("kid_mv", b"--director"), ("kids_mv", b"--director"),
                             ("explainer_3d", b"--from"), ("explainer", b"--from"),
                             ("lemo-opuscar", b"--clone")):
            with self.subTest(name=name):
                result = self.route("--mode", name, "--help")
                result.check_returncode()
                self.assertIn(option, result.stdout)

    def test_conflicting_options(self):
        self.assertIn(b"Choose one engine", self.route(
            "--engine", "kid_mv", "--mode", "explainer_3d", "--help").stderr)

    def resolve(self, files):
        module = (ROOT / "kit/resolve.mjs").as_uri()
        code = f'import {{resolveEngine}} from "{module}";console.log(resolveEngine());'
        with tempfile.TemporaryDirectory() as d:
            for name, data in files.items():
                Path(d, name + ".json").write_text(json.dumps(data), encoding="utf-8")
            return subprocess.run(["node", "--input-type=module", "-e", code],
                                  capture_output=True, cwd=d)

    def test_old_and_new_projects(self):
        self.assertEqual(self.resolve({"song": {}, "timeline": {"mode": "kids_mv"},
                                      "creorkit": {"engine": "kid_mv"}}).stdout.strip(), b"kid_mv")
        self.assertEqual(self.resolve({"script": {}}).stdout.strip(), b"explainer_3d")

    def test_never_guess_engine(self):
        for files in ({}, {"script": {}, "song": {}}, {"script": {}, "timeline": {"mode": "kid_mv"}},
                      {"creorkit": {"engine": "lemo-opuscar"}}):
            with self.subTest(files=files):
                self.assertNotEqual(self.resolve(files).returncode, 0)
