#!/usr/bin/env python3
import argparse, json, os, re, shutil, subprocess, sys
from pathlib import Path
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument('slug', help='tên thư mục, chữ thường không dấu, nối bằng gạch: vd. am-sieu-toc')
base = Path(REPO)
workspace = base.parent if (base.parent / 'tools/new_video.py').is_file() else base
ap.add_argument('--from', dest='src', help='script.json có sẵn để chép (vd. examples/tu-lanh/script.json)')
ap.add_argument('--channel', help='tên kênh')
ap.add_argument('--force', action='store_true')
a=ap.parse_args()
if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', a.slug): ap.error('Invalid slug')
d = str(workspace / 'videos' / a.slug)
manifest = Path(d, 'creorkit.json')
if manifest.exists() and json.loads(manifest.read_text(encoding='utf8')).get('engine') != 'explainer_3d':
    ap.error('Thư mục đã thuộc một engine khác.')

if Path(d,'song.json').exists():
    ap.error('Đã có song.json, chọn slug mới.')
if a.src and Path(a.src).is_file():
    a.src = str(Path(a.src).resolve())

os.makedirs(d, exist_ok=True)
os.makedirs(os.path.join(d, 'voice'), exist_ok=True)
if not manifest.exists():
    with manifest.open('x', encoding='utf8') as out:
        json.dump(dict(engine='explainer_3d'), out)

SKELETON = {
    "title": "Dòng 1 tiêu đề | dòng 2 có [từ khoá]",
    "channel": "",
    "core_question": "{{CÂU HỎI LÕI}}",
    "end_note": "Nguồn: …",
    "lines": [
        {"id": "L01", "scene": "hook", "beat": "moc-cau", "device": ["moc-cau"], "text": "Câu móc, tối đa mười một tiếng?", "onscreen": [{"type": "title"}]},
        {"id": "L02", "scene": "hook", "beat": "dat-cuoc", "device": [], "text": "Đoán trước đi, cuối video có đáp án."},
        {"id": "L03", "scene": "reveal", "beat": "kham-pha", "device": ["doi-hinh-lon"], "text": "Cùng xem bên trong nó nhé.", "hold": 0.4},
        {"id": "L04", "scene": "reveal", "beat": "ket-noi-vong", "device": [], "text": "Câu cuối nối vòng về khung đầu."},
    ],
}
sp = os.path.join(d, 'script.json')
if os.path.exists(sp) and not a.force: print('giữ nguyên', sp)
else:
    S = json.load(open(os.path.join(REPO, a.src) if a.src and not os.path.isabs(a.src) else a.src, encoding='utf-8')) if a.src else SKELETON
    if a.channel is not None: S['channel'] = a.channel
    json.dump(S, open(sp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print('viết', sp)
sc = os.path.join(d, 'scene.js')
if os.path.exists(sc) and not a.force: print('giữ nguyên', sc)
else:
    srcdir = os.path.dirname(os.path.join(REPO, a.src) if not os.path.isabs(a.src) else a.src) if a.src else ''
    tpl = os.path.join(srcdir, 'scene.js') if srcdir and os.path.exists(os.path.join(srcdir, 'scene.js')) else os.path.join(REPO, 'kit', 'scene_template.js')
    shutil.copy(tpl, sc); print('chép', os.path.relpath(tpl, REPO), '->', sc)
if not json.load(open(sp, encoding='utf-8')).get('channel'):
    print('CHÚ Ý: "channel" đang trống. Hỏi người dùng tên kênh rồi điền vào script.json (PROMPT.md 5.8).')
print(f'Tiếp theo: cd videos/{a.slug} && python3 ../../explainer_3d/tools/estimate.py script.json')
