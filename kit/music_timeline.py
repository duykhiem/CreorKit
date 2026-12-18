"""Run in a kids_mv project: song.json -> timeline.json + Audacity labels.

All times are seconds from the start of the song, including leading silence.
The local audio file is optional and is only read to measure its duration.
"""
import json
import math
import os
from pathlib import Path
import subprocess
import sys
import wave

if __package__:
    from .music_analysis import apply_analysis, validate_sections
    from .music_lyrics import enrich
else:
    from music_analysis import apply_analysis, validate_sections
    from music_lyrics import enrich


def number(value, field):
    if type(value) not in (int, float) or not math.isfinite(value):
        raise ValueError(f"{field} must be a finite number")
    return value


def audio_duration(filename):
    if not isinstance(filename, str) or not filename.strip():
        raise ValueError("audio must be a local WAV or MP3 path")
    path = Path(filename).resolve()
    if path.suffix.lower() not in (".wav", ".mp3") or not path.is_file():
        raise ValueError(f"audio must point to an existing WAV or MP3 file: {filename}")
    if path.suffix.lower() == ".wav":
        try:
            with wave.open(str(path), "rb") as wav:
                return wav.getnframes() / wav.getframerate()
        except (wave.Error, EOFError):
            pass  # ffprobe can also handle WAV formats unsupported by wave.
    # Measure decoded samples rather than MP3 container duration (encoder padding).
    binary = os.environ.get("FFMPEG")
    if not binary:
        try:
            import imageio_ffmpeg
            binary = imageio_ffmpeg.get_ffmpeg_exe()
        except ImportError:
            binary = "ffmpeg"
    try:
        result = subprocess.run(
            [binary, "-nostdin", "-v", "error",
             "-i", str(path), "-map", "0:a:0", "-progress", "pipe:1", "-f", "null", "-"],
            capture_output=True, text=True, encoding="utf-8", errors="replace",
        )
    except FileNotFoundError as error:
        raise ValueError(f"ffmpeg is required to measure audio: {filename}") from error
    if result.returncode:
        raise ValueError(f"ffmpeg failed for audio {filename}: {result.stderr.strip()}")
    try:
        times = [int(row.split("=")[1]) for row in result.stdout.splitlines()
                 if row.startswith("out_time_us=") and not row.endswith("N/A")]
        return times[-1] / 1_000_000
    except (IndexError, ValueError) as error:
        raise ValueError(f"ffmpeg could not determine audio duration: {filename}") from error


def beat_times(song, duration):
    if "beats" in song:
        beats = song["beats"]
        if not isinstance(beats, list) or not beats:
            raise ValueError("beats must be a non-empty array of times in seconds")
        previous = -1
        for i, beat in enumerate(beats):
            number(beat, f"beats[{i}]")
            if not (0 <= beat < duration and beat > previous):
                raise ValueError(f"beats[{i}] must increase and lie in [0, duration)")
            previous = beat
        return beats

    bpm = number(song["bpm"], "bpm")
    offset = number(song.get("offset", 0), "offset")
    if bpm <= 0 or not 0 <= offset < duration:
        raise ValueError("bpm must be positive and offset must lie in [0, duration)")
    # Compute each absolute time independently, never accumulate rounded frames.
    count = math.ceil((duration - offset) * bpm / 60)
    return [t for i in range(count) if (t := offset + i * 60 / bpm) < duration]


def build_timeline(song):
    if not isinstance(song, dict):
        raise ValueError("song.json must contain an object")
    channel = song.get("channel")
    if not isinstance(channel, str) or not channel.strip():
        raise ValueError("channel must be a non-empty string")
    tl = {"fps": 30, "w": 1920, "h": 1080, "lyrics": [], **song,
          "channel": channel.strip(), "mode": "kids_mv", "lines": []}
    for field in ("fps", "w", "h"):
        if type(tl[field]) is not int or tl[field] <= 0:
            raise ValueError(f"{field} must be a positive integer")
    if tl["w"] % 2 or tl["h"] % 2:
        raise ValueError("w and h must be even for yuv420p")
    if tl["w"] * 9 != tl["h"] * 16:
        raise ValueError("w and h must have a 16:9 aspect ratio")

    duration = audio_duration(song["audio"]) if "audio" in song else song.get("duration")
    if number(duration, "duration") <= 0:
        raise ValueError("duration must be positive")
    tl["duration"] = duration
    apply_analysis(tl)
    validate_sections(tl)
    if "beats" not in song:
        tl.setdefault("bpm", 110)
        tl.setdefault("offset", 0)
    tl["beats"] = beat_times(tl, duration)
    enrich(tl)

    shots = tl.get("shots")
    if not isinstance(shots, list) or not shots:
        raise ValueError("shots must be a non-empty array")
    previous = -1
    for i, shot in enumerate(shots):
        if not isinstance(shot, dict):
            raise ValueError(f"shots[{i}] must be an object")
        start = number(shot.get("start"), f"shots[{i}].start")
        if i == 0 and start != 0:
            raise ValueError("shots[0].start must be 0")
        if not previous < start < duration:
            raise ValueError(f"shots[{i}].start must increase and be below duration")
        previous = start

    if not isinstance(tl["lyrics"], list):
        raise ValueError("lyrics must be an array")
    previous_end = 0
    for i, lyric in enumerate(tl["lyrics"]):
        if not isinstance(lyric, dict):
            raise ValueError(f"lyrics[{i}] must be an object")
        start = number(lyric.get("start"), f"lyrics[{i}].start")
        end = number(lyric.get("end"), f"lyrics[{i}].end")
        if not previous_end <= start < end <= duration:
            raise ValueError(f"lyrics[{i}] must not overlap and must satisfy 0 <= start < end <= duration")
        if not isinstance(lyric.get("text"), str) or not lyric["text"].strip():
            raise ValueError(f"lyrics[{i}].text must be a non-empty string")
        previous_end = end
    return tl


def markers(tl):
    """Audacity standard format: start, end, label, separated by tabs, no header."""
    rows = [(t, t, f"beat {i}") for i, t in enumerate(tl["beats"], 1)]
    rows.extend((s["start"], s["end"], f"section {i} energy={s['energy']:.2f}")
                for i, s in enumerate(tl.get("sections", []), 1))
    for i, shot in enumerate(tl["shots"], 1):
        label = shot.get("name", shot.get("id", i))
        rows.append((shot["start"], shot["start"], f"shot {label}"))
    rows.extend((l["start"], l["end"], l["text"]) for l in tl["lyrics"])
    return "".join(f"{start:.6f}\t{end:.6f}\t{' '.join(label.split())}\n"
                   for start, end, label in sorted(rows))


def main():
    song = json.loads(Path("song.json").read_text(encoding="utf-8-sig"))
    tl = build_timeline(song)
    for warning in tl.get("musicWarnings", []):
        print("Warning:", warning, file=sys.stderr)
    if "analysis" in tl:
        print(f"Detected {tl['analysis']['bpm']} BPM, active beat grid: {tl['beatSource']}")
    data = json.dumps(tl, ensure_ascii=False, indent=2, allow_nan=False)
    Path("timeline.json").write_text(data + "\n", encoding="utf-8")
    Path("markers.tsv").write_text(markers(tl), encoding="utf-8")
    print(f"kids_mv: {tl['duration']:.3f}s, {len(tl['beats'])} beats, {len(tl['shots'])} shots")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, OverflowError) as error:
        sys.exit(f"song.json: {error}")
