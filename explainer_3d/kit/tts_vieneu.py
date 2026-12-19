# Creor Studio: narration with VieNeu-TTS v3 Turbo, preset voice "Hải Đăng" (male, northern), ONNX on CPU.
# Usage (in videos/<slug>/): python3 ../../explainer_3d/kit/tts_vieneu.py script.json voice [L03 L07 ...]
#   Writes voice/<id>.wav (48 kHz, silence trimmed) and voice/dur.json. With ids, only those lines are re-read.
# Model folders: VIENEU_ONNX and MOSS_CODEC, default <engine>/assets/local/voice/vieneu/onnx_update and <engine>/assets/local/voice/moss_codec.
# Get them with: python3 explainer_3d/tools/setup_voice.py   (PROMPT.md D.4). They are real folders, not HF-cache symlinks,
# because onnxruntime refuses external data that resolves outside the model folder.
import json, os, sys
import numpy as np, soundfile as sf
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
from vieneu import Vieneu
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ONNX = os.environ.get("VIENEU_ONNX", os.path.join(REPO, "assets", "local", "voice", "vieneu", "onnx_update"))
CODEC = os.environ.get("MOSS_CODEC", os.path.join(REPO, "assets", "local", "voice", "moss_codec"))
for p in (ONNX, CODEC):
    if not os.path.isdir(p): sys.exit(f"missing model folder {p}: run python3 explainer_3d/tools/setup_voice.py (repo root)")
# vieneu 3.8.7 does not pass codec_dir on to its ONNX engine; give the engine our local codec folder.
from vieneu._v3_turbo_engine import onnx_runtime_lite as _ol
_init = _ol.OnnxV3LiteEngine.__init__
def _with_codec(self, *a, **k):
    k['codec_dir'] = k.get('codec_dir') or CODEC
    return _init(self, *a, **k)
_ol.OnnxV3LiteEngine.__init__ = _with_codec
tts = Vieneu("v3turbo", onnx_dir=ONNX, codec_dir=CODEC, threads=int(os.getenv("VIENEU_THREADS", "0")))
S = json.load(open(sys.argv[1], encoding='utf-8')); out = sys.argv[2]; dur = {}; os.makedirs(out, exist_ok=True)
only = set(sys.argv[3:])
for L in S['lines']:
    if only and L['id'] not in only:
        x, sr = sf.read(f"{out}/{L['id']}.wav"); dur[L['id']] = len(x)/sr; continue
    x = np.asarray(tts.infer(L['text'], voice="Hải Đăng"), dtype=np.float32).squeeze()
    nz = np.where(np.abs(x) > 0.01)[0]; x = x[max(0, nz[0]-480):nz[-1]+1200]
    sf.write(f"{out}/{L['id']}.wav", x, 48000); dur[L['id']] = len(x)/48000; print(L['id'], round(dur[L['id']], 2), flush=True)
json.dump({'voice': 'VieNeu-TTS v3 Turbo, Hải Đăng', 'sr': 48000, 'dur': dur}, open(f'{out}/dur.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print('total', round(sum(dur.values()), 2))
