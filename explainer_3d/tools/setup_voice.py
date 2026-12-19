#!/usr/bin/env python3
"""Tải model giọng đọc VieNeu-TTS v3 Turbo (ONNX, chạy CPU) và codec MOSS vào <engine>/assets/local/voice/ (đã có trong .gitignore).
Download the VieNeu-TTS v3 Turbo ONNX graphs and the MOSS codec into <engine>/assets/local/voice/.

Cài gói Python trước (một lần):
    pip install vieneu==3.8.7 --no-deps
    pip install "sea-g2p>=0.9.1" "onnxruntime>=1.20" numpy soundfile soxr "kaldi-native-fbank>=1.20" "tokenizers>=0.20" huggingface_hub PyYAML librosa
Rồi chạy ở gốc repo: python3 explainer_3d/tools/setup_voice.py
Cần mạng tới huggingface.co (và *.hf.co). Khoảng vài trăm MB."""
import os, sys
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
from huggingface_hub import snapshot_download
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M = os.path.join(REPO, 'assets', 'local', 'voice')
GRAPH = ["vieneu_prefill.onnx", "vieneu_decode_step.onnx", "vieneu_acoustic_cached.onnx",
         "vieneu_backbone_shared.data", "vieneu_v3_heads.npz", "config.json", "tokenizer.json"]
CODEC = ["moss_audio_tokenizer_decode_full.onnx", "moss_audio_tokenizer_decode_shared.data",
         "moss_audio_tokenizer_decode_step.onnx", "codec_browser_onnx_meta.json",
         "moss_audio_tokenizer_encode.onnx", "moss_audio_tokenizer_encode.data"]
# local_dir writes real files (no cache symlinks), so onnxruntime accepts the external .data files.
snapshot_download("pnnbao-ump/VieNeu-TTS-v3-Turbo", local_dir=os.path.join(M, 'vieneu'),
                  allow_patterns=[f"onnx_update/{f}" for f in GRAPH])
snapshot_download("OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX", local_dir=os.path.join(M, 'moss_codec'),
                  allow_patterns=CODEC)
for d, names in ((os.path.join(M, 'vieneu', 'onnx_update'), GRAPH), (os.path.join(M, 'moss_codec'), CODEC)):
    miss = [n for n in names if not os.path.exists(os.path.join(d, n))]
    print(d, 'OK' if not miss else f'THIẾU / missing: {miss}')
