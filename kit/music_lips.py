"""Turn aligned syllables into a discrete, actor-specific drawing track.

Times are in absolute song seconds. The audio aligner owns all word boundaries.
This module maps them to the small set of poses shared by the cel and child rigs.
"""
from bisect import bisect_right
from collections import defaultdict
import math
import unicodedata

if __package__:
    from .music_lyrics import _check, _words
else:
    from music_lyrics import _check, _words


def enabled(tl):
    option = tl.get("music", {}).get("lipSync", False)
    if isinstance(option, dict):
        option = option.get("enabled", True)
    if type(option) is not bool:
        raise ValueError("music.lipSync expects a boolean or an object with boolean enabled")
    return option


def _letters(text):
    # Remove tone marks but retain vowel letters such as ơ and ư.
    plain = unicodedata.normalize("NFD", text.casefold())
    plain = "".join(c for c in plain if c not in "\u0300\u0301\u0303\u0309\u0323")
    return "".join(c for c in unicodedata.normalize("NFC", plain) if c.isalpha())


def _shape(letters):
    if any(v in letters for v in "aăâ"):
        return "wide"
    if any(v in letters for v in "oôu") and not letters.startswith(("qu", "gi")):
        return "o"
    # 'smile' is a fully closed drawing for most animals, including chíp/chít.
    return "open"


def _poses(note, fps, gap, next_text=""):
    """Leave a real closure between adjacent syllables, even on held vowels."""
    start, end, shape = note["start"], note["end"], note["shape"]
    letters = _letters(note["text"])
    span = end - start
    frame = 1 / fps
    # A short closure articulates repeated words. Do not retrigger held notes on beats.
    stopped = letters.endswith(("p", "t", "c", "ch"))
    # A measured gap already gives the lips time to close. Avoid stealing
    # half a short, stopped syllable to make an additional pause.
    following = _letters(next_text)
    sealed = following.startswith(("m", "b", "p")) and not following.startswith("ph")
    release = min(.28*span, max(0, max(frame, .065 if stopped or sealed else .043) - gap))
    close = end - release
    # For coarse text estimates reserve a bilabial closure within the word.
    # Acoustic attacks already mark the vowel after that closure.
    if (not note["confidence"] and letters.startswith(("m", "b", "p"))
            and not letters.startswith("ph") and span >= .16):
        opened = start + min(.033, .13*span)
        yield start, opened, "rest"
        start = opened
    if shape == "wide" and close-start >= max(.11, 4*frame):
        ramp = min(.032, (close-start)*.2)
        yield start, start+ramp, "open"
        yield start+ramp, close-ramp, "wide"
        yield close-ramp, close, "open"
    else:
        yield start, close, shape
    if release > 0:
        yield close, end, "rest"


def _validate_role(row, cast):
    if "vocal" in row and type(row["vocal"]) is not bool:
        raise ValueError("vocal must be boolean")
    if "singer" in row and (not isinstance(row["singer"], str) or row["singer"] not in cast):
        raise ValueError(f"Unknown singer {row['singer']}")


def _owner(word, line, beat, default):
    """A hard mute outranks any actor assignment. Sleep is only a soft mute."""
    layers = (word, line, beat)
    if any(r.get("vocal") is False for r in layers):
        return None, None
    for row, source in zip(layers, ("word", "line", "beat")):
        if "singer" in row:
            return row["singer"], source
    if beat.get("instrumental") or beat.get("action") == "sleep":
        if not any(r.get("vocal") for r in layers):
            return None, None
    return (beat["actor"], "actor") if beat else (default, "music")


