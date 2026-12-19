"""No installed software, network access or external accounts needed."""
import importlib.util
from contextlib import redirect_stdout, redirect_stderr
from io import StringIO
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch


spec=importlib.util.spec_from_file_location("lemo_adapter", Path(__file__).resolve().parents[1]/"adapter.py")
adapter=importlib.util.module_from_spec(spec)
spec.loader.exec_module(adapter)


class AdapterTests(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root=Path(temp.name).resolve()
        self.project=self.root/"videos"/"demo"
        self.lib=self.root/"clone with spaces"
        for folder in ("styles","core","tools"):
            (self.lib/folder).mkdir(parents=True)
        for name in ("AGENTS.md","DIRECTOR.md","TECHNIQUE.md","LICENSE"):
            (self.lib/name).write_text("fixture",encoding="utf8")
        runner=patch.object(adapter.subprocess,"run")
        self.run_cli=runner.start()
        self.addCleanup(runner.stop)
        self.run_cli.return_value.returncode=7
        path=patch.object(adapter.shutil,"which",return_value="claude.exe")
        self.cli=path.start()
        self.addCleanup(path.stop)

    def call(self, *args):
        self.stdout=StringIO()
        self.stderr=StringIO()
        with redirect_stdout(self.stdout),redirect_stderr(self.stderr):
            return adapter.main([*args,"--clone",str(self.lib)],root=self.root)

    def test_probe_never_launches_or_creates(self):
        self.assertEqual(self.call("--check"),0)
        self.assertTrue(json.loads(self.stdout.getvalue())["ready"])
        self.cli.return_value=None
        self.assertEqual(self.call("--check"),1)
        self.assertEqual(self.call("demo","--channel","TV","--run"),1)
        self.cli.return_value="claude.exe"
        self.lib=self.root/"empty"
        self.assertEqual(self.call("--check"),1)
        self.assertIn("AGENTS.md",json.loads(self.stdout.getvalue())["missing"])
        self.assertFalse((self.root/"videos").exists())
        self.run_cli.assert_not_called()

    def test_offline_then_explicit_interactive_resume(self):
        brief='Bầu trời "mới" | & $HOME %USERPROFILE%'
        self.assertEqual(self.call("demo","--channel","TV","--brief",brief),0)
        self.run_cli.assert_not_called()
        self.assertEqual(json.loads((self.project/"creorkit.json").read_text()),{"engine":"lemo-opuscar"})
        handoff=self.project/"brief.json"
        before=handoff.read_bytes()
        self.assertEqual(json.loads(before)["brief"],brief)
        self.assertEqual(self.call("demo","--channel","OTHER"),1)
        self.assertEqual(self.call("demo","--run","--brief","new"),1)
        self.assertEqual(self.call("demo","--run"),7)
        self.assertEqual(before,handoff.read_bytes())
        self.run_cli.assert_called_once()
        argv=self.run_cli.call_args.args[0]
        self.assertEqual(argv[0],"claude.exe")
        self.assertNotIn(brief,argv[1])
        self.assertIn(str(self.lib),argv[1])
        self.assertEqual(self.run_cli.call_args.kwargs,dict(cwd=self.project,check=False))

    def test_run_new_project_in_its_own_folder(self):
        self.assertEqual(self.call("demo","--channel","TV","--run"),7)
        self.run_cli.assert_called_once()
        self.assertEqual(self.run_cli.call_args.kwargs["cwd"],self.project)

    def test_bad_slug_missing_channel_and_other_engine(self):
        for slug in ("../bad","a/b","con","COM1",".",r"foo\bar"):
            self.assertEqual(self.call(slug,"--channel","TV"),1)
        self.assertEqual(self.call("demo"),1)
        self.assertFalse(self.project.exists())
        self.project.mkdir(parents=True)
        (self.project/"creorkit.json").write_text('{"engine":"other"}')
        (self.project/"brief.json").write_text('{"slug":"demo","channel":"TV"}')
        self.assertEqual(self.call("demo","--run"),1)
        self.run_cli.assert_not_called()
