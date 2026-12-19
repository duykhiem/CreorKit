#!/usr/bin/env python3
import argparse, json, os, re, shutil, subprocess, sys
from pathlib import Path
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument('slug', help='tên thư mục, chữ thường không dấu, nối bằng gạch: vd. am-sieu-toc')
base = Path(REPO)
workspace = base.parent if (base.parent / 'tools/new_video.py').is_file() else base
ap.add_argument('--channel', help='tên kênh, kid_mv chỉ dùng làm watermark')
ap.add_argument('--audio', type=Path, help='kid_mv: WAV hoặc MP3 thành phẩm đi cùng --lyrics')
ap.add_argument('--lyrics', type=Path, help='kid_mv: lời gốc TXT hoặc LRC UTF-8 đi cùng --audio')
ap.add_argument('--force', action='store_true', help='ghi đè song.json và scene.js nếu đã có')
ap.add_argument('--mode', choices=('kid_mv', 'kids_mv'), default='kid_mv')
ap.add_argument('--director', action='store_true', help='Tạo hồ sơ đạo diễn cho Claude/Codex từ nhạc và lời')
a = ap.parse_args()
if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', a.slug): ap.error('Invalid slug')
d = str(workspace / 'videos' / a.slug)
manifest = Path(d, 'creorkit.json')
if manifest.exists() and json.loads(manifest.read_text(encoding='utf8')).get('engine') != 'kid_mv':
    ap.error('Thư mục đã thuộc một engine khác.')

if a.director and not (a.audio and a.lyrics):
    ap.error('--director cần --mode kid_mv, --audio và --lyrics')
if a.director and Path(d, 'direction.json').exists():
    ap.error('Đã có direction.json. Chạy lại music_timeline.py trong dự án hoặc chọn slug mới.')
if (a.audio or a.lyrics) and not (a.audio and a.lyrics):
    ap.error('Dùng cùng --mode kid_mv --audio <WAV/MP3> --lyrics <TXT/LRC>')
if Path(d,'script.json').exists():
    ap.error('Đã có script.json, chọn slug mới.')
if not (a.channel or '').strip():
    ap.error('kid_mv cần --channel')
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
if not manifest.exists():
    with manifest.open('x', encoding='utf8') as out:
        json.dump(dict(engine='kid_mv'), out)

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
        data.setdefault('music', {})['lipSync'] = dict(enabled=True, policy='sources')
        if a.audio:
            # Never let sample lyrics, BPM or the sample's 16s timing override the song.
            data = dict(channel=data['channel'], audio=audio.name, cast=data['cast'],
                        music=dict(analyze=True, lyricsFile=lyrics.name, singer='may', karaoke=True, lipSync=dict(enabled=True, policy='sources')),
                        lyrics=[], shots=[dict(start=0, name='Cảnh nháp', set='orchard',
                                               actors={'may': dict(x=800, y=710, action='sing')})])
            if a.director:
                data.pop('shots')
                data.update(director=True, safetyReview=True, fps=60, delivery='playback', grain=False)
                data['cast'] = {'may': data['cast']['may']}
        with open(dest, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
if a.director:
    compiler = os.path.join(REPO, 'kit', 'music_timeline.py')
    if subprocess.run([sys.executable, compiler], cwd=d).returncode:
        sys.exit(f'Đã giữ đầu vào. Sửa lỗi rồi chạy lại ../../kid_mv/kit/music_timeline.py trong videos/{a.slug}.')
    print(f'cd videos/{a.slug} và biên tập direction.json theo kid_mv/docs/director/README.md tại gốc repo')
    sys.exit(0)
print(f'cd videos/{a.slug} và chỉnh song.json theo docs/kids-mv.md')
sys.exit(0)