def _notes(tl, events):
    cast = tl.get("cast", {})
    starts = [e["start"] for e in events or ()]
    for e in events or ():
        _validate_role(e, cast)
    default = tl.get("music", {}).get("singer")
    if events is None and default is None and len(cast) == 1:
        default = next(iter(cast))
    for i, line in enumerate(tl.get("lyrics", []), 1):
        _validate_role(line, cast)
        for j, word in enumerate(_words(line), 1):
            _validate_role(word, cast)
            start, end = word["start"], word["end"]
            # The onset decides who owns a word. A later cut cannot steal a
            # sustained note by falling before its midpoint.
            k = bisect_right(starts, start) - 1
            beat = events[k] if k >= 0 and start < events[k]["end"] else {}
            if events is not None and not beat:
                continue
            actor, source = _owner(word, line, beat, default)
            if source is None:
                continue
            if not isinstance(actor, str) or actor not in cast:
                raise ValueError(f"Line {i}, word {j} needs a singer from cast")
            # Keep one note through a pose change of the same singer, never
            # into a silent beat or over a handoff to another singer.
            current = beat
            while current and current["end"] < end:
                k += 1
                if (k >= len(events) or events[k]["start"] > current["end"]
                        or _owner(word, line, events[k], default)[0] != actor):
                    end = current["end"]
                    break
                current = events[k]
            letters = _letters(word["text"])
            if not letters:
                continue
            confidence = word.get("confidence", 1.0 if "words" in line else 0.0)
            if (type(confidence) not in (int, float) or not math.isfinite(confidence)
                    or not 0 <= confidence <= 1):
                raise ValueError(f"Invalid confidence for line {i}, word {j}")
            yield dict(actor=actor, start=start, end=end,
                       text=word["text"], confidence=confidence, line=i, word=j,
                       event=beat.get("id"), source=source, shape=_shape(letters))


def _protect(tl, cues):
    if not isinstance(cues, (list, tuple)):
        raise ValueError("mouthCues must be an array of objects")
    protected = defaultdict(list)
    for cue in cues:
        if not isinstance(cue, dict):
            raise ValueError("mouthCues must be an array of objects")
        _check({**cue, "text": cue.get("shape")}, 0, tl["duration"], "mouthCues")
        actor = cue.get("actor")
        if not isinstance(actor, str) or actor not in tl.get("cast", {}):
            raise ValueError(f"Invalid mouthCues actor {actor}")
        if cue["shape"] not in ("rest", "smile", "open", "wide", "o", "frown"):
            raise ValueError(f"Invalid mouthCues shape {cue['shape']}")
        protected[actor].append((cue["start"], cue["end"]))
    for actor, track in protected.items():
        track.sort()
        if any(a[1] > b[0] for a, b in zip(track, track[1:])):
            raise ValueError(f"Overlapping manual mouthCues for {actor}")
    return protected


def assign(tl, events, manual_cues=()):
    """Compile a single lead at a time. Authored drawings always win per actor."""
    protected = _protect(tl, manual_cues)
    result = list(manual_cues)
    notes = list(_notes(tl, events))
    warning = None
    if not notes and not result:
        warning = ("Lip sync has no audible role assigned. Check vocal, sleep and beat coverage."
                   if tl.get("lyrics") else "Lip sync has no lyrics or manual mouth cues.")
    elif (notes and not any(n["confidence"] for n in notes)
          and tl.get("lipSyncReport", {}).get("method") != "estimated"):
        warning = "Lip sync is using estimated word times only. Check the recording or supply timed words."
    if warning and warning not in tl.get("musicWarnings", []):
        tl["musicWarnings"] = [*tl.get("musicWarnings", []), warning]
    cursor = defaultdict(int)
    for i, note in enumerate(notes):
        actor = note["actor"]
        windows = protected[actor]
        gap = notes[i+1]["start"] - note["end"] if i+1 < len(notes) else math.inf
        following = notes[i+1] if i+1 < len(notes) else {}
        next_text = following["text"] if following.get("actor")==actor else ""
        for a, b, shape in _poses(note, tl.get("fps", 30), gap, next_text):
            while cursor[actor] < len(windows):
                left, right = windows[cursor[actor]]
                if right <= a:
                    cursor[actor] += 1
                    continue
                if left >= b:
                    break
                note["manualOverride"] = True
                if a < left:
                    result.append(dict(actor=actor, start=a, end=left, shape=shape))
                a = right
                if a >= b:
                    break
            if a < b:
                result.append(dict(actor=actor, start=a, end=b, shape=shape))
    tl["vocalEvents"] = notes
    return sorted(result, key=lambda c: c["start"])


def review(tl, events):
    """Report a missing performance once per actor and lyric line."""
    windows = defaultdict(list)
    for e in events:
        windows[e["actor"]].append((e["enter"], e["exit"]))
    reported = set()
    for n in tl["vocalEvents"]:
        key = (n["actor"], n["line"])
        if key in reported or any(a <= n["start"] < b for a,b in windows[n["actor"]]):
            continue
        reported.add(key)
        yield dict(code="singer-offstage", severity="warning", event=n["event"], at=n["start"],
                   message=f"Câu {n['line']}: {n['actor']} hát ngoài khoảng xuất hiện. Kiểm tra singer, enter, exit.")
