"""Optional offline beat tracking and section proposals. Never loads any remote data."""
import math
from pathlib import Path


def analyze(filename, duration, options):
    try:
        import librosa
        import numpy as np
    except ImportError as exc:
        raise ValueError("Install kit/requirements-music.txt in the active Python environment") from exc
    path = Path(filename)
    if not path.is_file() or path.suffix.lower() not in {".mp3", ".wav"}:
        raise ValueError("music.analyze requires a local WAV or MP3 file")
    count = options.get("sectionCount", max(1, round(duration / 12)))
    if type(count) is not int or count < 1:
        raise ValueError("music.sectionCount must be a positive integer")
    sr, hop = 22050, 256
    y, _ = librosa.load(str(path), sr=sr, mono=True)
    if len(y) < sr or not np.all(np.isfinite(y)) or np.max(np.abs(y)) < 1e-5:
        raise ValueError("Audio is silent, invalid or shorter than one second. Supply manual beats instead.")
    mel = librosa.feature.melspectrogram(y=y, sr=sr, n_fft=1024, hop_length=hop, n_mels=64)
    db = librosa.power_to_db(mel, ref=np.max)
    onsets = librosa.onset.onset_strength(S=db, sr=sr, hop_length=hop, n_fft=1024)
    # Do not trim quieter verses based on the level of a louder chorus.
    tempo, frames = librosa.beat.beat_track(onset_envelope=onsets, sr=sr, hop_length=hop, trim=False)
    times = librosa.frames_to_time(frames, sr=sr, hop_length=hop)
    beats = [round(float(t), 6) for t in times if t < duration]
    if len(beats) < 3:
        raise ValueError("No reliable beat grid. Disable music.analyze and supply beats or bpm.")
    # Use beat-synchronous timbre and loudness, preserving the intro and tail.
    grid = np.array([0] + [b for b in beats if b > .15 and duration-b > .15] + [duration])
    indexes = np.rint(grid * sr / hop).astype(int)
    indexes[-1] = db.shape[1]
    features = np.stack([db[:, a:b].mean(axis=1) for a, b in zip(indexes, indexes[1:])], axis=1)
    boundaries = [0]
    if count > 1 and features.shape[1] > 2:
        boundaries = librosa.segment.agglomerative(features, k=min(count, features.shape[1])).tolist()
    boundaries.append(len(grid)-1)
    rms = librosa.feature.rms(y=y, frame_length=1024, hop_length=hop)[0]
    peak = float(np.max(rms)) or 1
    sections = []
    for i, j in zip(boundaries, boundaries[1:]):
        energy = float(np.mean(rms[indexes[i]:indexes[j]])) / peak
        sections.append({"start": float(grid[i]), "end": float(grid[j]), "energy": round(energy, 4)})
    return {"bpm": round(float(np.asarray(tempo).item()), 3), "beats": beats, "sections": sections}


def apply_analysis(tl):
    """Explicit timing supplied by the director always wins."""
    options = tl.get("music", {})
    if not isinstance(options, dict):
        raise ValueError("music must be an object")
    if not options.get("analyze"):
        return
    if not tl.get("audio"):
        raise ValueError("music.analyze requires audio")
    analysis = analyze(tl["audio"], tl["duration"], options)
    tl["analysis"] = analysis
    if not any(key in tl for key in ("beats", "bpm", "offset")):
        tl["beats"] = analysis["beats"]
        tl["bpm"] = analysis["bpm"]
        tl["beatSource"] = "librosa"
    else:
        tl["beatSource"] = "manual"
        tl.setdefault("musicWarnings", []).append("Explicit beats/bpm/offset override the detected beat grid.")
    tl.setdefault("sections", analysis["sections"])
    tl.setdefault("musicWarnings", []).append("Check detected tempo, first beat and section boundaries by ear.")


def validate_sections(tl):
    previous = 0
    for section in tl.get("sections", []):
        if not isinstance(section, dict):
            raise ValueError("Invalid section")
        start, end, energy = (section.get(k) for k in ("start", "end", "energy"))
        if not all(type(v) in (int, float) and math.isfinite(v) for v in (start, end, energy)):
            raise ValueError("Section start, end and energy must be finite numbers")
        if not (previous <= start < end <= tl["duration"] and 0 <= energy <= 1):
            raise ValueError("Invalid section order, duration or energy")
        previous = end
