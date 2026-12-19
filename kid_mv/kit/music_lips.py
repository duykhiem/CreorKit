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


def policy(tl):
    """A singer on the recording need not be a speaking character."""
    option = tl.get("music", {}).get("lipSync")
    mode = option.get("policy", "sources") if isinstance(option, dict) else "sources"
    if mode not in ("sources", "legacy"):
        raise ValueError("music.lipSync.policy must be sources or legacy")
    return mode


def enabled(tl):
    option = tl.get("music", {}).get("lipSync", False)
    policy(tl)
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


def _sung_glide(letters):
    """Two distinct vowel drawings for sustained Vietnamese glides."""
    if letters.endswith(("eo", "êu")):
        return "open", "o"
    if letters.endswith(("ao", "au", "âu")):
        return "wide", "o"
    if letters.endswith(("oi", "ôi", "ui")):
        return "o", "open"
    if letters.endswith(("ai", "ay", "ây")):
        return "wide", "open"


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
    glide = (_sung_glide(letters) if note.get("source") == "character_song"
             and not note.get("fixedShape") else None)
    if glide and close-start >= max(.18, 6*frame):
        pivot = close - min(.12, (close-start)*.35)
        yield start, pivot, glide[0]
        yield pivot, close, glide[1]
    elif shape == "wide" and close-start >= max(.11, 4*frame):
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


def _legacy_notes(tl, events):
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


_ORAL = {"character_song", "dialogue", "animal_call", "vocal_effort"}
_OPEN = {"open", "wide", "o"}


def _source_notes(tl, events, report):
    """Keep lyric timing independent of the source of the sound.

    A line (or one word of it) reuses the existing alignment. Absolute
    sounds such as a real quack may overlap a sung imitation on the mix.
    """
    rows = tl.get("lyrics", [])
    cast = tl.get("cast", {})
    voices = []
    for obj in (tl, tl.get("direction", {})):
        group = obj.get("voiceEvents", [])
        if not isinstance(group, list):
            raise ValueError("voiceEvents must be an array")
        voices.extend(group)
    report["sourceReview"] = pending = []
    classified = defaultdict(set)
    background = set()
    starts = [e["start"] for e in events or ()]
    for i, entry in enumerate(voices, 1):
        tag = f"voiceEvents[{i-1}]"
        if not isinstance(entry, dict):
            raise ValueError(f"{tag} must be an object")
        kind = entry.get("source", "unknown")
        actor = entry.get("emitter")
        line = entry.get("line")
        if "line" in entry:
            if type(line) is not int or not 1 <= line <= len(rows):
                raise ValueError(f"{tag}.line must be a 1-based lyric index")
            if "start" in entry or "end" in entry:
                raise ValueError(f"{tag} needs either line or start/end")
            row = rows[line-1]
            parts = list(enumerate(_words(row), 1))
            if "word" in entry:
                j = entry["word"]
                if type(j) is not int or not 1 <= j <= len(parts):
                    raise ValueError(f"{tag}.word must be a 1-based word index")
                parts = [parts[j-1]]
            expected = parts[0][1]["text"] if "word" in entry else row["text"]
            if entry.get("text", expected) != expected:
                raise ValueError(f"{tag}.text no longer matches lyrics")
            classified[line].update(j for j, _ in parts)
            if kind == "song":
                background.add(line)
        else:
            if "word" in entry:
                raise ValueError(f"{tag}.word needs a lyric line")
            row = {}
            part = {**entry, "text": entry.get("text", kind)}
            _check(part, 0, tl["duration"], tag)
            parts = [(i, part)]
        if not isinstance(kind, str) or kind not in _ORAL | {"song","offscreen","narration","other_fx","unknown"}:
            raise ValueError(f"{tag}.source is invalid")
        if "visible" in entry and type(entry["visible"]) is not bool:
            raise ValueError(f"{tag}.visible must be boolean")
        if "shape" in entry and entry["shape"] not in ("open","wide","o"):
            raise ValueError(f"{tag}.shape must be open, wide or o")
        if kind not in _ORAL and kind != "unknown":
            continue
        if kind == "unknown" or entry.get("status") != "confirmed":
            pending.append(dict(index=i-1, line=line, at=parts[0][1]["start"], reason="confirm-source"))
            continue
        if entry.get("visible") is False or ("origin" in entry and entry["origin"] != "mouth"):
            continue
        if not isinstance(actor, str) or actor not in cast:
            raise ValueError(f"{tag}.emitter must identify a cast member")
        if entry.get("origin") != "mouth" or entry.get("visible") is not True:
            pending.append(dict(index=i-1, line=line, at=parts[0][1]["start"], reason="verify-visible-mouth"))
            continue
        for j, word in parts:
            a, b = word["start"], word["end"]
            k = bisect_right(starts, a)-1
            beat = events[k] if k >= 0 and a < events[k]["end"] else {}
            if line:
                # Vocal mutes on lyrics apply to this word only, never to
                # an independent effect that overlaps the same recording.
                if any(layer.get("vocal") is False for layer in (row,word,beat)):
                    continue
                if events:
                    for idx in range(k+1, len(events)):
                        if events[idx]["start"] >= b:
                            break
                        if events[idx].get("vocal") is False:
                            b = events[idx]["start"]
                            break
            text = word["text"]
            letters = _letters(text)
            if line and not letters:
                continue
            confidence = word.get("confidence", 1. if not line or "words" in row else 0.)
            if type(confidence) not in (int,float) or not 0 <= confidence <= 1:
                raise ValueError(f"Invalid confidence for {tag}")
            default = _shape(letters) if line else ("o" if kind == "animal_call" else "open")
            yield dict(actor=actor, start=a, end=b, text=text, confidence=confidence,
                       line=line or 0, word=j, event=beat.get("id"), source=kind,
                       shape=entry.get("shape", default), voiceIndex=i-1,
                       **({"fixedShape": True} if kind == "character_song" and "shape" in entry else {}))
    report["backgroundSongLines"] = sorted(background)
    report["unassignedLines"] = sorted(set(range(1, len(rows)+1))-classified.keys())
    # A single word assignment must not hide a missing reply on the same line.
    report["unassignedWords"] = [
        dict(line=i, word=j) for i in sorted(classified)
        for j, word in enumerate(_words(rows[i-1]), 1)
        if j not in classified[i] and _letters(word["text"])
    ]


