"""Finish a local kids_mv with one soundtrack and validate its presentation times."""
import argparse
from fractions import Fraction
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile


def ffmpeg():
    binary = os.environ.get("FFMPEG") or shutil.which("ffmpeg")
    if binary:
        return binary
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError as exc:
        raise ValueError("Need FFMPEG, ffmpeg in PATH or imageio-ffmpeg") from exc


def _run(binary, *args):
    result = subprocess.run([binary, "-nostdin", "-v", "error", "-xerror", *args],
                            capture_output=True, text=True, encoding="utf8", errors="replace")
    if result.returncode:
        raise ValueError(result.stderr.strip() or f"FFmpeg exited with {result.returncode}")
    return result.stdout


def _check(binary, path):
    # Packet PTS, not DTS (B-frames may arrive out of presentation order).
    # framecrc provides exact integer times even without ffprobe or PyAV.
    report = _run(binary, "-copyts", "-i", str(path), "-map", "0:v:0", "-map", "0:a:0",
                  "-c", "copy", "-f", "framecrc", "-")
    headers = {}
    packets = [[], []]
    for line in report.splitlines():
        if line.startswith("#"):
            name, _, value = line.partition(":")
            headers[name] = value.strip()
        elif line.strip():
            index, _, pts, length, *_ = line.split(",")
            start = int(pts)
            end = start + int(length)
            # AAC encoder priming packets ending at t=0 are inaudible.
            # Older FFmpeg prints side data numerically. A single AAC-LC
            # priming packet there usually spans exactly [-1024, 0) samples.
            if int(index) == 1 and end <= 0 and ("Skip Samples" in line or
                                                (start == -1024 and end == 0)):
                continue
            packets[int(index)].append((start, end))
    if headers.get("#codec_id 1") != "aac":
        raise ValueError("M4A input must contain AAC audio")
    if not all(packets):
        raise ValueError("Expected video and audio packets")
    bounds = []
    for i, track in enumerate(packets):
        tb = Fraction(headers[f"#tb {i}"])
        start = min(a for a, b in track) * tb
        end = max(b for a, b in track) * tb
        if abs(start) > max(tb, Fraction(1, 1000)):
            raise ValueError(f"Stream {i} starts at {float(start):.6f}s, expected zero")
        bounds.append(end)
    video, audio = bounds
    frame = video / len(packets[0])
    if min(video, audio) <= 0 or abs(video-audio) > frame:
        raise ValueError(f"Duration mismatch: video {float(video):.6f}s, audio {float(audio):.6f}s. "
                         "Use the full recording that timed the render.")
    return float(video), float(audio)


def mux(output, *, picture="picture.mp4", audio=None):
    """Publish only after checking the complete MP4. Never truncate or replace inputs."""
    output, picture = Path(output).absolute(), Path(picture).resolve()
    if output.suffix.lower() != ".mp4" or picture.suffix.lower() != ".mp4":
        raise ValueError("Picture and output must be MP4 files")
    if output.exists() or output.is_symlink():
        raise ValueError(f"Output already exists: {output}")
    if audio is None:
        song = json.loads(Path("song.json").read_text(encoding="utf-8-sig"))
        if not isinstance(song, dict) or not isinstance(song.get("audio"), str):
            raise ValueError("Set audio in song.json or provide --audio")
        audio = song["audio"]
    audio = Path(audio).resolve()
    ext = audio.suffix.lower()
    if ext not in (".wav", ".mp3", ".m4a"):
        raise ValueError("Audio must be WAV, MP3 or AAC in M4A")
    for source in (picture, audio):
        if not source.is_file():
            raise ValueError(f"Missing input: {source}")
    binary = ffmpeg()
    codec = ["-c:a", "copy"] if ext == ".m4a" else ["-c:a", "aac", "-b:a", "192k"]
    with tempfile.TemporaryDirectory(dir=output.parent) as folder:
        candidate = Path(folder) / "final.mp4"
        _run(binary, "-n", "-i", str(picture), "-i", str(audio), "-map", "0:v:0",
             "-map", "1:a:0", "-map_metadata", "-1", "-map_chapters", "-1",
             "-c:v", "copy", *codec, "-movflags", "+faststart", str(candidate))
        durations = _check(binary, candidate)
        # No overwrite even if another process creates output during validation.
        if os.name == "nt":
            candidate.rename(output)
        else:
            os.link(candidate, output)
    return durations


def main():
    # Windows console piping can default to cp1252 even with Vietnamese paths.
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", help="New MP4 filename")
    parser.add_argument("--picture", default="picture.mp4", help="Rendered MP4, default picture.mp4")
    parser.add_argument("--audio", help="WAV, MP3 or AAC/M4A, default song.json audio")
    args = parser.parse_args()
    try:
        video, audio = mux(args.output, picture=args.picture, audio=args.audio)
    except (ValueError, OSError) as exc:
        sys.exit(f"music_mux: {exc}")
    print(f"{args.output} | video {video:.6f}s | AAC {audio:.6f}s | delta {abs(video-audio)*1000:.2f}ms")


if __name__ == "__main__":
    main()
