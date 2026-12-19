"""Synthetic song tests for the local director packet."""
from copy import deepcopy
import json
from pathlib import Path
import sys
import unittest
import unicodedata

if not __package__:
    sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from kit.director_brief import build_brief
from kit.music_timeline import build_timeline


class DirectorBriefTests(unittest.TestCase):
    def setUp(self):
        self.song = {"channel": "Kênh thử", "duration": 5, "shots": [{"start": 0}],
                     "cast": {"a": {"kind": "duck"}}, "bpm": 120}

    def test_coverage_and_sections(self):
        tl = build_timeline(dict(self.song, sections=[
            {"start": 0, "end": 2, "energy": .1}, {"start": 2, "end": 5, "energy": .9}],
            lyrics=[{"start": 1, "end": 2.5, "text": "Cá bơi"},
                    {"start": 3, "end": 4, "text": "Ai đây"}]))
        before = deepcopy(tl)
        brief = build_brief(tl)
        self.assertEqual(brief, json.loads(json.dumps(build_brief(tl), allow_nan=False)))
        self.assertEqual([g["kind"] for g in brief["gaps"]], ["intro", "interlude", "outro"])
        first = brief["phrases"][0]
        self.assertEqual(first["beats"], [1, 1.5, 2])
        self.assertEqual(first["sections"], [1, 2])
        self.assertEqual(first["words"][1], {"word": 2, "text": "bơi", "start": 1.75, "end": 2.5})
        self.assertEqual(first["wordTiming"], "estimated")
        self.assertEqual(brief["hooks"][0]["reason"], "bookend")
        spans = sorted(brief["phrases"] + brief["gaps"], key=lambda s: s["start"])
        self.assertEqual([b for s in spans for b in s["beats"]], tl["beats"])
        brief["cast"]["a"]["kind"] = "cat"
        self.assertEqual(tl, before)

    def test_repeat_identity_and_exact_text(self):
        lines = ["Ồ, kìa!", "Ô kìa", unicodedata.normalize("NFD", "Ồ KÌA"), "Ồ kìa"]
        tl = build_timeline(dict(self.song, lyrics=[
            {"start": i, "end": i+1, "text": text} for i, text in enumerate(lines)]))
        brief = build_brief(tl)
        self.assertEqual([p["text"] for p in brief["phrases"]], lines)
        self.assertEqual([p["repeatOf"] for p in brief["phrases"]], [None, None, 1, 1])
        self.assertEqual(brief["phrases"][-1]["occurrence"], 3)
        self.assertEqual(brief["hooks"][0]["lines"], [1, 3, 4])

    def test_manual_anchors_preserved(self):
        row = {"start": 0, "end": 5, "text": "Lá ơi",
               "words": [{"start": .1, "end": .3, "text": "Lá"},
                         {"start": .4, "end": 4.1, "text": "ơi"}]}
        tl = build_timeline(dict(self.song, lyrics=[row], music={"singer": "a"}))
        brief = build_brief(tl)
        self.assertEqual(brief["phrases"][0]["words"][1], {"word": 2, **row["words"][1]})
        self.assertEqual(brief["gaps"], [])
        self.assertEqual(brief["sources"]["lyrics"], "manual")
        self.assertEqual(build_brief(dict(tl, lyricsSource="txt"))["phrases"][0]["wordTiming"],
                         "estimated")

    def test_no_lyrics(self):
        brief = build_brief(build_timeline(self.song))
        self.assertFalse(brief["phrases"] or brief["hooks"])
        self.assertEqual(brief["gaps"][0]["kind"], "unscored")
        self.assertTrue(brief["warnings"])


if __name__ == "__main__":
    unittest.main()
