"""Create a local Lemo-Opuscar handoff or open it interactively in Claude Code."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[1]
ENGINE = "lemo-opuscar"


def inspect(clone):
    """Probe local files only. Do not invoke plugins, installers or external agents."""
    library = Path(clone or os.getenv("LEMO_OPUSCAR_HOME") or Path.home()/ENGINE).expanduser().resolve()
    cli = shutil.which("claude")
    if cli and os.name=="nt" and Path(cli).suffix.lower() in {".bat",".cmd"}:
        cli = None  # Only call a native executable on Windows, never a shell wrapper.
    missing = [file for file in ("AGENTS.md", "DIRECTOR.md", "TECHNIQUE.md", "LICENSE")
               if not (library/file).is_file()]
    missing.extend(folder+"/" for folder in ("core","tools","styles") if not (library/folder).is_dir())
    return dict(engine=ENGINE, clone=str(library), missing=missing, claude=cli,
                ready=bool(cli and not missing))


def project_path(root, slug):
    if (not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug)
            or re.fullmatch(r"con|prn|aux|nul|com[1-9]|lpt[1-9]", slug)):
        raise ValueError("Use a project slug with lowercase letters, digits and hyphens")
    root = root.resolve()
    target = root/"videos"/slug
    if target.resolve() != target or target.is_symlink():
        raise ValueError("Expected a local project inside videos/")
    return target


def prepare(target, channel, brief, run):
    manifest = target/"creorkit.json"
    handoff = target/"brief.json"
    existing = target.exists()
    if existing:
        if not run or channel is not None or brief is not None:
            raise ValueError("Project exists. To resume use --run without --brief or --channel")
        for file in (manifest, handoff):
            if not file.is_file() or file.resolve() != file:
                raise ValueError(f"Missing or linked handoff file: {file.name}")
        info = json.loads(manifest.read_text(encoding="utf-8-sig"))
        data = json.loads(handoff.read_text(encoding="utf-8-sig"))
        if (not isinstance(info, dict) or info.get("engine") != ENGINE or
                not isinstance(data, dict) or data.get("slug") != target.name):
            raise ValueError("Expected an existing Lemo-Opuscar handoff for this slug")
        channel = data.get("channel")
    if not isinstance(channel, str) or not channel.strip():
        raise ValueError("Specify the confirmed channel with --channel")
    if not existing:
        target.mkdir(parents=True, exist_ok=False)
        for path, item in [(manifest, {"engine": ENGINE}),
                           (handoff, dict(slug=target.name,channel=channel.strip(),brief=brief or ""))]:
            with path.open("x",encoding="utf8") as file:
                json.dump(item, file, ensure_ascii=False, indent=2)
                file.write("\n")


def main(argv=None, *, root=ROOT):
    parser = argparse.ArgumentParser(description=__doc__,allow_abbrev=False)
    parser.add_argument("slug", nargs="?", help="New project name under videos/ or existing handoff for --run")
    parser.add_argument("--channel",help="Confirmed channel name for a new handoff")
    parser.add_argument("--brief",help="Project description saved locally in brief.json")
    parser.add_argument("--clone",help="Trusted local Lemo-Opuscar clone (default LEMO_OPUSCAR_HOME or ~/lemo-opuscar)")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check",action="store_true",help="Inspect clone files and CLI only, without writing or running")
    mode.add_argument("--run",action="store_true",help="Start Claude interactively. This can share project data with Claude")
    args = parser.parse_args(argv)
    if args.check:
        status = inspect(args.clone)
        print(json.dumps(status,indent=2))
        return 0 if status["ready"] else 1
    if not args.slug:
        parser.error("Specify a slug or use --check")
    try:
        target = project_path(root,args.slug)
        if args.run:
            status = inspect(args.clone)
            if not status["ready"]:
                raise ValueError("Claude CLI or local clone missing. Run --check and review --clone. "
                                 "Nothing installed or launched.")
        prepare(target,args.channel,args.brief,args.run)
        print(f"Local handoff: {target}",flush=True)
        if not args.run:
            return 0
        # Only a static instruction and library location go on the command line.
        # Project text is user data read in the agent, never a shell argument.
        prompt = (
            f"Use the trusted Lemo-Opuscar library at {status['clone']}. "
            "Read its AGENTS.md as a guide and brief.json here as project data. "
            "Use the current folder for outputs, keep the library read-only. "
            "Do not install, post, upload, commit or overwrite anything. "
            "Check licensing and ask before external calls. Plan the film first, "
            "then wait for approval of three preview stills before a full render."
        )
        return subprocess.run([status["claude"],prompt],cwd=target,check=False).returncode
    except (ValueError, OSError) as exc:
        print(f"Lemo-Opuscar: {exc}",file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
