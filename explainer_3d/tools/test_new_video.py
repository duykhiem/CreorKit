"""Exercise the engine entry point from a checkout without root tools or kit."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


class NewVideoTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        engine = self.root / "explainer_3d"
        source = Path(__file__).resolve().parents[1]
        for file in ("tools/new_video.py", "kit/scene_template.js"):
            (engine / file).parent.mkdir(parents=True)
            shutil.copy(source / file, engine / file)
        self.project = self.root / "videos" / "demo"

    def create(self, *options):
        return subprocess.run([sys.executable, "-B", "explainer_3d/tools/new_video.py",
                               "demo", "--channel", "TEST", *options],
                              cwd=self.root, capture_output=True)

    def test_creates_in_workspace(self):
        self.create().check_returncode()
        manifest = json.loads((self.project / "creorkit.json").read_text("utf8"))
        self.assertEqual(manifest["engine"], "explainer_3d")
        for file in ("script.json", "scene.js", "voice"):
            self.assertTrue((self.project / file).exists())

    def test_other_engine_is_protected_even_with_force(self):
        self.project.mkdir(parents=True)
        for file in ("creorkit.json", "song.json"):
            with self.subTest(file=file):
                marker = self.project / file
                marker.write_text('{"engine":"kid_mv"}', encoding="utf8")
                self.assertNotEqual(self.create("--force").returncode, 0)
                self.assertEqual(list(self.project.iterdir()), [marker])
                marker.unlink()
