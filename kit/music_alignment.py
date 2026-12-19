"""Offline syllable proposals within fixed lyric lines.

This is an acoustic onset tracker for mixed songs, not speech recognition.
Vietnamese syllables are already space-separated. Never reorder or drop tokens.
"""
import math
from pathlib import Path

try:
    import numpy as np
    import soundfile as sf
    from scipy import ndimage, signal
except ImportError:  # Keep the base timeline usable without the music extras.
    np = None

HZ = 100


def extract_features(audio):
    """Return spectral attack strength and center energy at 10 ms intervals."""
    if np is None:
        raise ValueError("Audio alignment requires kit/requirements-music.txt")
    if not audio or not Path(audio).is_file() or Path(audio).suffix.lower() not in (".wav", ".mp3"):
        raise ValueError("Audio alignment requires a local WAV or MP3")
    try:
        x, sr = sf.read(audio, dtype="float32", always_2d=True)
    except (OSError, RuntimeError) as exc:
        raise ValueError(f"Cannot decode audio for alignment: {audio}") from exc
    if not len(x) or not np.isfinite(x).all():
        raise ValueError("Audio for alignment is empty or invalid")
    g = math.gcd(sr, 16000)
    y = signal.resample_poly(x, 16000 // g, sr // g, axis=0)
    if len(y) < 480:
        y = np.pad(y, ((0, 480-len(y)), (0, 0)))

    def spectrum(samples):
        # 30 ms Hann window, 10 ms hop. Ignore bass drums and high cymbals.
        _, _, z = signal.stft(samples, 16000, nperseg=480, noverlap=320)
        return np.abs(z[6:132])

    z = spectrum(y.mean(axis=1))
    if y.shape[1] == 2:
        # Suppress wide accompaniment, retain predominantly centered voices.
        side = spectrum((y[:, 0]-y[:, 1])*.5)
        z = np.maximum(z-1.3*side, 0)
    z /= max(1e-6, float(z.max()))
    energy = np.linalg.norm(z, axis=0)
    log = np.log1p(80*z)
    delta = log - np.pad(log, ((0, 0), (3, 0)))[:, :-3]
    flux = np.linalg.norm(np.maximum(delta, 0), axis=0)
    return ndimage.gaussian_filter1d(flux, .92), energy


def _candidates(start, end, count, features):
    flux, energy, peaks = features
    # Include regular fallback positions to guarantee a path even in silence.
    times = start + (end-start)*np.arange(count)/count
    weights = np.zeros(count)
    cells = peaks[(peaks >= round(start*HZ)-1) & (peaks < round(end*HZ)-4)]
    if not len(cells):
        return times, weights
    # An LRC final line may include minutes of instrumental outro.
    limit = max(64, count*6)
    if len(cells) > limit:
        cells = cells[np.argsort(-flux[cells], kind="stable")[:limit]]
    amp = np.array([np.max(energy[k:k+10]) for k in cells])

    def scale(values):
        return np.minimum(values / max(1e-5, float(np.percentile(values, 82))), 1)

    strength = .8*scale(flux[cells]) + .2*scale(amp)
    strength *= np.minimum(1, amp / .03)
    # A peak reflects energy rising over the preceding 30 ms.
    times = np.r_[times, np.maximum(start, cells/HZ-.013)]
    weights = np.r_[weights, strength]
    order = np.argsort(times)
    return times[order], weights[order]


def _decode(row, features, beat, reference=None):
    """Monotone DP. Every syllable gets one distinct peak or a fallback."""
    start, end = row["start"], row["end"]
    tokens = row["text"].split()
    n = len(tokens)
    unit = (end-start)/n
    if n > 64:
        # A pasted verse without newlines must not build a song-sized
        # transition matrix. Use bounded windows, keeping every token.
        chunks = []
        for offset in range(0, n, 48):
            stop = min(n, offset+48)
            section = dict(start=start+unit*offset, end=end if stop == n else start+unit*stop,
                           text=" ".join(tokens[offset:stop]))
            chunks.append(_decode(section, features, beat))
        return tuple(np.concatenate(series) for series in zip(*chunks))
    t, q = _candidates(start, end, n, features)
    dt = t[:, None] - t
    cost = .32*np.minimum((dt/unit - 1)**2, 2.1)
    if beat:
        steps = dt / (.5*beat)
        cost += .63*np.minimum(np.abs(steps - np.round(steps)), .175)
    cost[dt < min(.105, unit*.48)] = np.inf
    bonus = np.zeros((n, len(t)))
    if reference is not None:
        centers, support = reference
        bonus = support[:, None]*np.exp(-((t-centers[:, None])/.105)**2)
    scores = q - .42*np.minimum(((t-start)/unit)**2, 2) + bonus[0]
    trace = []
    for step in range(1, n):
        paths = scores[None, :] - cost
        scores = q + paths.max(axis=1) + bonus[step]
        trace.append(paths.argmax(axis=1))
    # Leave room for the final sustained vowel. Cap the penalty for a long rest.
    remaining = (end-t)/unit
    scores -= .35*np.minimum((remaining-1.28)**2, 2) + np.maximum(0, .65-remaining)
    path = [scores.argmax()]
    for back in reversed(trace):
        path.append(back[path[-1]])
    indices = path[::-1]
    # Dense, equally loud competing attacks (e.g. drum rolls) make a
    # seemingly strong path ambiguous. Do not equate loudness with certainty.
    rivals = (np.abs(dt[indices]) < min(.18, .5*unit)) & (q > .7)
    ambiguous = rivals.sum(axis=1) > 1
    return t[indices], q[indices]*np.where(ambiguous, .55, 1)


def _consensus(rows, first, index):
    """Use the median rhythm of similar measures, never copy absolute times."""
    row = rows[index]
    duration = row["end"]-row["start"]
    peers = []
    repeated = False
    for j, (times, _) in first.items():
        other = rows[j]
        if j == index or len(times) != len(first[index][0]):
            continue
        if abs(duration-(other["end"]-other["start"])) >= .12*duration:
            continue
        peers.append(times-other["start"])
        repeated |= other["text"].casefold() == row["text"].casefold()
    if len(peers) < 2 and not repeated:
        return None
    median = np.median(peers, axis=0)
    spread = np.median(np.abs(np.asarray(peers)-median), axis=0)
    weight = (.75 if len(peers) > 1 else .32)*np.clip(1-spread/.16, 0, 1)
    return row["start"]+median, weight


def _release(start, stop, energy):
    """Find the decay after a syllable, without shortening a sustained note."""
    a, b = round(start*HZ), round(stop*HZ)
    levels = energy[a:b]
    if len(levels) < 10:
        return stop
    peak = float(np.max(levels[:15]))
    # Require at least 40 ms of lower energy to reject transient dips.
    quiet = levels < .32*peak
    quiet[:7] = False
    gaps = np.flatnonzero(quiet[:-3] & quiet[1:-2] & quiet[2:-1] & quiet[3:])
    return min(stop, (a+int(gaps[0])+1)/HZ) if len(gaps) else stop


def _active_end(row, energy, beat):
    """An LRC line may run through the whole instrumental break or outro."""
    start, end = row["start"], row["end"]
    count = len(row["text"].split())
    period = min(1., max(.3, beat or .6))
    if end-start <= max(3., (1.6*count+2)*period):
        return end
    offset = round(start*HZ)
    section = energy[offset:round(end*HZ)]
    if not len(section):
        return end
    levels = ndimage.gaussian_filter1d(section, 3)
    local = levels[:round(max(2., count*period)*HZ)]
    active = np.flatnonzero(levels > max(.015, .3*float(np.percentile(local, 95))))
    # Stop after the first sustained drop once enough time has passed to
    # articulate the line. Keep the original row end for the storyboard.
    gaps = np.diff(active, append=len(section))
    cuts = active[(gaps > 1.25*period*HZ) & (active > count*.15*HZ)]
    return min(end, (offset+int(cuts[0]))/HZ+.16) if len(cuts) else end


def align_words(rows, audio, *, beats=None, bpm=None, features=None):
    """Align within each supplied line. Return new rows and a diagnostic report.

    A word confidence measures relative attack evidence, not a calibrated
    probability. Lines with explicit word timing are returned untouched.
    """
    out = [dict(r) for r in rows]
    pending = [i for i, r in enumerate(rows) if "words" not in r]
    report = dict(method="spectral-dp", alignedWords=0,
                  manualWords=sum(len(r.get("words", [])) for r in rows),
                  confidence=None, reviewLines=[], warnings=[])
    if not pending:
        return out, report
    if np is None:
        raise ValueError("Audio alignment requires kit/requirements-music.txt")
    flux, energy = extract_features(audio) if features is None else features
    peaks = signal.find_peaks(flux, distance=7, height=.03)[0]
    data = flux, energy, peaks
    grid = np.asarray(beats if beats is not None else [])
    beat = float(np.median(np.diff(grid))) if len(grid) > 1 else (60/bpm if bpm else None)
    first, windows = {}, list(rows)
    for i in pending:
        row = rows[i]
        if not row["text"].strip() or not 0 <= row["start"] < row["end"]:
            raise ValueError(f"Invalid alignment row {i}")
        windows[i] = {**row, "end": _active_end(row, energy, beat)}
        first[i] = _decode(windows[i], data, beat)
    evidence = []
    for i in pending:
        row = windows[i]
        ref = _consensus(windows, first, i) if len(first[i][0]) <= 64 else None
        times, strength = first[i] if ref is None else _decode(row, data, beat, ref)
        words = []
        for token, start, stop, weight in zip(row["text"].split(), times,
                                               [*times[1:], row["end"]], strength):
            end = _release(start, stop, energy)
            # The loud part of a stopped vowel can be just 70 ms. Hold the
            # drawing for up to four 30 fps frames, bounded by the next onset.
            end = min(stop, max(end, start + 4/30))
            words.append(dict(text=token, start=float(start), end=float(end),
                              confidence=round(float(weight), 3)))
        out[i]["words"] = words
        evidence.extend(strength)
        if row["end"] < rows[i]["end"] or len(words) > 64 or min(strength) < .45 or np.mean(strength) < .6:
            report["reviewLines"].append(i)
    report["alignedWords"] = len(evidence)
    report["confidence"] = round(float(np.mean(evidence)), 3)
    if report["reviewLines"]:
        report["warnings"].append("Review weak attacks or possible breaks in reviewLines (zero-based).")
    return out, report
