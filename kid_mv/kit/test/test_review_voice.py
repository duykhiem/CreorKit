import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from tools.review_voice import review


class VoiceMigrationTests(unittest.TestCase):
    def test_milliseconds_and_seconds_never_auto_confirmed(self):
        report=review(dict(duration=5, vocalEvents=[
            dict(at=10,end=125,actor="bird",kind="fx"),
            dict(at=1200,end=1800,actor="bird",kind="call"),
            dict(start=2,end=3,actor="cat",source="animal_call")]))
        self.assertEqual(report["discardedAsLyric"],1)
        self.assertEqual([(s["start"],s["end"],s["status"]) for s in report["voiceEvents"]],
                         [(.01,.125,"pending"),(2,3,"pending")])
        for bad in (dict(start=1,at=1,end=2),dict(start=1,end=200),dict(at=1)):
            with self.assertRaises(ValueError):
                review(dict(duration=5,vocalEvents=[dict(kind="fx",**bad)]))

    def test_cli_only_writes_stdout(self):
        with tempfile.TemporaryDirectory() as folder:
            path=Path(folder)/"timeline.json"
            src=b'{"duration":5,"vocalEvents":[]}'
            path.write_bytes(src)
            tool=Path(__file__).resolve().parents[2]/"tools/review_voice.py"
            result=subprocess.run([sys.executable,"-B",str(tool),str(path)],cwd=folder,
                                  capture_output=True,check=True)
            self.assertTrue(json.loads(result.stdout)["dryRun"])
            self.assertEqual(path.read_bytes(),src)
            self.assertEqual(list(path.parent.iterdir()),[path])
