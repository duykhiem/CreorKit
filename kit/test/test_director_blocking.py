"""Synthetic tests for the director's spatial and timing decisions."""
from copy import deepcopy
from itertools import pairwise
import unittest

from kit.director_blocking import block
from kit.music_timeline import build_timeline

CAST = {kind: {"kind": kind} for kind in ("cat", "bird", "rabbit", "bee")}


def beat(n, actor="cat", action="sing", *, seconds=3, **kwargs):
    return dict(id=f"b{n}", actor=actor, action=action,
                start=n*seconds, end=(n+1)*seconds, **kwargs)


class BlockingTests(unittest.TestCase):
    def test_relay(self):
        rows = [beat(0, action="paw", target="ball", contact=1.8, changeAt=2,
                     set={"hit": True}, location="garden"),
                beat(1, "rabbit", "listen", target="ball"),
                beat(2, "bird", "fly", location="grove")]
        original = deepcopy(rows)
        data = block(rows, CAST, 9, seed=7)
        self.assertEqual(rows, original)
        self.assertEqual(data, block(rows, CAST, 9, seed=7))
        self.assertEqual(list(data["world"]["anchors"]), ["garden", "grove"])
        self.assertEqual(data["world"]["landscape"]["seed"], 7)
        self.assertEqual([t["type"] for t in data["transitions"]], ["relay", "follow"])
        self.assertEqual(data["transitions"][0]["via"], "ball")
        self.assertEqual(data["performances"][0]["aim"], "ball")
        self.assertTrue(data["performances"][1]["pose"]["flip"])
        self.assertEqual(len(data["props"]), 1)
        keys = data["paths"]["ball"]
        self.assertTrue(all(a[0] < b[0] for a, b in pairwise(keys)))
        self.assertGreater(keys[-1][1], keys[0][1])
        self.assertLess(min(k[2] for k in keys), min(keys[0][2], keys[-1][2]))
        tl = build_timeline(dict(channel="TEST", duration=9, bpm=120, cast=CAST,
                                 shots=[{"start": 0, "actors": {}}],
                                 story={"events": data.pop("events")}, **data))
        self.assertEqual(tl["story"]["warnings"], [])
        self.assertEqual(tl["story"]["states"][-1], {"at": 2, "values": {"hit": True}})

    def test_fast_responses_hold_one_camera(self):
        rows = [beat(i, "cat" if i%2 == 0 else "rabbit", seconds=.8) for i in range(150)]
        data = block(rows, CAST, 120)
        keys = data["world"]["camera"]
        self.assertTrue(all(a["at"] < b["at"] for a, b in pairwise(keys)))
        self.assertEqual(len({(k["x"], k["y"], k["zoom"]) for k in keys}), 1)
        for actor in ("cat", "rabbit"):
            windows = [e for e in data["events"] if e["actor"] == actor]
            self.assertEqual((windows[0]["enter"], windows[-1]["exit"]), (0, 120))
            for a, b in pairwise(windows):
                self.assertEqual(a["exit"], b["enter"])

    def test_cuts_and_same_actor_movement(self):
        rows = [beat(0, "bird", "fly"), beat(1, "bird", "listen"),
                beat(2, "bird", "sing", location="grove")]
        data = block(rows, CAST, 9)
        self.assertEqual([t["type"] for t in data["transitions"]], ["follow", "cut"])
        end = data["performances"][0]["path"][-1]
        start = data["performances"][1]["path"][0]
        self.assertEqual(start, end)
        self.assertEqual([k["at"] for k in data["world"]["camera"] if k.get("cut")], [6])
        self.assertEqual(data["events"][1]["exit"], 6)
        self.assertEqual(data["events"][2]["enter"], 6)
        self.assertNotEqual(start[1], data["performances"][2]["path"][0][1])

    def test_consecutive_walks_keep_moving(self):
        rows = [beat(i, "rabbit", "walk", facing=-1) for i in range(5)]
        data = block(rows, CAST, 15)
        end = data["performances"][0]["path"][0]
        for track in data["performances"]:
            a, b = track["path"]
            self.assertEqual(a, end)
            self.assertGreater(a[1], b[1])
            end = b

    def test_manual_windows_and_camera(self):
        data = block([beat(0, action="listen", exit=3.6),
                      beat(1, "rabbit", enter=2.5, framing="close", facing=-1),
                      beat(2, "bee", "hover", target="flower", transition="reveal")],
                     CAST, 9)
        a, b, c = data["events"]
        self.assertEqual((a["exit"], b["enter"]), (3.6, 2.5))
        self.assertEqual(b["transition"], "gaze")
        self.assertEqual(c["transition"], "reveal")
        self.assertLess(a["height"], b["height"])
        self.assertIn(c["contact"], [k[0] for k in data["paths"]["flower"]])
        self.assertGreater(data["props"][0]["end"], c["contact"])

    def test_return_in_new_place_after_other_performers(self):
        rows = [beat(0, "rabbit", "wave", location="meadow"),
                beat(1, "bird", "fly", location="grove"),
                beat(2, "cat", "sing"),
                beat(3, "rabbit", "walk")]
        data = block(rows, CAST, 12)
        first, _, _, last = data["events"]
        self.assertEqual(last["transition"], "follow")
        self.assertLess(first["exit"]+1/60, last["enter"])
        self.assertGreater(first["exit"], first["end"])
        self.assertLess(last["enter"], last["start"])

    def test_reject_invalid_decisions(self):
        for rows in ([beat(0), beat(1, transition="relay")],
                     [beat(0), beat(1, "bee", transition="hold")],
                     [beat(0, exit=4), beat(1, transition="cut")],
                     [beat(0, height=float("nan"))],
                     [beat(0, contact=3)],
                     [beat(0), beat(1, location="pond", transition="handoff")],
                     [beat(0), beat(0)]):
            with self.subTest(rows=rows), self.assertRaises(ValueError):
                block(rows, CAST, 6)


if __name__ == "__main__":
    unittest.main()
