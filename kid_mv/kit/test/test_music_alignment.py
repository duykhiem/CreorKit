import copy
import json
import tempfile
import unittest
from pathlib import Path

from kit.music_alignment import align_words, extract_features, np
from kit.music_lyrics import _words


class ManualAlignmentTests(unittest.TestCase):
    def test_explicit_timings_need_no_audio_or_optional_packages(self):
        rows = [{"start": 2, "end": 4, "text": "Hát",
                 "words": [{"text": "Hát", "start": 2.25, "end": 3, "actor": "a"}]}]
        result, report = align_words(rows, None)
        self.assertEqual(result, rows)
        self.assertEqual(report["manualWords"], 1)
        self.assertEqual(report["alignedWords"], 0)


@unittest.skipIf(np is None, "Needs kit/requirements-music.txt")
class AcousticAlignmentTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.wav = Path(tmp.name)/"bản thu.wav"
        self.rows = [dict(text="Mây ơi mây", start=0, end=2),
                     dict(text="Mây ơi mây", start=2, end=4)]
        self.notes = [(.19, .40), (.49, .63), (1.10, 1.74),
                      (2.18, 2.41), (2.47, 2.64), (3.13, 3.79)]

    def record(self, notes, stereo=False, sr=16000, duration=4):
        import soundfile as sf
        t = np.arange(duration*sr)/sr
        y = np.zeros(len(t))
        for j, (a, b) in enumerate(notes):
            phase = 2*np.pi*(335+35*j)*t
            env = np.clip((t-a)*90, 0, 1)*np.clip((b-t)*55, 0, 1)
            y += env*(.29*np.sin(phase) + .21*np.sin(2*phase) + .09*np.sin(4*phase))
        if stereo:
            # Wide accompaniment has ten competing attacks per line.
            noise = .25*np.sin(2*np.pi*810*t)*np.maximum(0, np.sin(2*np.pi*5*t))
            y = np.column_stack([y+noise, y-noise])
        sf.write(self.wav, y, sr)

    def test_irregular_repeated_notes_with_sustain_and_backing(self):
        original = copy.deepcopy(self.rows)
        for stereo in [False, True]:
            with self.subTest(stereo=stereo):
                self.record(self.notes, stereo, 44100)
                rows, report = align_words(self.rows, self.wav, beats=[0, .6, 1.2])
                self.assertEqual(self.rows, original)
                self.assertEqual(report["alignedWords"], 6)
                self.assertGreater(report["confidence"], .8)
                self.assertFalse(report["reviewLines"])
                json.dumps([rows, report], allow_nan=False)
                for row, old in zip(rows, self.rows):
                    self.assertEqual({k: row[k] for k in old}, old)
                    self.assertEqual([w["text"] for w in _words(row)], old["text"].split())
                words = [w for r in rows for w in r["words"]]
                for word, (a, b) in zip(words, self.notes):
                    self.assertAlmostEqual(word["start"], a, delta=.035)
                    self.assertAlmostEqual(word["end"], b, delta=.045)

    def test_precomputed_features_and_mixed_manual_rows(self):
        self.record(self.notes)
        self.rows[0]["words"] = [dict(start=.3, end=1.8, text="Mây ơi mây")]
        rows, report = align_words(self.rows, None, bpm=100, features=extract_features(self.wav))
        self.assertEqual(rows[0], self.rows[0])
        self.assertEqual(report["manualWords"], 1)
        self.assertEqual(report["alignedWords"], 3)
        self.assertAlmostEqual(rows[1]["words"][-1]["start"], 3.13, delta=.035)

    def test_silence_and_dense_lines_are_flagged_and_bounded(self):
        self.record([])
        self.rows.append(dict(start=4, end=4.1, text="la " * 120))
        rows, report = align_words(self.rows, self.wav)
        self.assertEqual(report["confidence"], 0)
        self.assertEqual(report["reviewLines"], [0, 1, 2])
        self.assertTrue(report["warnings"])
        self.assertEqual(sum(len(_words(row)) for row in rows), 126)

    def test_missing_or_corrupt_audio_fails_locally(self):
        with self.assertRaises(ValueError):
            align_words(self.rows, self.wav)
        self.wav.write_bytes(b"broken")
        with self.assertRaises(ValueError):
            align_words(self.rows, self.wav)

    def test_long_outro_does_not_steal_words_or_change_line_bounds(self):
        self.record(self.notes[:3] + [(4., 4.3), (9., 10.), (12., 12.4)], duration=14)
        line = {**self.rows[0], "end": 14}
        rows, report = align_words([line], self.wav, bpm=100)
        self.assertEqual(rows[0]["end"], 14)
        self.assertEqual(report["reviewLines"], [0])
        for word, (a, b) in zip(_words(rows[0]), self.notes[:3]):
            self.assertAlmostEqual(word["start"], a, delta=.035)
            self.assertAlmostEqual(word["end"], b, delta=.045)

    def test_mp3_decoder_keeps_absolute_times(self):
        import soundfile as sf
        if "MP3" not in sf.available_formats():
            self.skipTest("No local MP3 encoder in libsndfile")
        self.wav = self.wav.with_suffix(".mp3")
        self.record(self.notes, True)
        rows, _ = align_words(self.rows, self.wav, bpm=100)
        for word, (a, _) in zip([w for row in rows for w in _words(row)], self.notes):
            self.assertAlmostEqual(word["start"], a, delta=.045)
