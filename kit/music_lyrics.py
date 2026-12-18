"""Offline lyric timing and Vietnamese mouth cues for the kids_mv timeline."""
import math
from pathlib import Path
import re
import unicodedata


def _file(value, field):
    if not isinstance(value, str) or not value.strip() or not Path(value).is_file():
        raise ValueError(f"{field} must point to an existing local file")
    return Path(value)


def _row(start, end, text):
    return {"start": start, "end": end, "text": text.strip()}


def _lrc(content, duration):
    # A positive LRC offset advances display. Empty timestamped lines mark rests.
    shift = re.search(r"(?im)^\s*\[offset:([+-]?\d+)\]", content)
    offset = int(shift[1]) / 1000 if shift else 0
    stamp = re.compile(r"\[(\d+):([0-5]\d(?:\.\d{1,3})?)\]")
    cues = []
    for i, line in enumerate(content.splitlines(), 1):
        line = line.strip()
        if not line or re.fullmatch(r"\[[a-zA-Z]+:.*\]", line):
            continue
        times = []
        while match := stamp.match(line):
            t = round(int(match[1]) * 60 + float(match[2]) - offset, 6)
            times.append(max(0, t))
            line = line[match.end():].strip()
        if not times or re.search(r"<\d+:\d+", line):
            raise ValueError(f"Expected basic LRC timestamps on line {i}")
        cues.extend((t, line) for t in times)
    cues.sort()
    result = []
    for i, (start, text) in enumerate(cues):
        end = cues[i+1][0] if i+1 < len(cues) else duration
        if start > duration or (start == end and (text or i+1 < len(cues))):
            raise ValueError(f"LRC time {start} is duplicated or outside the song")
        if text:
            result.append(_row(start, end, text))
    return result


def _draft(content, tl):
    """Spread lines over beats, weighting by syllable count and preferring section cuts."""
    lines = [s.strip() for s in content.splitlines()
             if s.strip() and not re.fullmatch(r"\[.*?\]", s.strip())]
    if not lines:
        return []
    sections = tl.get("sections", [])
    duration = tl["duration"]
    active = [s for s in sections if s.get("energy", 1) > 0]
    first = active[0]["start"] if active else 0
    last = active[-1]["end"] if active else duration
    beats = [t for t in tl["beats"] if first <= t < last]
    start = beats[0] if beats else first
    weights = [len(line.split()) for line in lines]
    total = sum(weights)
    boundaries = [start]
    used = 0
    cuts = {s["start"] for s in active}
    for i, weight in enumerate(weights[:-1], 1):
        used += weight
        ideal = start + (last-start) * used / total
        if len(beats) >= len(lines):
            # Reserve at least one beat per remaining phrase.
            candidates = [b for b in beats[:len(beats)-len(lines)+i+1] if b > boundaries[-1]]
            ideal = min(candidates, key=lambda b: abs(b-ideal) - (.18 if b in cuts else 0))
        boundaries.append(ideal)
    boundaries.append(last)
    return [_row(a, b, s) for a, b, s in zip(boundaries, boundaries[1:], lines)]


def _whisper(tl, folder):
    path = Path(folder) if isinstance(folder, str) and folder.strip() else None
    # faster-whisper may fetch a tokenizer when a converted directory lacks it.
    if not path or not all((path / name).is_file()
                           for name in ("model.bin", "config.json", "tokenizer.json")):
        raise ValueError("music.whisperModel needs a local folder with model.bin, config.json, tokenizer.json")
    audio = _file(tl.get("audio"), "audio")
    try:
        from faster_whisper import WhisperModel
        import librosa
    except ImportError as error:
        raise ValueError("music.whisperModel requires the optional faster-whisper package") from error
    model = WhisperModel(str(path.resolve()), device="cpu", compute_type="int8", local_files_only=True)
    # Use the same local decoder as the beat tracker. Pass 16 kHz mono PCM to
    # Whisper directly, independent of the installed PyAV container API.
    samples, _ = librosa.load(str(audio.resolve()), sr=16000, mono=True)
    segments, _ = model.transcribe(samples, language="vi", word_timestamps=True)
    rows = []
    previous = 0
    for segment in segments:
        start, end = max(previous, segment.start), min(tl["duration"], segment.end)
        if start >= end or not segment.text.strip():
            continue
        row = _row(start, end, segment.text)
        words = []
        cursor = start
        for word in segment.words or ():
            a, b = max(cursor, word.start), min(end, word.end)
            if a < b and word.word.strip():
                words.append(_row(a, b, word.word))
                cursor = b
        if words:
            row["words"] = words
        rows.append(row)
        previous = end
    return rows


def _check(row, start, end, field):
    if not isinstance(row, dict) or not isinstance(row.get("text"), str) or not row["text"].strip():
        raise ValueError(f"{field} needs text")
    a, b = row.get("start"), row.get("end")
    if not all(type(t) in (int, float) and math.isfinite(t) for t in (a, b)) or not start <= a < b <= end:
        raise ValueError(f"Invalid or overlapping {field} times")


