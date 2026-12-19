"""Compile optional kids_mv story cues against the validated music timeline.

Seconds are absolute except for offsets attached to a lyric word. An event's
performance [start,end) is distinct from its time on stage [enter,exit).
See docs/kids-story.md. This module does not change source lyrics or shots.
"""
from bisect import bisect_right
from itertools import groupby, pairwise
import math
import re
import unicodedata

if __package__:
    from .music_lyrics import _words
else:
    from music_lyrics import _words


# Accent-aware, whole-word suggestions. Custom dictionaries can extend these
# for any cast, language or scene-specific prop. They are not a language model.
ACTORS = {
    "vịt": "duck", "chim": "bird", "mèo": "cat", "lợn": "pig", "heo": "pig",
    "chuột": "mouse", "gà trống": "rooster", "ong": "bee", "khủng long": "dinosaur",
    "thỏ": "rabbit", "cáo": "fox",
}
VERBS = {
    "vỗ tay": "clap", "vẫy tay": "wave", "nhảy múa": "dance", "nhảy": "hop",
    "nghe": "listen", "hát": "sing", "đi": "walk", "chạy": "run", "bay": "fly",
    "bơi": "swim", "đẩy": "paw", "chạm": "paw", "ăn": "eat", "ngáp": "yawn",
    "ngủ": "sleep", "gáy": "crow", "gầm": "roar", "lượn": "hover",
}
TARGETS = {"cuộn len": "yarn", "bánh": "cake", "cửa": "door", "hoa": "flower"}
BANDS = {
    "wide": (.20, .35), "handoff": (.20, .35), "action": (.35, .50),
    "medium": (.50, .65), "close": (.65, 1),
}


def _number(value, key):
    if type(value) not in (int, float) or not math.isfinite(value):
        raise ValueError(f"{key} must be a finite number")
    return value


def _name(value, key):
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{key} must be a non-empty string")
    return value


def _terms(text):
    return re.findall(r"\w+", unicodedata.normalize("NFC", text.casefold()))


def _lexicon(cfg, field, defaults):
    custom = cfg.get(field, {})
    if not isinstance(custom, dict):
        raise ValueError(f"story.{field} must map phrases to IDs")
    entries = {}
    for phrase, name in {**defaults, **custom}.items():
        words = tuple(_terms(_name(phrase, field)))
        if not words:
            raise ValueError(f"Empty phrase in story.{field}")
        entries[words] = _name(name, f"story.{field}.{phrase}")
    return sorted(entries.items(), key=lambda item: -len(item[0]))


def _matches(words, lexicon):
    tokens = [(s, w["start"]) for w in words for s in _terms(w["text"])]
    terms = tuple(s for s, t in tokens)
    skip = 0
    for i, (_, t) in enumerate(tokens):
        if i < skip:
            continue
        for phrase, name in lexicon:
            if terms[i:i+len(phrase)] == phrase:
                yield t, name
                skip = i + len(phrase)
                break


def _draft(tl, manual, warnings):
    cfg = tl["story"]
    if not tl["lyrics"]:
        warnings.append("No lyrics to draft from. Use timed story.events for instrumental parts.")
        return
    warnings.append("Review draft roles, word times, actions and targets before rendering.")
    # A named actor has priority when it is the only rig of its kind.
    cast = tl.get("cast", {})
    ids = {}
    if isinstance(cast, dict):
        for name, spec in cast.items():
            if isinstance(spec, dict):
                ids.setdefault(spec.get("kind"), []).append(name)
    actors = _lexicon(cfg, "aliases", {
        word: ids[kind][0] if len(ids.get(kind, [])) == 1 else kind
        for word, kind in ACTORS.items()
    })
    verbs = _lexicon(cfg, "verbs", VERBS)
    targets = _lexicon(cfg, "targets", TARGETS)
    singer = tl.get("music", {}).get("singer")
    for i, line in enumerate(tl["lyrics"], 1):
        a, b = line["start"], line["end"]
        if any(e.get("line") == i or (e["start"] < b and e["end"] > a) for e in manual):
            continue
        words = _words(line)
        roles = list(_matches(words, actors))
        objects = list(_matches(words, targets))
        actions = list(_matches(words, verbs)) or [(a, "sing")]
        for j, (at, action) in enumerate(actions):
            start = a if j == 0 else at
            end = actions[j+1][0] if j+1 < len(actions) else b
            if start >= end:
                continue
            actor = next((name for t, name in reversed(roles) if t <= at),
                         roles[0][1] if roles else singer)
            if not actor:
                warnings.append(f"line {i}: add a role in story.aliases or music.singer")
                break
            event = dict(id=f"line-{i}-{j+1}", actor=actor, line=i, action=action,
                         start=start, end=end, draft=True)
            target = next((name for t, name in objects if start <= t < end), None)
            if target:
                event["target"] = target
            yield event


