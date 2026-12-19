#!/usr/bin/env python3
"""Route a new project to exactly one standalone engine."""
import argparse
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ENGINES = {
    "kid_mv": "kid_mv/tools/new_video.py",
    "explainer_3d": "explainer_3d/tools/new_video.py",
    "lemo-opuscar": "lemo-opuscar/adapter.py",
}
ALIASES = {"kids_mv": "kid_mv", "explainer": "explainer_3d"}


def main(argv):
    parser = argparse.ArgumentParser(add_help=False, allow_abbrev=False)
    parser.add_argument("--engine", "--mode", choices=[*ENGINES, *ALIASES], action="append")
    args, rest = parser.parse_known_args(argv)
    if not args.engine and ("--help" in rest or "-h" in rest or not rest):
        print("python tools/new_video.py <slug> --mode {kid_mv,explainer_3d,lemo-opuscar} [options]\n"
              "Use --mode <engine> --help for its options. Default for legacy calls: explainer_3d.")
        return 0
    modes = {ALIASES.get(name, name) for name in (args.engine or ["explainer_3d"])}
    if len(modes) != 1:
        parser.error("Choose one engine")
    script = ROOT / ENGINES[modes.pop()]
    if not script.is_file():
        parser.error(f"Missing engine entry: {script}")
    return subprocess.call([sys.executable, "-B", str(script), *rest])


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
