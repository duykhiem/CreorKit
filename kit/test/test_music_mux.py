"""Synthetic local A/V, no user media or remote access."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from kit import music_mux as m


class MuxTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        try:
            cls.ff = m.ffmpeg()
        except ValueError as exc:
            raise unittest.SkipTest(str(exc))

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.picture = self.folder / "picture.mp4"
        self.output = self.folder / "Kết quả.mp4"
        self.sound = self.folder / "Nhạc gốc.wav"
        m._run(self.ff, "-f", "lavfi", "-i", "color=c=green:s=64x64:d=1:r=30",
               "-c:v", "libx264", str(self.picture))
        m._run(self.ff, "-f", "lavfi", "-i", "sine=duration=0.99", str(self.sound))

    def digest(self, path, track):
        return m._run(self.ff, "-i", str(path), "-map", f"0:{track}:0", "-c", "copy",
                      "-f", "hash", "-")

    def test_song_wav_and_protection(self):
        (self.folder/"song.json").write_text(json.dumps({"audio": self.sound.name}), encoding="utf-8-sig")
        proc = subprocess.run([sys.executable, m.__file__, self.output.name], cwd=self.folder,
                              capture_output=True, env={**os.environ, "FFMPEG": self.ff})
        self.assertEqual(proc.returncode, 0, proc.stderr)
        self.assertEqual(self.digest(self.output, "v"), self.digest(self.picture, "v"))
        for path in (self.picture, self.output):
            before = path.read_bytes()
            with self.assertRaisesRegex(ValueError, "exists"):
                m.mux(path, picture=self.picture, audio=self.sound)
            self.assertEqual(path.read_bytes(), before)

    def test_aac_passthrough(self):
        aac = self.folder / "song.m4a"
        m._run(self.ff, "-i", str(self.sound), "-c:a", "aac", str(aac))
        v, a = m.mux(self.output, picture=self.picture, audio=aac)
        self.assertEqual(v, 1)
        self.assertLess(abs(a-v), 1/30)
        self.assertEqual(self.digest(self.output, "a"), self.digest(aac, "a"))

    def test_mp3(self):
        path = self.folder / "song.mp3"
        m._run(self.ff, "-i", str(self.sound), "-c:a", "libmp3lame", str(path))
        v, a = m.mux(self.output, picture=self.picture, audio=path)
        self.assertLess(abs(v-a), 1/30)

    def test_bad_duration_start_and_codec(self):
        wrong = self.folder / "other.m4a"
        m._run(self.ff, "-i", str(self.sound), "-t", "0.5", "-c:a", "aac", str(wrong))
        with self.assertRaisesRegex(ValueError, "Duration mismatch"):
            m.mux(self.output, picture=self.picture, audio=wrong)
        self.assertFalse(self.output.exists())
        alt = self.folder / "alac.m4a"
        m._run(self.ff, "-i", str(self.sound), "-c:a", "alac", str(alt))
        with self.assertRaisesRegex(ValueError, "AAC"):
            m.mux(self.output, picture=self.picture, audio=alt)
        self.assertFalse(self.output.exists())
        delayed = self.folder / "delayed.mp4"
        m._run(self.ff, "-i", str(self.picture), "-itsoffset", "0.4", "-i", str(self.sound),
               "-c:v", "copy", "-c:a", "aac", str(delayed))
        with self.assertRaisesRegex(ValueError, "starts"):
            m._check(self.ff, delayed)
