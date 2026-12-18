#!/usr/bin/env python3
"""Tạo thư mục cho một video mới: videos/<slug>/ với script.json và scene.js (chép từ kit/scene_template.js).
Make a working folder for one video. With --from, a scene.js next to that script.json is copied instead of the template.

Dùng (ở gốc repo):
    python3 tools/new_video.py tu-lanh-mo-cua                      # script.json khung trống để điền
    python3 tools/new_video.py thu-tu-lanh --from examples/tu-lanh/script.json --channel "Tên Kênh"
Rồi: cd videos/<slug> và làm theo PROMPT.md phần 10 (mọi lệnh chạy từ thư mục video, kit ở ../../kit)."""
import argparse, json, os, re, shutil, sys
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument('slug', help='tên thư mục, chữ thường không dấu, nối bằng gạch: vd. am-sieu-toc')
ap.add_argument('--from', dest='src', help='script.json có sẵn để chép (vd. examples/tu-lanh/script.json)')
ap.add_argument('--channel', help='tên kênh in trên vật (PROMPT.md 5.8)')
ap.add_argument('--force', action='store_true', help='ghi đè script.json và scene.js nếu đã có')
ap.add_argument('--mode', choices=('explainer', 'kids_mv'), default='explainer')
a = ap.parse_args()
if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', a.slug): sys.exit('slug: chỉ a-z, 0-9 và dấu gạch, ví dụ am-sieu-toc')
d = os.path.join(REPO, 'videos', a.slug)
kids = a.mode == 'kids_mv'
if os.path.exists(os.path.join(d, 'script.json' if kids else 'song.json')):
    sys.exit('Thư mục đã dùng cho chế độ khác. Hãy chọn slug mới.')
if kids:
    if not (a.channel or '').strip():
        ap.error('kids_mv cần --channel')
    if a.src:
        ap.error('--from dùng với explainer. Sửa song.json sau khi tạo dự án MV.')
    os.makedirs(d, exist_ok=True)
    template = os.path.join(REPO, 'examples', 'kids-mv')
    for name in ('song.json', 'scene.js'):
        dest = os.path.join(d, name)
        if os.path.exists(dest) and not a.force:
            print('giữ nguyên', dest)
            continue
        src = os.path.join(template, name)
        if name == 'scene.js':
            shutil.copy(src, dest)
        else:
            with open(src, encoding='utf-8') as f:
                data = json.load(f)
            data['channel'] = a.channel.strip()
            with open(dest, 'w', encoding='utf-8') as f:
                json.dump(data, f, ensure_ascii=False, indent=2)
    print(f'cd videos/{a.slug} và chỉnh song.json theo docs/kids-mv.md')
    sys.exit(0)
os.makedirs(os.path.join(d, 'voice'), exist_ok=True)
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
print(f'Tiếp theo: cd videos/{a.slug} && python3 ../../tools/estimate.py script.json')
