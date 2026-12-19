"""Dry-run audit of a prior timeline. Never edits the project or calls the renderer."""
import argparse
from collections import Counter
import json
import math
from pathlib import Path
import sys


def review(tl):
    if not isinstance(tl, dict):
        raise ValueError("Expected a timeline.json object")
    rows = tl.get("vocalEvents", [])
    if not isinstance(rows, list):
        raise ValueError("vocalEvents must be an array")
    stats = Counter()
    proposals = []
    for i, row in enumerate(rows):
        if not isinstance(row, dict):
            raise ValueError(f"Invalid vocalEvents[{i}]")
        if "at" in row and "start" in row:
            raise ValueError(f"Ambiguous time units in vocalEvents[{i}]")
        kind = row.get("kind", row.get("source", "unknown"))
        if not isinstance(kind, str):
            raise ValueError(f"Invalid source in vocalEvents[{i}]")
        stats[kind] += 1
        if kind not in ("fx", "animal_call", "vocal_effort", "dialogue", "character_song"):
            # In particular 'call' is often a lyric sung in imitation of an animal.
            continue
        # Old scene-authored timelines use at/end in ms. Director events use
        # start/end in seconds. Do not guess units from the magnitude.
        legacy = "at" in row
        start, end = row.get("at" if legacy else "start"), row.get("end")
        if not all(type(v) in (int,float) and math.isfinite(v) for v in (start,end)):
            raise ValueError(f"Missing time in vocalEvents[{i}]")
        if legacy:
            start, end = start/1000, end/1000
        if not 0 <= start < end <= tl["duration"]:
            raise ValueError(f"Check times and units in vocalEvents[{i}]")
        suggestion = dict(source="unknown" if kind=="fx" else kind, status="pending",
                          emitter=row.get("actor"), start=start, end=end)
        if row.get("shape") in ("open","wide","o"):
            suggestion["shape"] = row["shape"]
        proposals.append(suggestion)
    return dict(dryRun=True, unit="seconds", total=len(rows),
                byKind=dict(stats), discardedAsLyric=sum(stats[k] for k in ("title","lead","tail","call")),
                existingMouthCues=len(tl.get("mouthCues", [])),
                voiceEvents=proposals, linesToReview=list(range(1, len(tl.get("lyrics",[]))+1)),
                nextSteps=[
                    "Listen to the recording and check who is visible. All proposed events are muted.",
                    "Use line or word anchors for character_song and dialogue. Check each repeated verse.",
                    "Only confirm a visible mouth source. Keep wings, music, imitated calls and narration silent.",
                    "On a copy, audit manual mouthCues and scene overrides before enabling the sources policy."
                ])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("timeline", type=Path, help="Existing timeline.json, read only")
    args = parser.parse_args()
    try:
        report = review(json.loads(args.timeline.read_text(encoding="utf-8-sig")))
        print(json.dumps(report, indent=2, allow_nan=False))
    except (ValueError, OSError, TypeError, KeyError) as error:
        sys.exit(f"Cannot review timeline: {error}")


if __name__ == "__main__":
    main()
