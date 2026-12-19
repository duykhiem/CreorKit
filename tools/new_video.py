#!/usr/bin/env python3
"""Tạo thư mục cho một video mới: videos/<slug>/ với script.json và scene.js (chép từ kit/scene_template.js).
Make a working folder for one video. With --from, a scene.js next to that script.json is copied instead of the template.

Dùng (ở gốc repo):
    python3 tools/new_video.py tu-lanh-mo-cua                      # script.json khung trống để điền
    python3 tools/new_video.py thu-tu-lanh --from examples/tu-lanh/script.json --channel "Tên Kênh"
Rồi: cd videos/<slug> và làm theo PROMPT.md phần 10 (mọi lệnh chạy từ thư mục video, kit ở ../../kit)."""
import argparse, json, os, re, shutil, subprocess, sys
from pathlib import Path
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument('slug', help='tên thư mục, chữ thường không dấu, nối bằng gạch: vd. am-sieu-toc')
ap.add_argument('--from', dest='src', help='script.json có sẵn để chép (vd. examples/tu-lanh/script.json)')
ap.add_argument('--channel', help='tên kênh, kids_mv chỉ dùng làm watermark')
ap.add_argument('--audio', type=Path, help='kids_mv: WAV hoặc MP3 thành phẩm đi cùng --lyrics')
ap.add_argument('--lyrics', type=Path, help='kids_mv: lời gốc TXT hoặc LRC UTF-8 đi cùng --audio')
ap.add_argument('--force', action='store_true', help='ghi đè script.json và scene.js nếu đã có')
ap.add_argument('--mode', choices=('explainer', 'kids_mv'), default='explainer')
ap.add_argument('--director', action='store_true', help='Tạo hồ sơ đạo diễn cho Claude/Codex từ nhạc và lời')
a = ap.parse_args()
if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', a.slug): sys.exit('slug: chỉ a-z, 0-9 và dấu gạch, ví dụ am-sieu-toc')
d = os.path.join(REPO, 'videos', a.slug)
kids = a.mode == 'kids_mv'
if a.director and not (kids and a.audio and a.lyrics):
    ap.error('--director cần --mode kids_mv, --audio và --lyrics')
if a.director and Path(d, 'direction.json').exists():
    ap.error('Đã có direction.json. Chạy lại music_timeline.py trong dự án hoặc chọn slug mới.')
if (a.audio or a.lyrics) and not (kids and a.audio and a.lyrics):
    ap.error('Dùng cùng --mode kids_mv --audio <WAV/MP3> --lyrics <TXT/LRC>')
if os.path.exists(os.path.join(d, 'script.json' if kids else 'song.json')):
    sys.exit('Thư mục đã dùng cho chế độ khác. Hãy chọn slug mới.')
if kids:
    if not (a.channel or '').strip():
        ap.error('kids_mv cần --channel')
    if a.src:
        ap.error('--from dùng với explainer. Sửa song.json sau khi tạo dự án MV.')
    if a.audio:
        if Path(d, 'song.json').exists() and not a.force:
            ap.error('Dự án đã có song.json. Chọn slug mới để nhập nhạc và lời.')
        if not a.audio.is_file() or a.audio.suffix.lower() not in ('.wav', '.mp3'):
            ap.error('--audio cần tệp WAV hoặc MP3 cục bộ.')
        if not a.lyrics.is_file() or a.lyrics.suffix.lower() not in ('.txt', '.lrc'):
            ap.error('--lyrics cần tệp TXT hoặc LRC cục bộ.')
        try:
            if not a.lyrics.read_text(encoding='utf-8-sig').strip():
                ap.error('Tệp lời rỗng.')
        except UnicodeDecodeError:
            ap.error('Lưu lời gốc bằng UTF-8.')
        audio = Path(d, 'music' + a.audio.suffix.lower())
        lyrics = Path(d, 'lyrics' + a.lyrics.suffix.lower())
        sources = [(a.audio, audio), (a.lyrics, lyrics)]
        for original, dest in sources:
            if dest.exists() and not original.samefile(dest):
                ap.error(f'Không ghi đè {dest}. Chọn slug mới hoặc dùng chính tệp này.')
    os.makedirs(d, exist_ok=True)
    if a.audio:
        for original, dest in sources:
            if not dest.exists():
                with original.open('rb') as source, dest.open('xb') as output:
                    shutil.copyfileobj(source, output)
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
            if a.audio:
                # Never let sample lyrics, BPM or the sample's 16s timing override the song.
                data = dict(channel=data['channel'], audio=audio.name, cast=data['cast'],
                            music=dict(analyze=True, lyricsFile=lyrics.name, singer='may', karaoke=True, lipSync=True),
                            lyrics=[], shots=[dict(start=0, name='Cảnh nháp', set='orchard',
                                                   actors={'may': dict(x=800, y=710, action='sing')})])
                if a.director:
                    data.pop('shots')
                    data.update(director=True, fps=60, delivery='playback', grain=False)
                    data['cast'] = {'may': data['cast']['may']}
            with open(dest, 'w', encoding='utf-8') as f:
                json.dump(data, f, ensure_ascii=False, indent=2)
    if a.director:
        compiler = os.path.join(REPO, 'kit', 'music_timeline.py')
        if subprocess.run([sys.executable, compiler], cwd=d).returncode:
            sys.exit(f'Đã giữ đầu vào. Sửa lỗi rồi chạy lại ../../kit/music_timeline.py trong videos/{a.slug}.')
        print(f'cd videos/{a.slug} và biên tập direction.json theo docs/director/README.md')
        sys.exit(0)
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
