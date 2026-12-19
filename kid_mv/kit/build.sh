#!/bin/sh
# Build a silent kid_mv. Run from the project folder.
set -e
KIT=$(cd "$(dirname "$0")" && pwd)
OUT=${1:-video.mp4}
JOBS=${JOBS:-2}
FLAG=""; [ "${GPU:-0}" = "1" ] && FLAG="--gpu"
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
NF=$("$PY" -c "import json,math;d=json.load(open('timeline.json',encoding='utf-8'));print(math.ceil(d['duration']*d['fps']))")
mkdir -p out/chunks
Q=$(( (NF + JOBS - 1) / JOBS ))
: > out/chunks/list.txt
k=0
pids=""
while [ $k -lt $JOBS ]; do
  a=$((k*Q)); b=$(((k+1)*Q)); [ $b -gt $NF ] && b=$NF
  if [ $a -lt $b ]; then
    node "$KIT/render.mjs" video out/chunks/c$k.mp4 $a $b $FLAG &
    pids="$pids $!"
    echo "file 'c$k.mp4'" >> out/chunks/list.txt
  fi
  k=$((k+1))
done
failed=0
for pid in $pids; do wait "$pid" || failed=1; done
[ "$failed" = 0 ] || { echo "render failed"; exit 1; }
for f in $(sed "s/file '\(.*\)'/\1/" out/chunks/list.txt); do [ -s out/chunks/$f ] || { echo "render failed: $f"; exit 1; }; done
"$FFMPEG" -loglevel error -y -f concat -safe 0 -i out/chunks/list.txt -c copy out/video.mp4
if [ "$OUT" != out/video.mp4 ]; then
  "$FFMPEG" -loglevel error -y -i out/video.mp4 -an -c:v copy -movflags +faststart "$OUT"
fi
echo "done: $OUT (silent, align music at frame 0)"
