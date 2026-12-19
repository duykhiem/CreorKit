"""End-to-end agent handoff with synthetic assets only."""
from copy import deepcopy
import importlib.util
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

from kit.music_timeline import build_timeline
from kit.director_brief import build_brief
from kit.music_director import storyboard

ROOT = Path(__file__).resolve().parents[2]
EXAMPLE = ROOT / "examples" / "kids-director"


def read(path):
    return json.loads(path.read_text(encoding="utf8"))


class DirectorTests(unittest.TestCase):
    def setUp(self):
        self.song = read(EXAMPLE / "song.json")
        self.plan = read(EXAMPLE / "direction.json")

    def family(self):
        self.plan.setdefault("cast", {})["parent"] = {"kind": "cat"}
        self.plan["families"] = {"Cats": {
            "palette": {"fur": "#fffdf5", "iris": "#2196ff", "nose": "#ff8a9a"},
            "members": {
                "cat": dict(role="con", age="nhỏ", styling="khăn đỏ", temperament="hiếu động"),
                "parent": dict(role="mẹ", age="lớn", styling="nơ tím", temperament="dịu dàng"),
            },
        }}
        return self.plan["families"]["Cats"]

    def test_family_palette_handoff_and_private_traits(self):
        before = build_timeline(self.song, direction=self.plan)
        family = self.family()
        original = deepcopy((self.song, self.plan))
        tl = build_timeline(self.song, direction=self.plan)
        self.assertEqual((self.song, self.plan), original)
        for actor in ("cat", "parent"):
            for key, color in family["palette"].items():
                self.assertEqual(tl["cast"][actor][key], color)
        self.assertEqual(before["cast"]["mouse"], tl["cast"]["mouse"])
        self.assertEqual(before["mouthCues"], tl["mouthCues"])
        self.assertEqual(tl["directorReview"], [])
        self.assertEqual(build_brief(tl)["families"]["Cats"], family)
        for phrase in ("khăn đỏ", "dịu dàng", "#fffdf5"):
            self.assertIn(phrase, storyboard(tl))

    def test_family_warnings_keep_explicit_colours(self):
        f = self.family()
        self.plan["cast"]["parent"]["fur"] = "#fdac42"
        f["members"]["cat"]["styling"] = "nơ tím"
        del f["members"]["parent"]["age"]
        tl = build_timeline(self.song, direction=self.plan)
        self.assertEqual(tl["cast"]["parent"]["fur"], "#fdac42")
        self.assertEqual({r["code"] for r in tl["directorReview"]},
                         {"family-profile", "family-contrast", "family-color"})
        f["palette"] = {}
        tl = build_timeline(self.song, direction=self.plan)
        self.assertIn("family-palette", [r["code"] for r in tl["directorReview"]])

    def test_family_rejects_bad_ids_and_unrelated_shared_fields(self):
        self.family()
        for key, value in [("members", {"cat": {}, "typo": {}}), ("members", {"cat": {}}),
                           ("palette", {"fur": "bad"}), ("palette", {"outfit": "#abcdef"})]:
            bad = deepcopy(self.plan)
            bad["families"]["Cats"][key] = value
            with self.subTest(key=key, value=value), self.assertRaises(ValueError):
                build_timeline(self.song, direction=bad)

    def test_relay_and_timed_changes(self):
        original = deepcopy((self.song, self.plan))
        tl = build_timeline(self.song, direction=self.plan)
        self.assertEqual((self.song, self.plan), original)
        self.assertEqual(tl["directorReview"], [])
        self.assertEqual([t["at"] for t in tl["transitions"] if t["type"]=="relay"], [4,10])
        self.assertEqual(tl["props"][0]["kind"], "bell")
        self.assertEqual(tl["locations"][0]["kind"], "garden")
        self.assertEqual(tl["story"]["states"][1], {"at":2,"values":{"turn":"mouse"}})
        self.assertEqual(tl["story"]["states"][-1]["values"]["turn"], "cat")
        self.assertEqual({c["actor"] for c in tl["mouthCues"]}, {"cat","mouse"})
        self.assertEqual(tl, build_timeline(self.song, direction=self.plan))

    def test_draft_handles_repeats_splits_and_retiming(self):
        self.song["lyrics"][0]["text"] = "Mèo chạy và chạm quả bóng"
        tl = build_timeline(self.song)
        plan = tl["_draft"]
        self.assertEqual(len(plan["pitches"]), 3)
        self.assertIn(plan["selected"], {p["id"] for p in plan["pitches"]})
        self.assertEqual(plan["beats"][1]["start"], {"word":4})
        self.assertEqual(plan["beats"][1]["target"], "ball")
        self.assertNotEqual(plan["beats"][-1]["action"], plan["beats"][2]["action"])
        self.song["lyrics"][0]["start"] = 2
        second = build_timeline(self.song, direction=plan)
        events = second["story"]["events"]
        self.assertEqual(events[0]["start"], 0)
        self.assertEqual(events[2]["start"], 3)
        self.assertEqual(events[-1]["end"], 14)
        self.assertTrue(all(a["end"] == b["start"] for a,b in zip(events,events[1:])))

    def test_beat_and_manual_mouth_cues(self):
        self.plan["beats"][1]["contact"] = {"beat":5, "offset":.25}
        self.plan["beats"][2]["vocal"] = False
        cue = dict(start=1, end=2, actor="cat", shape="rest")
        self.song["mouthCues"] = [cue]
        tl = build_timeline(self.song, direction=self.plan)
        self.assertEqual(tl["story"]["events"][1]["contact"], 2.25)
        self.assertEqual([c for c in tl["mouthCues"] if c["start"]<2], [cue])
        self.assertFalse(any(4<=c["start"]<7 for c in tl["mouthCues"]))

    def test_hidden_object_reported_when_handed_over(self):
        self.plan["props"]["chime"]["visibleIf"] = {"turn": "cat"}
        tl = build_timeline(self.song, direction=self.plan)
        self.assertTrue(any(r["code"]=="hidden-prop" and r["at"]==4 for r in tl["directorReview"]))

    def test_bad_inputs(self):
        for patch in [dict(actor="ghost"),dict(action="clap"),dict(contact={"beat":0}),
                      dict(start=.9), dict(mood="fake"), dict(view="bad"),dict(vocal="no")]:
            with self.subTest(patch=patch), self.assertRaises(ValueError):
                plan = deepcopy(self.plan)
                plan["beats"][1].update(patch)
                build_timeline(self.song, direction=plan)
        for patch in [dict(selected="missing"),dict(props={}),dict(beats=[]),
                      dict(pitches=self.plan["pitches"]*2)]:
            with self.assertRaises(ValueError):
                build_timeline(self.song, direction={**self.plan, **patch})
        with self.assertRaisesRegex(ValueError, "generates shots"):
            build_timeline({**self.song, "shots":[{"start":0}]})

    def test_cli_keeps_authored_source(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            shutil.copy(EXAMPLE / "song.json", folder)
            def run():
                subprocess.run([sys.executable, "-B", ROOT/"kit/music_timeline.py"],
                               check=True, cwd=folder, capture_output=True)
            run()
            plan = folder / "direction.json"
            self.assertTrue(read(plan)["draft"])
            self.assertEqual(read(folder/"director-brief.json")["phrases"][3]["repeatOf"], 2)
            shutil.copy(EXAMPLE / "direction.json", plan)
            before = plan.read_bytes()
            run()
            self.assertEqual(plan.read_bytes(), before)
            self.assertEqual(read(folder/"director-review.json"), [])
            self.assertIn("Chuông chuyền tay", (folder/"storyboard.md").read_text("utf8"))
            self.assertNotIn("_draft", read(folder/"timeline.json"))

    @unittest.skipUnless(importlib.util.find_spec("librosa"), "optional audio analysis")
    def test_import_synthetic_wav_lrc(self):
        import numpy as np
        import soundfile as sf
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            engine = folder/"kid_mv"
            for name in ("kit", "tools"):
                (engine/name).mkdir(parents=True)
            for path in (ROOT/"kit").glob("*.py"):
                shutil.copy(path, engine/"kit")
            shutil.copytree(ROOT/"examples/kids-mv", engine/"examples/kids-mv")
            shutil.copy(ROOT/"tools/new_video.py", engine/"tools")
            t = np.arange(22050*10)/22050
            sf.write(folder/"test.wav", .35*np.sin(2*np.pi*330*t)*np.exp(-12*(t%.5)), 22050)
            text = "[00:01.00]Mèo đẩy quả bóng\n[00:05.00]Chuột chạy theo quả bóng"
            (folder/"test.lrc").write_text(text, "utf8")
            cmd = [sys.executable, "-B", "kid_mv/tools/new_video.py", "test", "--director",
                   "--channel", "TEST", "--audio", "test.wav",
                   "--lyrics", "test.lrc"]
            result = subprocess.run(cmd, cwd=folder, capture_output=True, env={**os.environ,"PYTHONUTF8":"1"})
            self.assertEqual(result.returncode, 0, result.stderr.decode("utf8", "replace"))
            out = folder/"videos/test"
            self.assertEqual((out/"lyrics.lrc").read_bytes(), (folder/"test.lrc").read_bytes())
            self.assertEqual((out/"music.wav").read_bytes(), (folder/"test.wav").read_bytes())
            tl = read(out/"timeline.json")
            self.assertEqual([l["start"] for l in tl["lyrics"]], [1,5])
            self.assertTrue(tl["music"]["lipSync"])
            sync = read(out/"lip-sync.json")
            self.assertEqual(sync["events"],tl["vocalEvents"])
            self.assertEqual(sync["actors"], [])
            self.assertTrue(tl["safetyReview"])
            self.assertEqual(tl["mode"], "kid_mv")
            self.assertEqual(sync["policy"], "sources")
            self.assertEqual(sync["alignedWords"],9)
            self.assertEqual(read(out/"director-brief.json")["lipSync"],tl["lipSyncReport"])
            self.assertEqual((tl["fps"],tl["beatSource"]), (60,"librosa"))
            self.assertTrue(any(t["type"]=="relay" for t in tl["transitions"]))
            self.assertNotEqual(subprocess.run(cmd+["--force"], cwd=folder, capture_output=True).returncode, 0)
