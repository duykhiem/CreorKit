"""Run from the repo root with python -m unittest kit.test.test_music_timeline."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
import wave

if not __package__:
    sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from kit import music_timeline as music


class MusicTimelineTests(unittest.TestCase):
    def setUp(self):
        self.song = {"channel": "Kênh thử", "duration": 3, "shots": [{"start": 0}]}

    def test_defaults_and_extra_fields(self):
        song = dict(self.song, cast=["A"], lines=["ignored"], mode="ignored")
        tl = music.build_timeline(song)
        self.assertEqual((tl["w"], tl["h"], tl["fps"]), (1920, 1080, 30))
        self.assertEqual((tl["mode"], tl["lines"], tl["lyrics"]), ("kids_mv", [], []))
        self.assertEqual((tl["cast"], tl["shots"]), (["A"], song["shots"]))
        self.assertEqual(tl["bpm"], 110)
        self.assertEqual(tl["beats"], [i * 60 / 110 for i in range(6)])

    def test_beat_grid_starts_at_offset_excludes_end(self):
        tl = music.build_timeline(dict(self.song, bpm=120, offset=1, fps=60))
        self.assertEqual(tl["beats"], [1, 1.5, 2, 2.5])
        self.assertEqual(tl["fps"], 60)

    def test_audio_overrides_duration_and_cli_writes_both_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with wave.open(str(root / "test.wav"), "wb") as wav:
                wav.setparams((2, 2, 8000, 0, "NONE", ""))
                wav.writeframes(bytes(4 * 12000))
            song = dict(self.song, audio="test.wav", beats=[0.2, 0.95], bpm=120,
                        shots=[{"start": 0, "id": "A"}, {"start": 1, "camera": "close"}],
                        lyrics=[{"start": 0.1, "end": 1, "text": "Bé\tơi"},
                                {"start": 1, "end": 1.5, "text": "Cùng\nhát"}])
            (root / "song.json").write_text(json.dumps(song), encoding="utf-8-sig")
            subprocess.run([sys.executable, music.__file__], cwd=root, check=True, capture_output=True)
            tl = json.loads((root / "timeline.json").read_text(encoding="utf-8"))
            self.assertEqual(tl["duration"], 1.5)
            for key in ("beats", "shots", "lyrics", "channel", "audio"):
                self.assertEqual(tl[key], song[key])
            labels = (root / "markers.tsv").read_text(encoding="utf-8").splitlines()
            self.assertEqual(labels, [
                "0.000000\t0.000000\tshot A", "0.100000\t1.000000\tBé ơi",
                "0.200000\t0.200000\tbeat 1", "0.950000\t0.950000\tbeat 2",
                "1.000000\t1.000000\tshot 2", "1.000000\t1.500000\tCùng hát",
            ])

    def test_mp3_probe_and_errors(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(music.subprocess, "run") as probe:
            path = Path(tmp) / "Bài hát.mp3"
            path.touch()
            probe.return_value = subprocess.CompletedProcess([], 0, stdout="out_time_us=2250000\n")
            self.assertEqual(music.audio_duration(str(path)), 2.25)
            self.assertIn("-progress", probe.call_args.args[0])
            probe.return_value = subprocess.CompletedProcess([], 0, stdout="N/A\n")
            with self.assertRaisesRegex(ValueError, "duration"):
                music.audio_duration(str(path))
            probe.side_effect = FileNotFoundError()
            with self.assertRaisesRegex(ValueError, "ffmpeg"):
                music.audio_duration(str(path))

    def test_bad_fields(self):
        for field, values in {
            "channel": [" ", None], "duration": [0, -1, float("nan"), True, "1"],
            "audio": ["missing.mp3", "https://example.org/music.wav"],
            "fps": [False, 0], "w": [103], "h": [-2],
            "bpm": [0, -1, float("inf")], "offset": [-1, 3],
            "beats": [[1, 1], [1, 0], [], [3], [-1], ["0"]],
            "shots": [[], [None], [{}], [{"start": 1}], [{"start": 0}, {"start": 3}],
                      [{"start": 0}, {"start": 2}, {"start": 2}]],
            "lyrics": [None, [{"start": 0, "end": 2, "text": " "}],
                       [{"start": 0, "end": 4, "text": "A"}],
                       [{"start": 0, "end": 2, "text": "A"}, {"start": 1, "end": 3, "text": "B"}]],
        }.items():
            for value in values:
                with self.subTest(field=field, value=value), self.assertRaisesRegex(ValueError, field):
                    music.build_timeline({**self.song, field: value})


if __name__ == "__main__":
    unittest.main()
