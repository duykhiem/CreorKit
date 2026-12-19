"""Synthetic multi-singer performances. No model, recording or network needed."""
from copy import deepcopy
import unittest

from kit.music_lips import assign, enabled
from kit.music_timeline import build_timeline


def line(text, start, end, **kw):
    return dict(text=text, start=start, end=end, **kw)


def song(*lines):
    return dict(channel="TEST", duration=8, bpm=120, fps=60, director=True,
                music=dict(lipSync=True, singer="kid"),
                cast={"kid": dict(kind="child"), "Pip": dict(kind="bird"),
                      "Nau": dict(kind="pig")}, lyrics=list(lines))


class Lips(unittest.TestCase):
    def test_repeated_syllables_open_and_close_even_for_i(self):
        words = [line("chíp", a, b, confidence=.84) for a, b in ((1,1.2),(1.2,1.38),(1.6,1.8))]
        tl = song(line("chíp chíp chíp", 1, 2, words=words, singer="Pip"))
        cues = assign(tl, None)
        self.assertEqual([c["shape"] for c in cues], ["open", "rest","open","open"])
        self.assertEqual([n["start"] for n in tl["vocalEvents"]], [1,1.2,1.6])
        self.assertTrue(all(n["confidence"] == .84 for n in tl["vocalEvents"]))
        self.assertFalse(any(c["start"] <= 1.5 < c["end"] for c in cues))
        self.assertTrue(all(c["end"] - c["start"] >= 1/60 for c in cues))

    def test_priority_mute_and_sleep(self):
        words = [line("a", 0, .2), line("a", .2,.5, singer="kid"), line("a", .5,.8, vocal=False)]
        tl = song(line("a a a", 0, 1, words=words, singer="Pip"), line("ơ", 1, 2),
                  line("à", 2, 3), line("ụt", 3, 4), line("ha", 4, 5),
                  line("hí", 5, 6), line("hô", 6, 7, singer="Pip"), line("a", 7, 8))
        beats = [dict(actor="Nau", id=str(i), start=i, end=i+1, action=act)
                 for i, act in enumerate(("eat","idle","sleep","eat","yawn","sleep","sing","sing"))]
        for i in (0,1):
            beats[i]["singer"] = "Nau"
        beats[5]["vocal"] = True
        beats[6]["vocal"] = False
        beats[7]["instrumental"] = True
        assign(tl, beats)
        self.assertEqual([(n["line"], n["actor"], n["source"]) for n in tl["vocalEvents"]],
                         [(1,"Pip","line"),(1,"kid","word"),(2,"Nau","beat"),
                          (4,"Nau","actor"),(5,"Nau","actor"),(6,"Nau","actor")])

    def test_hold_across_pose_change_and_stop_at_handoff(self):
        tl = song(line("À", .5, 4))
        beats = [dict(actor=role, start=i, end=i+1, action="sing")
                 for i,role in enumerate(("kid","kid","kid","Pip"))]
        cues = assign(tl, beats)
        self.assertEqual({c["actor"] for c in cues}, {"kid"})
        self.assertEqual([c["shape"] for c in cues], ["open","wide","open"])
        self.assertLess(cues[1]["start"], .55)
        self.assertGreater(cues[1]["end"], 2.9)
        self.assertEqual(cues[-1]["end"], 3)

    def test_manual_protection_across_words_and_actors(self):
        tl = song(line("A a a", 0, 3))
        manual = [dict(actor="kid", start=1.9,end=2.15,shape="rest", tag="override"),
                  dict(actor="Pip", start=0,end=3,shape="smile"),
                  dict(actor="kid", start=.3,end=1.7,shape="o")]
        before = deepcopy(manual)
        cues = assign(tl, None, manual)
        self.assertEqual(manual, before)
        self.assertTrue(all(c in cues for c in manual))
        self.assertTrue(all(n["manualOverride"] for n in tl["vocalEvents"]))
        track = [c for c in cues if c["actor"]=="kid"]
        self.assertTrue(all(c["start"] < c["end"] for c in track))
        self.assertTrue(all(a["end"] == b["start"] for a,b in zip(track,track[1:])))

    def test_draft_carries_role_into_response_and_bedtime(self):
        src = song(line("Chim bay", 0, 2), line("Chíp chíp chíp", 2, 4),
                   line("Lợn ăn", 4, 6), line("No rồi ngủ thôi", 6, 8))
        before = deepcopy(src)
        tl = build_timeline(src)
        self.assertEqual(src, before)
        self.assertEqual([n["actor"] for n in tl["vocalEvents"]], ["Pip"]*5 + ["Nau"]*6)
        self.assertEqual(tl["vocalEvents"], build_timeline(src, direction=tl["_draft"])["vocalEvents"])

    def test_draft_stages_singer_changes_with_word_anchors(self):
        src = song(line("La lí la", 1, 4, singer="kid", words=[
            line("La", 1, 1.5), line("lí", 2, 2.2, singer="Pip"), line("la", 3, 3.5)]))
        tl = build_timeline(src)
        beats = tl["_draft"]["beats"]
        self.assertEqual([b["actor"] for b in beats], ["kid","Pip","kid"])
        self.assertEqual(beats[1]["start"], {"word":2})
        self.assertEqual(beats[2]["start"], {"word":3})
        self.assertFalse(any(n["code"]=="singer-offstage" for n in tl["directorReview"]))

    def test_authored_offstage_singer_warns_without_restaging(self):
        src = song(line("Chim ca", 1, 3))
        src["music"]["lipSync"] = {"enabled":True}
        plan = dict(beats=[dict(actor="kid", action="listen", line=1, singer="Pip")])
        tl = build_timeline(src, direction=plan)
        self.assertEqual({c["actor"] for c in tl["mouthCues"]}, {"Pip"})
        self.assertEqual({e["actor"] for e in tl["story"]["events"]}, {"kid"})
        self.assertEqual(sum(n["code"] == "singer-offstage" for n in tl["directorReview"]), 1)

    def test_invalid_input(self):
        for value in (None, "false", 1, {"enabled":"false"}):
            with self.subTest(value=value), self.assertRaises(ValueError):
                enabled({"music":{"lipSync":value}})
        for options in (dict(singer="unknown"),dict(vocal="no"),dict(confidence=float("nan"))):
            with self.assertRaises(ValueError):
                assign(song(line("a",0,1,words=[line("a",0,1,**options)])),None)
        bad = dict(actor="kid", start=.1, end=.2, shape="rest")
        for cues in ([bad,bad], [dict(bad,actor="unknown")], [dict(bad,shape="unknown")]):
            with self.assertRaises(ValueError):
                assign(song(),None,cues)

    def test_diagnostics_and_single_voice_fallback(self):
        empty = song()
        self.assertEqual(assign(empty,None), [])
        self.assertIn("no lyrics", empty["musicWarnings"][0])
        muted = song(line("à",1,2,vocal=False))
        self.assertEqual(assign(muted,None), [])
        self.assertIn("no audible role", muted["musicWarnings"][0])
        solo = song(line("la",1,2))
        solo["cast"] = {"kid":dict(kind="child")}
        del solo["music"]["singer"]
        assign(solo,None)
        self.assertEqual(solo["vocalEvents"][0]["actor"], "kid")
        self.assertEqual(solo["vocalEvents"][0]["confidence"], 0)
        self.assertIn("estimated", solo["musicWarnings"][0])

    def test_disabled_legacy_track(self):
        src = song(line("Chim bay",0,1), line("chíp",1,2))
        src["music"].pop("lipSync")
        tl = build_timeline(src)
        for value in (False, {"enabled":False}):
            src["music"]["lipSync"] = value
            other = build_timeline(src)
            self.assertNotIn("vocalEvents", other)
            self.assertEqual(other["mouthCues"], tl["mouthCues"])
            self.assertEqual(other["_draft"], tl["_draft"])
