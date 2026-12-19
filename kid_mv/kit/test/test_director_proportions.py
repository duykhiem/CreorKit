import unittest
from copy import deepcopy

from kit.director_proportions import profiles
from kit.music_timeline import build_timeline


class ProportionTest(unittest.TestCase):
    def test_compiled_by_default_without_editing_the_cast(self):
        cast = dict(hero=dict(kind="cat", posture="upright"),
                    parent=dict(kind="cat", assetId="example", ageBand="adult"),
                    friend=dict(kind="child"), bird=dict(kind="bird"))
        original = deepcopy(cast)
        tl = build_timeline(dict(channel="TEST", duration=2, shots=[{"start": 0}], cast=cast))
        self.assertEqual(original, cast)
        p = tl["proportions"]
        self.assertGreater(p["hero"]["headShare"], p["parent"]["headShare"])
        self.assertEqual(p["parent"]["posture"], "auto")
        self.assertEqual(p["friend"]["posture"], "upright")
        self.assertEqual(p["bird"], {"posture": "natural"})

    def test_age_hint_and_manual_setting(self):
        p = profiles(dict(cast={"a": dict(kind="rabbit"), "b": dict(kind="fox", headShare=.47)},
                          direction={"safety": {"ages": {"a": "adult"}}}))
        self.assertEqual(p["a"]["headShare"], .48)
        self.assertEqual(p["b"]["headShare"], .47)

    def test_reject_invalid_templates(self):
        for actor in [dict(kind="bird", posture="upright"), dict(kind="cat", posture="upright", style="rig"),
                      dict(kind="mouse", headShare=.53), dict(kind="child", posture="bad"),
                      *(dict(kind="child", headShare=x) for x in (.44, .59, True, "0.54", float("nan")))]:
            with self.subTest(actor=actor), self.assertRaises(ValueError):
                profiles({"cast": {"lead": actor}})

    def test_legacy_and_natural(self):
        self.assertEqual(profiles({"cast": ["a"]}), {})
        for kind in ("cat", "mouse", "bee", "duck"):
            self.assertEqual(profiles({"cast": {"role": {"kind": kind}}})["role"], {"posture": "natural"})
