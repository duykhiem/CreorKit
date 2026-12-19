"""Review a synthetic two-actor scene, with no external files."""
from copy import deepcopy
import unittest

from kit.director_review import review
from kit.music_timeline import build_timeline


def scene():
    events = [
        dict(id="tap", actor="cat", start=0, end=2, action="paw", contact=1,
             target="bell", set={"rang": True}),
        dict(id="hear", actor="bee", start=2, end=4, action="listen", transition="handoff"),
    ]
    return build_timeline(dict(
        channel="TEST", bpm=120, fps=60, duration=4, shots=[dict(start=0)],
        story=dict(initial={"rang": False}, events=events),
        cast={"cat": {"kind": "cat"}, "bee": {"kind": "bee"}},
        lyrics=[dict(start=0, end=2, text="Rung lên"), dict(start=2, end=4, text="Nghe nào")],
        performances=[dict(event="tap", path=[[0, 500, 600, 1]], aim="bell"),
                      dict(event="hear", path=[[0, 800, 500]])],
        transitions=[{"from": "tap", "to": "hear", "type": "handoff", "at": 2, "via": "bell"}],
        paths={"bell": [[0, 600, 500]]},
        props=[dict(id="bell", path="bell", start=0, end=4)],
    ))


def codes(tl):
    return [f["code"] for f in review(tl)]


class ReviewTests(unittest.TestCase):
    def test_clean_and_pure(self):
        tl = scene()
        before = deepcopy(tl)
        self.assertEqual(review(tl), [])
        self.assertEqual(tl, before)

    def test_union_and_unscored_interval(self):
        tl = scene()
        tl["duration"] = 8
        tl["story"]["events"][1].update(start=0, end=.75, enter=0)
        tl["story"]["events"][0].update(end=.75, contact=.5, changeAt=.5)
        self.assertEqual(codes(tl), ["lyric-gap", "lyric-gap", "bridge-gap"])
        tl["story"]["events"] = []
        self.assertIn("missing-story", codes(tl))

    def test_runtime_contract(self):
        tl = scene()
        tl["performances"].extend([
            dict(event="none"), dict(actor="fox"),
            dict(actor="bee", path="bell", start=2, end=3),
        ])
        tl["paths"]["bad"] = [[0, 0, 1], [0, 1, 2]]
        tl["performances"][0]["aim"] = "missing"
        self.assertCountEqual(codes(tl), ["unknown-event", "invalid-track", "bad-path",
                                         "invalid-track-path", "track-overlap"])
        self.assertTrue(all(f["severity"] == "error" for f in review(tl)))

    def test_adjacent_tracks_allowed(self):
        tl = scene()
        tl["performances"][0]["end"] = 2
        tl["performances"].append(dict(actor="cat", start=2, end=4, path="bell"))
        self.assertEqual(review(tl), [])

    def test_cut_does_not_require_shared_frame(self):
        tl = scene()
        tl["performances"][0]["end"] = 2
        tl["performances"][1]["start"] = 2
        self.assertEqual(codes(tl), ["no-overlap"])
        tl["transitions"][0].update(type="cut", via=None)
        self.assertEqual(review(tl), [])

    def test_target_time_and_distance(self):
        tl = scene()
        tl["paths"]["bell"] = [[0, 500, 500], [1, 1600, 500]]
        finding, = review(tl)
        self.assertEqual((finding["event"], finding["at"], finding["code"]), ("tap", 1, "distant-contact"))
        tl["props"][0]["start"] = 3
        self.assertEqual(codes(tl), ["prop-absent", "missing-relay"])

    def test_state_and_acting_notes_are_advisory(self):
        tl = scene()
        tl["story"]["initial"]["rang"] = True
        tl["story"]["events"][0]["changeAt"] = .5
        tl["performances"][0]["pose"] = {"action": "walk"}
        self.assertEqual(codes(tl), ["action-override", "early-change", "same-state"])
        self.assertFalse(any(f["severity"] == "error" for f in review(tl)))

    def test_chorus_is_not_an_error(self):
        tl = build_timeline(dict(channel="TEST", bpm=120, duration=5, shots=[dict(start=0)],
                                 story=dict(events=[dict(actor="bee", action="dance", start=i, end=i+1)
                                                    for i in range(5)])))
        self.assertEqual(codes(tl), ["missing-result", "repetition"])
        self.assertTrue(all(f["severity"] == "info" for f in review(tl)))

    def test_camera_distinguishes_pan_from_cut(self):
        tl = scene()
        camera = [dict(at=0, x=0, y=0, zoom=1), dict(at=.2, x=1600, y=0, zoom=1)]
        tl["world"] = {"camera": camera}
        self.assertEqual(codes(tl), ["fast-pan"])
        camera[1]["cut"] = True
        self.assertEqual(review(tl), [])
        camera[1]["at"] = 0
        self.assertEqual(codes(tl), ["camera-time"])

    def test_missed_action_and_static_walk(self):
        tl = scene()
        tl["story"]["events"][0]["action"] = "walk"
        tl["performances"][1].update(start=0, end=2)
        self.assertEqual(codes(tl), ["in-place", "missed-action"])
