import json
import subprocess
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace
import unittest
from unittest.mock import MagicMock, patch

from kit.music_lyrics import enrich


class LyricsTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.tl = {"duration": 4, "beats": [0, .5, 1, 1.5, 2, 2.5, 3, 3.5],
                   "cast": {"may": {}, "dot": {}}, "music": {"singer": "may"}}

    def lyrics_file(self, name, text):
        path = self.folder / name
        path.write_text(text, encoding="utf-8-sig")
        self.tl["music"]["lyricsFile"] = str(path)
        enrich(self.tl)

    def test_opt_in(self):
        other = {"music": {"analyze": True}}
        enrich(other)
        self.assertEqual(other, {"music": {"analyze": True}})

    def test_lrc_repeated_line_and_pause(self):
        self.lyrics_file("Lời.lrc", "[ti:Test]\n[offset:100]\n[00:00.60][00:02.10]Á ồ\n[00:01.60]\n[00:04.10]")
        self.assertEqual([(r["start"], r["end"]) for r in self.tl["lyrics"]], [(.5, 1.5), (2, 4)])
        self.assertEqual([c["shape"] for c in self.tl["mouthCues"]][:4], ["wide", "rest", "o", "rest"])
        self.assertEqual(self.tl["lyricsSource"], "lrc")

    def test_txt_timing(self):
        self.tl["sections"] = [{"start": 0, "end": 1, "energy": 0},
                               {"start": 1, "end": 3, "energy": .5}]
        self.lyrics_file("test.txt", "[Verse]\nNào ta\nCùng chơi")
        self.assertEqual([(r["start"], r["end"]) for r in self.tl["lyrics"]], [(1, 2), (2, 3)])
        self.assertIn("TXT", self.tl["musicWarnings"][0])

    def test_cli_uses_song_directory_and_preserves_input(self):
        script = Path(__file__).resolve().parents[1] / "music_timeline.py"
        self.tl.update(channel="TEST", shots=[{"start": 0}])
        self.tl["music"]["lyricsFile"] = "loi.lrc"
        song = self.folder / "song.json"
        song.write_text(json.dumps(self.tl), encoding="utf-8")
        (self.folder / "loi.lrc").write_text("[00:01.25]Bé vỗ tay\n[00:03.25]", encoding="utf-8")
        subprocess.run([sys.executable, "-B", script], cwd=self.folder, check=True, capture_output=True)
        timeline = json.loads((self.folder / "timeline.json").read_text(encoding="utf-8"))
        self.assertEqual(timeline["mouthCues"][0]["start"], 1.25)
        self.assertEqual(timeline["mouthCues"][-1]["end"], 3.25)
        self.assertIn("Bé vỗ tay", (self.folder / "markers.tsv").read_text(encoding="utf-8"))
        self.assertEqual(json.loads(song.read_text(encoding="utf-8")), self.tl)

    def test_manual_intervals_and_words_take_priority(self):
        self.tl["music"]["lyricsFile"] = "missing.lrc"
        words = [{"text": "Mẹ", "start": .1, "end": .8}]
        self.tl["lyrics"] = [{"text": "Mẹ", "start": 0, "end": 1, "words": words}]
        cue = dict(actor="may", start=.3, end=.5, shape="smile")
        self.tl["mouthCues"] = [cue, dict(cue, actor="dot")]
        enrich(self.tl)
        track = [c for c in self.tl["mouthCues"] if c["actor"] == "may"]
        self.assertEqual([c["shape"] for c in track], ["rest", "open", "smile", "open", "rest"])
        self.assertEqual(track[2], cue)
        self.assertEqual(track[0]["start"], .1)
        self.assertEqual(track[-1]["end"], .8)
        self.assertTrue(all(a["end"] <= b["start"] for a, b in zip(track, track[1:])))
        self.assertIn(dict(cue, actor="dot"), self.tl["mouthCues"])

    def test_bad_sources(self):
        for text in ["", "[00:01]Bé\n[00:01]Yêu", "[00:06]A", "[00:02]<00:02.10>bé", "Á"]:
            with self.subTest(text=text), self.assertRaises(ValueError):
                self.lyrics_file("a.lrc", text)
        self.tl["music"] = {"singer": "missing"}
        with self.assertRaisesRegex(ValueError, "music.singer"):
            enrich(self.tl)

    def test_local_only_whisper(self):
        self.tl["music"]["whisperModel"] = str(self.folder)
        self.tl["audio"] = str(self.folder / "voice.wav")
        for name in ("voice.wav", "model.bin", "config.json"):
            (self.folder / name).touch()
        api = MagicMock()
        word = SimpleNamespace(word=" Đi", start=.5, end=1)
        row = SimpleNamespace(text="Đi", words=[word], start=.4, end=1.1)
        api.WhisperModel.return_value.transcribe.return_value = (iter([row]), None)
        decoder = MagicMock()
        decoder.load.return_value = (object(), 16000)
        with patch.dict(sys.modules, {"faster_whisper": api, "librosa": decoder}):
            with self.assertRaisesRegex(ValueError, "tokenizer.json"):
                enrich(self.tl)
            api.WhisperModel.assert_not_called()
            (self.folder / "tokenizer.json").touch()
            enrich(self.tl)
        self.assertTrue(api.WhisperModel.call_args.kwargs["local_files_only"])
        self.assertEqual(self.tl["lyrics"][0]["words"][0], {"start": .5, "end": 1, "text": "Đi"})
        self.assertEqual(self.tl["mouthCues"][0]["shape"], "smile")
