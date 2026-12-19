#!/bin/sh
# Build a silent kid_mv. Run from the project folder.
set -e
KIT=$(cd "$(dirname "$0")" && pwd)
JOBS=${JOBS:-auto}
FLAG=""; [ "${GPU:-auto}" = "1" ] && FLAG="--gpu"
[ "${GPU:-auto}" = "0" ] && FLAG="--cpu"
[ "${BROWSER:-0}" = "1" ] && FLAG="$FLAG --browser"
PY=${PYTHON:-$(command -v python3 || command -v python || command -v py)}
if [ -f song.json ]; then
  if [ -z "${PYTHON:-}" ]; then
    for python_path in "$KIT/.venv-music/Scripts/python.exe" "$KIT/.venv-music/bin/python"; do
      if [ -x "$python_path" ]; then PY=$python_path; break; fi
    done
  fi
  if [ -z "${FFMPEG:-}" ] && ! command -v ffmpeg >/dev/null; then
    FFMPEG=$("$PY" -c 'import imageio_ffmpeg as f; print(f.get_ffmpeg_exe().replace(chr(92),"/"))' | tr -d '\r')
  fi
fi
export FFMPEG=${FFMPEG:-ffmpeg}
[ -n "$PY" ] || { echo "Python 3 not found"; exit 1; }
[ -d "$KIT/node_modules/three" ] || { echo "run: cd $KIT && npm install"; exit 1; }
[ -f scene.js ] || { echo "scene.js missing in $(pwd): create scene.js"; exit 1; }
[ -f song.json ] && [ ! -f script.json ] || { echo "Expected a kid_mv project"; exit 1; }
"$PY" "$KIT/music_timeline.py"
OUT=${1:-picture.mp4}
node "$KIT/render.mjs" video "$OUT" "--jobs=$JOBS" "--encoder=${ENCODER:-auto}" $FLAG
echo "done: $OUT (silent, align music at frame 0)"