def _local_beat(tl, t):
    beats = tl["beats"]
    if len(beats) < 2:
        bpm = _number(tl.get("bpm", 110), "bpm")
        return 60 / bpm if bpm > 0 else .5
    i = max(1, min(len(beats)-1, bisect_right(beats, t)))
    return beats[i] - beats[i-1]


def _compile(tl, raw, index, warnings):
    prefix = f"story.events[{index}]"
    if not isinstance(raw, dict):
        raise ValueError(f"{prefix} must be an object")
    e = dict(raw)
    line = {}
    if "line" in e:
        n = e["line"]
        if type(n) is not int or not 1 <= n <= len(tl["lyrics"]):
            raise ValueError(f"{prefix}.line must be a 1-based lyric index")
        line = tl["lyrics"][n-1]

    def time(key, default=None):
        value = e.get(key, default)
        field = f"{prefix}.{key}"
        if isinstance(value, dict):
            words = _words(line) if line else []
            n, edge = value.get("word"), value.get("edge", "start")
            if type(n) is not int or not 1 <= n <= len(words) or edge not in ("start", "end"):
                raise ValueError(f"{field} requires line, a valid word (1-based) and edge start/end")
            value = words[n-1][edge] + _number(value.get("offset", 0), field+".offset")
        e[key] = _number(value, field)
        return value

    eid = e.setdefault("id", f"event-{index+1}")
    e.setdefault("actor", tl.get("music", {}).get("singer"))
    e.setdefault("action", "sing")
    e.setdefault("transition", "handoff")
    for k in ("actor", "id", "action", "transition", "target"):
        if k in e:
            _name(e[k], prefix+"."+k)
    a, b = time("start", line.get("start")), time("end", line.get("end"))
    duration = tl["duration"]
    cut = e["transition"] == "cut"
    enter = time("enter", max(0, a - (0 if cut else _local_beat(tl, a))))
    exit_at = time("exit", min(duration, b + _local_beat(tl, b)))
    if not 0 <= enter <= a < b <= exit_at <= duration:
        raise ValueError(f"{prefix} requires 0 <= enter <= start < end <= exit <= duration")
    if b-a < 1/tl["fps"]:
        warnings.append(f"{eid}: action shorter than one frame")
    if "contact" in e:
        if not a <= time("contact") < b:
            raise ValueError(f"{prefix}.contact must be in [start,end)")
        if "target" not in e:
            warnings.append(f"{eid}: contact without target")
    if "set" in e:
        if not isinstance(e["set"], dict) or not e["set"]:
            raise ValueError(f"{prefix}.set must be a non-empty state patch")
        if not a <= time("changeAt", e.get("contact", b)) <= exit_at:
            raise ValueError(f"{prefix}.changeAt must be in [start,exit]")
        if "contact" in e and e["changeAt"] < e["contact"]:
            warnings.append(f"{eid}: state changes before contact")
    elif "changeAt" in e:
        raise ValueError(f"{prefix}.changeAt requires set")
    kind = e["action"]
    default = "wide" if kind in ("run", "fly", "swim", "walk") else "action"
    if kind in ("sing", "roar", "yawn", "crow"):
        default = "medium"
    framing = _name(e.setdefault("framing", default), prefix+".framing")
    low, high = BANDS.get(framing, BANDS["action"])
    height = _number(e.setdefault("height", round((low + high)/2, 3)), prefix+".height")
    if not 0 < height <= 1:
        raise ValueError(f"{prefix}.height is a ratio in (0,1]")
    if framing in BANDS and not low <= height <= high:
        warnings.append(f"{eid}: requested height {height} outside {framing} range {low}–{high}")
    return e


