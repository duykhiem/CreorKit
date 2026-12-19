"""Public pipeline tests. No user recordings, network or downloaded models."""
import copy
import json
from pathlib import Path
import tempfile
import unittest

from kit.music_alignment import np
from kit.music_timeline import build_timeline, markers
from kit.director_brief import build_brief


class SyncTests(unittest.TestCase):
    def setUp(self):
        self.song = dict(channel="TEST", fps=60, bpm=120, duration=8,
                         cast={"cat":{"kind":"cat"}, "bird":{"kind":"bird"}},
                         music={"singer":"cat", "lipSync":{"policy":"legacy"}},
                         lyrics=[dict(start=1, end=3, text="Mèo ơi"),
                                 dict(start=4, end=6, text="Chíp chíp chíp")],
                         shots=[{"start":0}])

    def test_partial_manual_and_missing_audio(self):
        self.song["lyrics"][0]["words"] = [dict(text="Mèo", start=1.2, end=1.8),
                                           dict(text="ơi", start=2, end=2.7)]
        old = copy.deepcopy(self.song)
        tl = build_timeline(self.song)
        self.assertEqual(self.song,old)
        self.assertEqual(tl["lipSyncReport"]["method"], "estimated")
        self.assertEqual(tl["lipSyncReport"]["manualWords"],2)
        self.assertEqual(tl["lipSyncReport"]["reviewLines"],[2])
        self.assertEqual([e["confidence"] for e in tl["vocalEvents"]],[1,1,0,0,0])
        self.assertEqual(tl["lyrics"][0],self.song["lyrics"][0])
        self.assertIn("cat · Mèo",markers(tl))
        self.assertEqual(tl["lipSyncReport"],build_brief(tl)["lipSync"])

    def test_sparse_correction_is_scoped_and_checked_against_original_text(self):
        correction = dict(line=2,word=1,text="Chíp",singer="bird",start=4.11,end=4.45)
        self.song["music"]["lipSync"] = dict(policy="legacy", corrections=[correction])
        tl = build_timeline(self.song)
        self.assertEqual(tl["vocalEvents"][2]["actor"],"bird")
        self.assertEqual(tl["vocalEvents"][2]["start"],4.11)
        self.assertEqual(tl["vocalEvents"][3]["actor"],"cat")
        self.assertEqual(tl["lipSyncReport"]["corrections"],1)
        for bad in [dict(text="sai"),dict(start=2),dict(word=0),dict(singer="unknown"),
                    dict(end=5.8),dict(start=float("nan"))]:
            self.song["music"]["lipSync"]["corrections"] = [{**correction,**bad}]
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                build_timeline(self.song)
        self.song["music"]["lipSync"]["corrections"] = [correction]
        self.song["lyrics"] = tl["lyrics"]
        with self.assertRaisesRegex(ValueError,"authored"):
            build_timeline(self.song)

    @unittest.skipIf(np is None, "requires music extras")
    def test_txt_to_director_two_handoffs_with_an_instrumental_break(self):
        import soundfile as sf
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)
            text = "[Verse]\nMèo kêu meo\n[Chorus]\nChim kêu chíp\n"
            (path/"lyrics.txt").write_text(text,encoding="utf8")
            sr = 16000
            t = np.arange(8*sr)/sr
            notes = [1.18,1.59,2.07,5.45,5.88,6.31]
            y = np.zeros_like(t)
            for i,a in enumerate(notes):
                wave = np.sin(2*np.pi*(340+i*36)*t)
                y += wave*.55*np.clip((t-a)*120,0,1)*np.clip((a+.27-t)*55,0,1)
            bed = .16*np.sin(2*np.pi*900*t)
            sf.write(path/"mix.wav",np.column_stack([y+bed,y-bed]),sr)
            self.song.update(audio=str(path/"mix.wav"),director=True,lyrics=[])
            self.song.pop("shots")
            self.song["music"]["lyricsFile"] = str(path/"lyrics.txt")
            tl = build_timeline(self.song)
            self.assertEqual(tl["lipSyncReport"]["alignedWords"],6)
            self.assertEqual([v["actor"] for v in tl["vocalEvents"]],["cat"]*3+["bird"]*3)
            for got,expected in zip(tl["vocalEvents"],notes):
                self.assertAlmostEqual(got["start"],expected,delta=.045)
            self.assertFalse(any(c["start"]<5.3 and c["end"]>2.6 for c in tl["mouthCues"]))
            self.assertEqual((path/"lyrics.txt").read_text("utf8"),text)
            self.assertEqual(tl["vocalEvents"],build_timeline(self.song,direction=tl["_draft"])["vocalEvents"])
            json.dumps(tl,allow_nan=False)
