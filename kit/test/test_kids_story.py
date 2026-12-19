"""Story integration without video files, external services or private lyrics."""
from copy import deepcopy
from pathlib import Path
import tempfile
import unittest
import wave

from kit.music_timeline import build_timeline, markers


class StoryTests(unittest.TestCase):
    def setUp(self):
        self.song = dict(channel="TEST", duration=8, bpm=120, shots=[{"start": 0}])

    def test_opt_in_and_seek(self):
        self.assertNotIn("story", build_timeline(self.song))
        rows = [
            dict(id="final", actor="duck", start=5, end=7, set={"count": 2}),
            dict(id="first", actor="cat", action="paw", start=0, end=5, contact=3,
                 target="bell", changeAt=4, set={"count": 1}),
            dict(actor="side", start=2, end=4, set={"lit": True}),
        ]
        self.song["story"] = dict(initial={"count": 0}, events=rows)
        before = deepcopy(self.song)
        tl = build_timeline(self.song)
        self.assertEqual(self.song, before)
        story = tl["story"]
        self.assertEqual(story["warnings"], [])
        self.assertEqual([e["id"] for e in story["events"]], ["first", "event-3", "final"])
        self.assertEqual(story["events"][0]["exit"], 5.5)
        self.assertEqual(story["events"][-1]["enter"], 4.5)
        self.assertEqual(story["states"], [
            {"at": 0, "values": {"count": 0}},
            {"at": 4, "values": {"count": 1, "lit": True}},
            {"at": 7, "values": {"count": 2, "lit": True}},
        ])
        self.assertEqual([next(s["values"]["count"] for s in reversed(story["states"]) if s["at"] <= t)
                          for t in [7, 3.99, 4, 0]], [2, 0, 1, 0])
        self.assertIn("3.000000\t3.000000\tcontact first bell", markers(tl))
        self.assertTrue({89, 90, 91}.issubset(story["reviewFrames"]))
        self.assertNotIn(-1, story["reviewFrames"])

    def test_lyric_edits_and_manual_priority(self):
        self.song.update(
            lyrics=[dict(start=1, end=3, text="Mèo chạm chuông"),
                    dict(start=4, end=7, text="Mèo chạm chuông")],
            story={"auto": True, "targets": {"chuông": "bell"}, "events": [
                dict(actor="paws", line=1, action="tap", target="bell",
                     contact=dict(word=2, edge="end", offset=.05), set={"rings": 1})]},
        )
        first, second = build_timeline(self.song)["story"]["events"]
        self.assertAlmostEqual(first["contact"], 1+4/3+.05)
        self.assertEqual(first["contact"], first["changeAt"])
        self.assertEqual(first["action"], "tap")
        self.assertEqual((second["line"], second["actor"], second["target"]), (2, "cat", "bell"))
        self.song["lyrics"][0]["end"] = 4
        edited = build_timeline(self.song)["story"]["events"][0]
        self.assertEqual((edited["contact"], edited["end"]), (3.05, 4))

    def test_timed_words_and_irregular_beats(self):
        self.song.update(beats=[0, .55, 1, 1.6, 2.35, 3, 3.8], lyrics=[dict(
            start=1, end=3, text="Hươu cúi", words=[
                dict(text="Hươu", start=1.1, end=1.3),
                dict(text="cúi", start=2.4, end=2.8)])],
            story={"events": [dict(actor="deer", line=1, start={"word": 2}, action="bow")]})
        e = build_timeline(self.song)["story"]["events"][0]
        self.assertAlmostEqual(e["start"], 2.4)
        self.assertAlmostEqual(e["enter"], 1.75)
        self.assertAlmostEqual(e["exit"], 3.8)

    def test_wav_with_repeated_lrc_or_txt(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with wave.open(str(root/"test.wav"), "wb") as wav:
                wav.setparams((1, 2, 8000, 0, "NONE", ""))
                wav.writeframes(bytes(2*8000*6))
            self.song.update(audio=str(root/"test.wav"), cast={"den": {"kind": "pig"}},
                             story={"auto": True})
            for ext, data in [("lrc", "[00:00][00:03]Heo ăn bánh rồi ngủ"),
                              ("txt", "[Điệp khúc]\nHeo ăn bánh rồi ngủ\nHeo ăn bánh rồi ngủ")]:
                path = root / ("song."+ext)
                path.write_text(data, encoding="utf-8")
                self.song["music"] = {"lyricsFile": str(path)}
                tl = build_timeline(self.song)
                events = tl["story"]["events"]
                self.assertEqual(tl["duration"], 6)
                self.assertEqual([e["actor"] for e in events], ["den"]*4)
                self.assertEqual([e["action"] for e in events], ["eat", "sleep"]*2)
                self.assertEqual(events[0]["target"], "cake")
                self.assertEqual(events[0]["exit"], events[1]["enter"])
                self.assertEqual(events[-1]["exit"], 6)
                self.assertEqual([l["text"] for l in tl["lyrics"]], ["Heo ăn bánh rồi ngủ"]*2)
                self.assertEqual(path.read_text(encoding="utf-8"), data)

    def test_aliases_and_whole_words(self):
        self.song.update(lyrics=[dict(start=1, end=3, text="Sóng lăn tăn"),
                                 dict(start=3, end=6, text="Chim non dang cánh")],
                         story={"auto": True, "aliases": {"chim non": "tiny"},
                                "verbs": {"dang cánh": "stretch"}})
        story = build_timeline(self.song)["story"]
        self.assertEqual(len(story["events"]), 1)
        e = story["events"][0]
        self.assertEqual((e["actor"], e["action"]), ("tiny", "stretch"))
        self.assertIn("line 1:", " ".join(story["warnings"]))

    def test_qa_and_no_retiming(self):
        self.song["shots"].append(dict(start=2, camera=[680, 400, 1], continuous=True))
        self.song["story"] = {"events": [
            dict(actor="bird", start=0, end=2, exit=2, height=.9, framing="wide"),
            dict(actor="kid", start=2, end=3, enter=2, contact=2.1, set={"lit": 1}, changeAt=2)]}
        story = build_timeline(self.song)["story"]
        warnings = " ".join(story["warnings"])
        for msg in ["contact without target", "before contact", "height", "handoff", "discontinuous"]:
            self.assertIn(msg, warnings)
        self.assertEqual(story["events"][0]["exit"], 2)
        self.assertEqual(story["events"][1]["enter"], 2)

    def test_invalid_plans(self):
        base = dict(actor="a", start=1, end=3)
        for change in [dict(start=True), dict(enter=1.2), dict(exit=2.9),
                       dict(end=8.1), dict(height=90), dict(contact=3),
                       dict(actor=""), dict(line=1), dict(line=False), dict(action=None),
                       dict(contact={"word": 1}), dict(set={}), dict(changeAt=2),
                       dict(transition=[]), dict(id=""), dict(height=float("nan"))]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                build_timeline({**self.song, "story": {"events": [{**base, **change}]}})
        for cfg in [None, {"auto": 1}, {"events": {}}, {"initial": 2},
                    {"events": [dict(base, id="a")]*2},
                    {"events": [dict(base, set={"on": True}), dict(base, set={"on": False})]}]:
            with self.subTest(cfg=cfg), self.assertRaises(ValueError):
                build_timeline({**self.song, "story": cfg})