def _needs_review(report):
    return report["unassignedLines"] or report["unassignedWords"] or report["sourceReview"]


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
    """Compile per actor, protecting edits within authorised speech windows."""
    protected = _protect(tl, manual_cues)
    result = list(manual_cues)
    mode = policy(tl)
    report = tl.setdefault("lipSyncReport", {"method": "no-lyrics", "reviewLines": []})
    report["policy"] = mode
    if mode == "sources":
        notes = sorted(_source_notes(tl, events, report), key=lambda n:n["start"])
        singing = defaultdict(set)
        for note in notes:
            if note["source"] == "character_song" and note["line"]:
                singing[note["actor"]].add(note["line"])
        report["singingLines"] = {actor: sorted(lines) for actor, lines in singing.items()}
    else:
        notes = list(_legacy_notes(tl, events))
    following = {}
    next_notes = [None] * len(notes)
    for i in reversed(range(len(notes))):
        note = notes[i]
        nxt = following.get(note["actor"])
        if nxt is not None and note["end"] > notes[nxt]["start"]:
            raise ValueError(f"Overlapping voiceEvents for {note['actor']}")
        if mode == "legacy":
            nxt = i+1 if i+1 < len(notes) else None
        next_notes[i] = notes[nxt] if nxt is not None else None
        following[note["actor"]] = i
    if mode == "sources":
        for cue in manual_cues:
            if cue["shape"] in _OPEN and not any(
                n["actor"] == cue["actor"] and n["start"] <= cue["start"] and cue["end"] <= n["end"]
                for n in notes
            ):
                raise ValueError("Open mouthCues require a confirmed visible mouth source in voiceEvents")
    warning = None
    if mode == "sources" and _needs_review(report):
        warning = ("Unassigned lyrics and pending sounds stay silent. Check character singing, speech, "
                   "calls and vocal efforts. Confirm emitter, origin and visibility in voiceEvents. See lip-sync.json.")
    elif not notes and not result and mode == "legacy":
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
        nxt = next_notes[i]
        gap = nxt["start"] - note["end"] if nxt else math.inf
        poses = (_poses(note, tl.get("fps", 30), gap, nxt["text"] if nxt and nxt["actor"] == actor else "")
                 if note["line"] else [(note["start"],note["end"],note["shape"])])
        for a, b, shape in poses:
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
    report = tl.get("lipSyncReport", {})
    if report.get("policy") == "sources":
        if _needs_review(report):
            yield dict(code="review-voice-sources", severity="info",
                       message="Nghe từng lượt hát, thoại và tiếng kêu. Gán character_song cho vai hát "
                               "trên hình. Kiểm tra cả unassignedWords khi đổi vai giữa câu.")
        # A single background interjection inside dialogue is common. Flag
        # whole sequences that might be a missed call-and-response instead.
        if len(report["backgroundSongLines"]) >= 2 and not any(
                n["source"] == "character_song" for n in tl["vocalEvents"]):
            yield dict(code="check-background-song", severity="info",
                       message="Tất cả lời gắn song đang giữ miệng nghỉ. Kiểm tra hát đối đáp, "
                               "điệp khúc và lời tự xưng trước khi duyệt. Nếu nhân vật hát, "
                               "đổi câu hoặc tiếng tương ứng sang character_song và xác nhận vai.")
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
                   message=f"{n['actor']} phát âm ngoài khoảng xuất hiện. Kiểm tra vai, enter và exit.")
