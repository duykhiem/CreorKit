"""Synthetic editorial fixtures. No private media or song data."""
from copy import deepcopy
import json
from pathlib import Path
import unittest

from kit.music_director import storyboard
from kit.music_timeline import build_timeline
from kit.director_brief import build_brief


class Safety(unittest.TestCase):
    def setUp(self):
        self.song = dict(channel="TEST", bpm=120, fps=60, duration=6, director=True, safetyReview=True,
                         cast={"kid": {"kind":"cat"}, "mom":{"kind":"cat"}, "pal":{"kind":"bird"}},
                         lyrics=[dict(start=1, end=4, text="Vui bên nhau")])
        self.plan = build_timeline(self.song)["_draft"]
        self.plan.update(draft=False, reason="Trò chơi trong nhà",
                         beats=[dict(actor="kid", action="listen", start=0, end=3),
                                dict(actor="mom", action="dance", start=3, end=6)])
        for p in self.plan["pitches"]:
            p["safety"] = dict(decision="pass", reason="Chơi cùng mẹ, xa vật nguy hiểm")
        self.span = dict(start=0, end=6, actors=["kid","mom"], hazards=[],
                         action="Cùng mẹ đón bạn", outcome="Bạn nhỏ vui vẻ")
        self.plan["safety"] = dict(ages=dict(kid="preschool",mom="adult",pal="child"), spans=[self.span])

    def codes(self):
        return [n["code"] for n in build_timeline(self.song,direction=self.plan)["directorReview"]
                if n["severity"]=="error"]

    def test_pending_to_reviewed(self):
        draft = build_timeline(self.song)
        self.assertEqual([p["safety"]["decision"] for p in draft["_draft"]["pitches"]], ["pending"]*3)
        self.assertFalse(any(n["severity"]=="error" for n in draft["directorReview"]))
        self.assertTrue(build_brief(draft)["safetyReview"])
        tl = build_timeline(self.song,direction=self.plan)
        self.assertIn(self.span["action"],storyboard(tl))
        self.assertEqual(self.codes(),[])
        self.plan["pitches"][0]["safety"]["decision"]="pending"
        self.assertIn("safety-pitch", self.codes())
        self.plan["pitches"][0]["safety"]["decision"]="reject"
        self.plan["selected"]=self.plan["pitches"][0]["id"]
        self.assertIn("safety-veto",self.codes())

    def test_safe_dialogue_sample(self):
        root=Path(__file__).resolve().parents[2]/"examples"/"safe-dialogue"
        self.song=json.loads((root/"song.json").read_text("utf8"))
        self.plan=json.loads((root/"direction.json").read_text("utf8"))
        tl=build_timeline(self.song,direction=self.plan)
        self.assertEqual(tl["directorReview"],[])
        self.assertEqual([(v["actor"],v["source"]) for v in tl["vocalEvents"]],
                         [("kit","animal_call"),("mom","dialogue"),("mom","dialogue")])
        self.assertTrue(all(c["start"]>=1.62 for c in tl["mouthCues"]))
        self.plan["selected"]="leave"
        self.assertIn("safety-veto",self.codes())

    def test_coverage_and_silent_roles(self):
        self.span["end"]=5.99
        self.span["actors"].remove("mom")
        self.assertCountEqual(self.codes(),["safety-coverage","safety-missing-role"])
        del self.plan["safety"]
        self.assertIn("safety-missing",self.codes())

    def test_boat_and_unsafe_reward(self):
        self.span.update(hazards=["boat","water"], action="Đi thuyền",caregiver="pal",rewardsRisk=True)
        self.assertCountEqual(self.codes(),["safety-supervision","safety-mitigation","safety-boat"])
        self.span.update(caregiver="mom",attentive=True,mitigation="Mẹ ở cạnh, bé mặc áo phao",
                         rewardsRisk=False,lifeJackets=["kid"])
        self.assertEqual(self.codes(),[])
        self.span["hazards"].append("jump_over_water")
        self.assertIn("safety-unsafe-action", self.codes())
        self.plan["safety"]["ages"]["kid"]="unknown"
        self.assertIn("safety-unknown",self.codes())

    def test_signal_only_requires_clarification(self):
        self.span["action"]="Bé cầm thuyền gỗ"
        self.assertIn("safety-context",self.codes())
        self.span["context"]="Đồ chơi trên thảm ở nhà"
        self.assertEqual(self.codes(),[])
        self.song["cast"]["kid"]["ageBand"]="child"
        self.assertIn("safety-age-conflict",self.codes())

    def test_clue_reveal(self):
        a,b=self.plan["beats"]
        a["clue"]=dict(key="coat",value="white",candidate={"coat":"grey"})
        b["clue"]=dict(key="iris",value="blue",candidate={"iris":"brown"})
        b["detail"]=dict(x=.1,y=.7,ratio=1.5)
        before=deepcopy(self.plan)
        tl=build_timeline(self.song,direction=self.plan)
        self.assertEqual(before,self.plan)
        self.assertIn("clue-continuity",[n["code"] for n in tl["directorReview"]])
        b["clue"]["candidate"]["coat"]="white"
        tl=build_timeline(self.song,direction=self.plan)
        self.assertNotIn("clue-continuity",[n["code"] for n in tl["directorReview"]])
        self.assertEqual(tl["story"]["events"][1]["framing"],"close")
        self.assertGreater(tl["world"]["camera"][-1]["zoom"],3)
        self.assertLess(tl["performances"][0]["aim"][0][0],tl["transitions"][0]["start"])
        b["detail"]["ratio"]=10
        with self.assertRaises(ValueError):
            build_timeline(self.song,direction=self.plan)