def _states(initial, events):
    if not isinstance(initial, dict):
        raise ValueError("story.initial must be an object")
    states = [{"at": 0, "values": dict(initial)}]
    changes = sorted((e for e in events if "set" in e), key=lambda e: e["changeAt"])
    for t, group in groupby(changes, key=lambda e: e["changeAt"]):
        patch = {}
        for e in group:
            for k, v in e["set"].items():
                if k in patch and patch[k] != v:
                    raise ValueError(f"Conflicting story state {k} at {t}")
                patch[k] = v
        if t == 0:
            states[0]["values"].update(patch)
        else:
            states.append({"at": t, "values": {**states[-1]["values"], **patch}})
    return states


def _trim_windows(events, rows, warnings):
    """Only trim default margins, never authored times or the action itself."""
    authored = {row.get("id", f"event-{i+1}"): row for i, row in enumerate(rows)}
    last = {}
    for e in events:
        previous = last.get(e["actor"])
        last[e["actor"]] = e
        if not previous or previous["exit"] <= e["enter"]:
            continue
        left = "exit" in authored.get(previous["id"], {})
        right = "enter" in authored.get(e["id"], {})
        if not left:
            join = e["enter"] if right else (previous["end"] + e["start"])/2
            previous["exit"] = min(previous["exit"], max(previous["end"], previous.get("changeAt", 0), join))
        if not right:
            e["enter"] = max(e["enter"], min(e["start"], previous["exit"]))
        if previous["exit"] > e["enter"]:
            warnings.append(f"{previous['id']} -> {e['id']}: same actor windows overlap")


def _qa(tl, events, warnings):
    fps = tl["fps"]
    frames = set()
    for e in events:
        for key in ("start", "contact", "changeAt"):
            if key in e:
                i = math.ceil(e[key]*fps)
                frames.update((i-1, i, i+1))
    for left, right in pairwise(events):
        if left["actor"] == right["actor"] or right["transition"] == "cut":
            continue
        if right["start"] - left["end"] > 1 / tl["fps"]:
            continue  # space for an instrumental break
        overlap = min(right["exit"], left["exit"]) - max(right["enter"], left["enter"])
        if overlap < 1 / tl["fps"]:
            warnings.append(f"{left['id']} -> {right['id']}: no full frame for handoff")
    default = [800, 450, 1]
    for left, right in pairwise(tl["shots"]):
        if right.get("continuous") and not tl.get("world", {}).get("camera"):
            if left.get("toCamera", left.get("camera", default)) != right.get("camera", default):
                warnings.append(f"{right['start']}s: discontinuous camera in continuous shot")
    return sorted(i for i in frames if 0 <= i < math.ceil(tl["duration"]*fps))


def direct(tl):
    """Build a normalized plan without mutating any of the input fields."""
    cfg = tl["story"]
    if not isinstance(cfg, dict) or type(cfg.get("auto", False)) is not bool:
        raise ValueError("story must be an object with optional boolean auto")
    rows = cfg.get("events", [])
    if not isinstance(rows, list):
        raise ValueError("story.events must be an array")
    warnings = []
    events = [_compile(tl, row, i, warnings) for i, row in enumerate(rows)]
    if cfg.get("auto"):
        drafts = list(_draft(tl, events, warnings))
        events.extend(_compile(tl, row, i, warnings) for i, row in enumerate(drafts, len(rows)))
    events.sort(key=lambda e: e["start"])
    if len({e["id"] for e in events}) != len(events):
        raise ValueError("Duplicate story event id")
    _trim_windows(events, rows, warnings)
    review = _qa(tl, events, warnings)
    initial = cfg.get("initial", {})
    return {**cfg, "initial": initial, "events": events,
            "states": _states(initial, events), "warnings": warnings, "reviewFrames": review}


def story_markers(story):
    for e in story["events"]:
        label = f"{e['id']} {e['actor']} {e['action']}"
        yield e["start"], e["end"], f"action {label}"
        if "contact" in e:
            yield e["contact"], e["contact"], f"contact {e['id']} {e.get('target', '')}".strip()
        if "set" in e:
            yield e["changeAt"], e["changeAt"], f"state {e['id']}"
