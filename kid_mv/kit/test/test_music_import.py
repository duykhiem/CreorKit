"""Integration test for paired local Suno inputs, without writing into real videos/."""
import importlib.util
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
import wave

ROOT = Path(__file__).resolve().parents[2]


class SongImportTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        engine = self.root / "kid_mv"
        (engine / "tools").mkdir(parents=True)
        shutil.copy(ROOT / "tools/new_video.py", engine / "tools")
        shutil.copytree(ROOT / "examples/kids-mv", engine / "examples/kids-mv")
        self.audio = self.root / "Bài hát.wav"
        self.lyrics = self.root / "Lời gốc.txt"
        self.lyrics.write_bytes("[Verse]\nBé vui\n[Chorus]\nLa la\nLa la".encode("utf-8-sig"))
        self.project = self.root / "videos" / "song"

    def create(self, *extra):
        return subprocess.run([sys.executable, "kid_mv/tools/new_video.py", "song",
                               "--channel", "TEST",
                               "--audio", self.audio, "--lyrics", self.lyrics, *extra],
                              cwd=self.root, capture_output=True)

    def test_rejects_other_engine_before_writing(self):
        self.audio.write_bytes(b"test input")
        self.project.mkdir(parents=True)
        for marker in ("script.json", "creorkit.json"):
            with self.subTest(marker=marker):
                path = self.project / marker
                path.write_text('{"engine":"explainer_3d"}', encoding="utf8")
                self.assertNotEqual(self.create("--force").returncode, 0)
                self.assertEqual(list(self.project.iterdir()), [path])
                path.unlink()

    def test_original_files_and_existing_project(self):
        self.audio.write_bytes(b"test input")
        self.create().check_returncode()
        self.assertEqual(json.loads((self.project / "creorkit.json").read_text("utf8"))["engine"], "kid_mv")
        song = json.loads((self.project / "song.json").read_text(encoding="utf-8"))
        self.assertFalse({"duration", "bpm", "beats", "offset"} & song.keys())
        self.assertEqual(song["lyrics"], [])
        self.assertNotIn("whisperModel", song["music"])
        self.assertEqual((self.project / song["audio"]).read_bytes(), self.audio.read_bytes())
        self.assertEqual((self.project / song["music"]["lyricsFile"]).read_bytes(), self.lyrics.read_bytes())
        self.audio.write_bytes(b"different")
        self.assertNotEqual(self.create("--force").returncode, 0)
        self.assertEqual((self.project / song["audio"]).read_bytes(), b"test input")

    @unittest.skipUnless(importlib.util.find_spec("librosa"), "optional librosa")
    def test_import_to_timeline(self):
        import numpy as np
        sr = 22050
        t = np.arange(sr*8) / sr
        samples = np.sin(2*np.pi*t*440) * np.exp(-35*((t-.25) % .5))
        with wave.open(str(self.audio), "wb") as wav:
            wav.setparams((1, 2, sr, 0, "NONE", ""))
            wav.writeframes((samples*24000).astype("<i2").tobytes())
        self.create().check_returncode()
        subprocess.run([sys.executable, ROOT / "kit/music_timeline.py"], cwd=self.project,
                       capture_output=True, check=True)
        tl = json.loads((self.project / "timeline.json").read_text(encoding="utf-8"))
        self.assertEqual(tl["duration"], 8)
        self.assertEqual(tl["beatSource"], "librosa")
        self.assertEqual(tl["lyricsSource"], "txt")
        self.assertEqual([line["text"] for line in tl["lyrics"]], ["Bé vui", "La la", "La la"])
        self.assertEqual(tl["mouthCues"], [])
        self.assertEqual(tl["vocalEvents"], [])
        self.assertEqual(tl["lipSyncReport"]["policy"], "sources")
        self.assertTrue((self.project / "markers.tsv").exists())
