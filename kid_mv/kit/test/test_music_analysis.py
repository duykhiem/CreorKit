from pathlib import Path
import importlib.util
import tempfile
import unittest
from unittest.mock import patch
from kit import music_analysis as m


class AnalysisTests(unittest.TestCase):
    def test_override(self):
        result = {"bpm": 99, "beats": [.1, .7, 1.3], "sections": []}
        with patch.object(m, "analyze", return_value=result):
            tl = dict(music={"analyze": True}, audio="song.wav", duration=2, bpm=120)
            m.apply_analysis(tl)
            self.assertNotIn("beats", tl)
            self.assertEqual(tl["bpm"], 120)
            self.assertEqual(tl["analysis"]["bpm"], 99)
            del tl["bpm"]
            m.apply_analysis(tl)
            self.assertEqual(tl["beats"], result["beats"])

    @unittest.skipUnless(importlib.util.find_spec("librosa"), "optional librosa")
    def test_two_tone_click_track(self):
        import numpy as np
        import soundfile as sf
        sr = 22050
        with tempfile.TemporaryDirectory() as d:
            filename = Path(d) / "click.wav"
            y = np.zeros(sr*16)
            t = np.arange(sr//8)/sr
            for i in range(32):
                first = sr//4+i*(sr//2)
                y[first:first+len(t)] = np.sin(2*np.pi*(220 if i<16 else 880)*t)*np.exp(-35*t)
            sf.write(filename, y, sr)
            result = m.analyze(filename, 16, {"sectionCount": 2})
            self.assertAlmostEqual(result["bpm"], 120, delta=3)
            self.assertGreaterEqual(len(result["beats"]), 28)
            self.assertLess(np.median([abs((b-.25+.25)%.5-.25) for b in result["beats"]]), .05)
            self.assertAlmostEqual(result["sections"][1]["start"], 8, delta=1)
            self.assertEqual(result["sections"][-1]["end"], 16)
            sf.write(filename, y*0, sr)
            with self.assertRaisesRegex(ValueError, "silent"):
                m.analyze(filename, 16, {})