def _words(row):
    if "words" in row:
        words = row["words"]
        if not isinstance(words, list) or not words:
            raise ValueError("lyrics.words must be a non-empty array")
        previous = row["start"]
        for word in words:
            _check(word, previous, row["end"], "lyrics.words")
            previous = word["end"]
        return words
    tokens = row["text"].split()
    span = row["end"] - row["start"]
    edges = [row["start"] + span*i/len(tokens) for i in range(len(tokens))] + [row["end"]]
    return [_row(a, b, token) for a, b, token in zip(edges, edges[1:], tokens)]


def _visemes(word):
    """Orthographic puppet poses, not a phoneme aligner."""
    text = unicodedata.normalize("NFD", word["text"].lower())
    letters = "".join(c for c in text if c.isalpha())
    a, b = word["start"], word["end"]
    length = b-a
    if length >= .18 and letters.startswith(("m", "b", "p")) and not letters.startswith("ph"):
        onset = a + min(.075, .22 * length)
        yield a, onset, "rest"
        a = onset
    if "a" in letters:
        shape = "wide"
    elif any(ch in letters for ch in "ou"):
        shape = "o"
    elif any(ch in letters for ch in "iy"):
        shape = "smile"
    else:
        shape = "open"
    release = min(.085, .18 * length) if length >= .24 else 0
    yield a, b-release, shape
    if release:
        yield b-release, b, "rest"


def _mouth_track(tl, singer):
    """Preserve hand-edited intervals, filling only uncovered parts of generated poses."""
    manual = tl.get("mouthCues", [])
    if not isinstance(manual, list) or any(not isinstance(c, dict) for c in manual):
        raise ValueError("mouthCues must be an array of objects")
    protected = []
    for cue in manual:
        _check({"text": cue.get("shape"), "start": cue.get("start"), "end": cue.get("end")},
               0, tl["duration"], "mouthCues")
        if cue.get("actor") == singer:
            protected.append((cue["start"], cue["end"]))
    protected.sort()
    result = manual.copy()
    for row in tl["lyrics"]:
        for word in row["words"]:
            for a, b, shape in _visemes(word):
                for left, right in protected:
                    if left >= b:
                        break
                    if a < left:
                        result.append(dict(actor=singer, start=a, end=left, shape=shape))
                    a = max(a, right)
                if a < b:
                    result.append(dict(actor=singer, start=a, end=b, shape=shape))
    return sorted(result, key=lambda cue: cue["start"])


def enrich(tl):
    """Populate derived fields only. Input song.json takes precedence over draft sources."""
    cfg = tl.get("music")
    if not isinstance(cfg, dict) or not any(k in cfg for k in ("singer", "lyricsFile", "whisperModel", "karaoke")):
        return
    singer = cfg.get("singer")
    if "singer" in cfg and (not isinstance(singer, str) or singer not in tl.get("cast", {})):
        raise ValueError("music.singer must be an id in cast")
    warnings = tl.setdefault("musicWarnings", [])
    rows = tl.get("lyrics", [])
    if not isinstance(rows, list):
        raise ValueError("lyrics must be an array")
    if rows:
        source = "manual"
        if "lyricsFile" in cfg or "whisperModel" in cfg:
            warnings.append("Using existing lyrics. Set lyrics to [] to use a file or Whisper.")
    elif "lyricsFile" in cfg:
        path = _file(cfg["lyricsFile"], "music.lyricsFile")
        source = path.suffix.lower().lstrip(".")
        if source not in ("lrc", "txt"):
            raise ValueError("music.lyricsFile supports .txt or .lrc")
        content = path.read_text(encoding="utf-8-sig")
        rows = _lrc(content, tl["duration"]) if source == "lrc" else _draft(content, tl)
        if source == "txt":
            warnings.append("TXT lyric times are estimates from musical structure. Check every line.")
    elif "whisperModel" in cfg:
        source = "faster-whisper"
        rows = _whisper(tl, cfg["whisperModel"])
        warnings.append("Whisper can misrecognize sung words or instrumental breaks. Review the transcript.")
    else:
        warnings.append("No lyrics for music.singer. No automatic mouth cues generated.")
        return
    if not rows:
        if source == "faster-whisper":
            warnings.append("No reliable transcript. Provide TXT, LRC or timed lyrics for this mix.")
            return
        raise ValueError(f"No usable lyrics found in {source}")
    previous = 0
    output = []
    for row in rows:
        _check(row, previous, tl["duration"], "lyrics")
        output.append({**row, "words": _words(row)})
        previous = row["end"]
    tl["lyricsSource"], tl["lyrics"] = source, output
    if singer:
        tl["mouthCues"] = _mouth_track(tl, singer)
        warnings.append("Mouth poses estimated from Vietnamese spelling. Adjust sustained notes manually.")
