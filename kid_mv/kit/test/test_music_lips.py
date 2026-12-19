"""Synthetic multi-singer performances. No model, recording or network needed."""
from copy import deepcopy
import unittest

from kit.music_lips import assign, enabled
from kit.music_timeline import build_timeline


def line(text, start, end, **kw):
    return dict(text=text, start=start, end=end, **kw)


def song(*lines):
    return dict(channel="TEST", duration=8, bpm=120, fps=60, director=True,
                music=dict(lipSync={"policy":"legacy"}, singer="kid"),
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
        src["music"]["lipSync"] = {"enabled":True, "policy":"legacy"}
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

    def test_omitted_key_keeps_legacy_but_explicit_false_is_silent(self):
        src = song(line("Chim bay",0,1), line("chíp",1,2))
        src["music"].pop("lipSync")
        tl = build_timeline(src)
        self.assertTrue(tl["mouthCues"])
        src["mouthCues"] = [dict(actor="Pip",start=1,end=2,shape="o")]
        for value in (False, {"enabled":False}):
            src["music"]["lipSync"] = value
            other = build_timeline(src)
            self.assertNotIn("vocalEvents", other)
            self.assertEqual(other["mouthCues"], [])
            self.assertEqual(other["_draft"], tl["_draft"])
            other = build_timeline(dict(src,director=False,shots=[{"start":0}]))
            self.assertEqual(other["mouthCues"], [])


def voice(**override):
    return {**dict(emitter="Pip", source="dialogue", visible=True,
                   origin="mouth", status="confirmed"), **override}


class SourceTests(unittest.TestCase):
    def setUp(self):
        self.src = song(line("Chim kêu chíp", 0, 2, singer="Pip"),
                        line("Ai đó", 3, 4, words=[line("Ai",3,3.4),line("đó",3.6,4)]))
        self.src["music"]["lipSync"] = True

    def test_sung_reply_changes_actor_mid_line_and_never_uses_the_scene_lead(self):
        plan = dict(beats=[dict(actor="kid", action="listen", line=1)],
                    voiceEvents=[dict(line=1,source="song"),
                                 voice(line=2,word=1,source="character_song"),
                                 voice(line=2,word=2,source="character_song",emitter="Nau")])
        tl = build_timeline(self.src, direction=plan)
        self.assertEqual([(n["actor"],n["start"],n["end"]) for n in tl["vocalEvents"]],
                         [("Pip",3,3.4),("Nau",3.6,4)])
        self.assertEqual(tl["lipSyncReport"]["singingLines"], {"Pip":[2],"Nau":[2]})
        self.assertEqual(tl["lipSyncReport"]["backgroundSongLines"], [1])
        self.assertEqual(tl["lipSyncReport"]["unassignedWords"], [])
        self.assertFalse(any(c["actor"]=="kid" or c["start"]<3 for c in tl["mouthCues"]))
        plan["voiceEvents"].pop()
        tl = build_timeline(self.src,direction=plan)
        self.assertEqual(tl["lipSyncReport"]["unassignedWords"],[dict(line=2,word=2)])
        self.assertIn("review-voice-sources",[r["code"] for r in tl["directorReview"]])

    def test_background_only_prompts_director_but_never_opens_mouth(self):
        self.src["voiceEvents"] = [dict(line=i,source="song") for i in (1,2)]
        tl = build_timeline(self.src)
        self.assertEqual(tl["mouthCues"], [])
        self.assertIn("check-background-song",[r["code"] for r in tl["directorReview"]])

    def test_sung_duet_requires_each_visible_confirmed_role_and_respects_mutes(self):
        event = voice(line=2,source="character_song")
        self.src["voiceEvents"] = [event, dict(event,emitter="Nau"),
                                   dict(event,emitter="kid",visible=False),
                                   dict(event,emitter="kid",status="pending")]
        self.src["lyrics"][1]["words"][0]["vocal"] = False
        assign(self.src,None)
        self.assertEqual([(n["actor"],n["word"]) for n in self.src["vocalEvents"]],
                         [("Pip",2),("Nau",2)])
        self.assertEqual(len(self.src["lipSyncReport"]["sourceReview"]),1)

    def test_sustained_sung_glides_articulate_repeats_and_keep_authored_shapes(self):
        self.src["lyrics"] = [line("Meo meo",1,2,words=[line("Meo",1,1.5),line("meo",1.5,2)])]
        event = voice(line=1,source="character_song")
        self.src["voiceEvents"] = [event]
        cues = assign(self.src,None)
        self.assertEqual([c["shape"] for c in cues],["open","o","rest","open","o"])
        self.assertEqual(cues[-1]["end"],2)
        event["shape"]="open"
        self.assertNotIn("o",[c["shape"] for c in assign(self.src,None)])

    def test_no_auto_assignment_to_singer_actor_or_only_character(self):
        for option in (True, {}, {"policy": "sources"}):
            self.src["music"]["lipSync"] = option
            tl = build_timeline(self.src)
            self.assertEqual(tl["mouthCues"], [])
            self.assertEqual(tl["vocalEvents"], [])
            self.assertEqual(tl["lipSyncReport"]["unassignedLines"], [1,2])
            self.assertEqual(tl["_draft"]["voiceEvents"], [])
            self.assertTrue(any(r["code"] == "review-voice-sources" for r in tl["directorReview"]))
        self.src["cast"] = {"kid":{"kind":"child"}}
        self.src["lyrics"] = [line("Chíp chíp",0,2)]
        self.assertEqual(assign(self.src,None), [])

    def test_confirmed_dialogue_is_anchored_to_words_not_scene_lead(self):
        plan = dict(beats=[dict(actor="kid", action="listen", line=1, singer="kid"),
                           dict(actor="kid", action="sing", line=2, singer="kid")],
                    voiceEvents=[dict(source="song",line=1), voice(line=2,text="Ai đó")])
        before = deepcopy((self.src, plan))
        tl = build_timeline(self.src,direction=plan)
        self.assertEqual(before, (self.src,plan))
        self.assertEqual([(n["actor"],n["start"],n["end"]) for n in tl["vocalEvents"]],
                         [("Pip",3,3.4),("Pip",3.6,4)])
        self.assertTrue(all(c["start"]>=3 for c in tl["mouthCues"]))
        self.assertEqual(tl["lipSyncReport"]["unassignedLines"],[])
        plan["voiceEvents"][1] = voice(line=2,word=2,text="đó")
        self.assertEqual(len(build_timeline(self.src,direction=plan)["vocalEvents"]),1)

    def test_muted_sources_and_unreviewed_sounds(self):
        self.src["voiceEvents"] = [voice(line=1,source=k) for k in
                                   ("song","narration","unknown","offscreen","other_fx")]
        self.src["voiceEvents"] += [voice(line=2,origin="wings"),voice(line=2,visible=False),
                                     voice(line=1,status="pending"),
                                     dict(source="vocal_effort",status="confirmed",emitter="Pip",line=2)]
        self.assertEqual(assign(self.src,None),[])
        self.assertEqual(len(self.src["lipSyncReport"]["sourceReview"]),3)

    def test_overlapping_effects_in_a_song_and_unrelated_silence(self):
        self.src["voiceEvents"] = [voice(source="animal_call",start=.18,end=.74)]
        plan = dict(beats=[dict(actor="kid",action="dance",line=1,vocal=False)],
                    voiceEvents=[voice(source="vocal_effort",emitter="Nau",start=.3,end=.5,shape="wide")])
        tl=build_timeline(self.src,direction=plan)
        self.assertEqual(tl["mouthCues"], [dict(actor="Pip",start=.18,end=.74,shape="o"),
                                           dict(actor="Nau",start=.3,end=.5,shape="wide")])
        self.assertEqual([e["voiceIndex"] for e in tl["vocalEvents"]],[0,1])
        self.src.update(lyrics=[], director=False, shots=[{"start":0}])
        tl=build_timeline(self.src)
        self.assertEqual(tl["lipSyncReport"]["method"],"no-lyrics")
        self.assertEqual(tl["mouthCues"],[dict(actor="Pip",start=.18,end=.74,shape="o")])

    def test_manual_openings_need_support_and_mute_wins(self):
        self.src["voiceEvents"]=[voice(line=2)]
        cue=dict(actor="Pip", start=3.1,end=3.3,shape="o")
        self.assertIn(cue, assign(self.src,None,[cue]))
        for bad in (dict(cue,start=1),dict(cue,actor="kid"),dict(cue,end=3.9)):
            with self.assertRaisesRegex(ValueError,"confirmed"):
                assign(self.src,None,[bad])
        self.src["lyrics"][1]["vocal"]=False
        self.assertEqual(assign(self.src,None),[])

    def test_invalid_or_conflicting_source_data(self):
        for bad in ({},[None],[voice(line=1,word=0)],[voice(line=0)],
                    [voice(line=1,text="sai")],[voice(line=2,start=3,end=4)],
                    [voice(line=2,emitter="nobody")],[voice(line=2,source="unsupported")],
                    [voice(start=1,end=20)], [voice(start=1,end=2,shape="unknown")],
                    [voice(line=2),voice(start=3,end=3.2)]):
            self.src["voiceEvents"]=bad
            with self.subTest(bad=bad),self.assertRaises(ValueError):
                assign(self.src,None)
        with self.assertRaisesRegex(ValueError,"policy"):
            enabled({"music":{"lipSync":{"policy":"anything"}}})
