#!/usr/bin/env python3
"""Ước lượng thời lượng và kiểm tra luật giữ chân cho một script.json, trước khi đọc lời.
Dùng: python3 estimate.py script.json [--rate 4.5] [--dur voice/dur.json]
Với --dur thì dùng độ dài thật của từng câu thay cho ước lượng."""
import json, sys, argparse, re
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
ap = argparse.ArgumentParser(); ap.add_argument('script'); ap.add_argument('--rate', type=float, default=4.5)
ap.add_argument('--dur'); ap.add_argument('--lead', type=float, default=0.4)
a = ap.parse_args()
S = json.load(open(a.script, encoding='utf-8')); D = json.load(open(a.dur, encoding='utf-8'))['dur'] if a.dur else {}
GAP_SAME, GAP_SCENE, END = 0.45, 0.85, 4.5
t = a.lead; prev = None; rows = []; speech = 0
for L in S['lines']:
    if prev: t += GAP_SAME if prev['scene'] == L['scene'] else GAP_SCENE
    n = len([w for w in L['text'].split() if re.search(r'\w', w)])
    d = D.get(L['id'], n / a.rate); t0, t1 = t, t + d; speech += d
    rows.append((L, n, t0, t1)); t = t1 + float(L.get('hold', 0)); prev = L
total = t + END
print(f"{'id':5} {'nhịp':12} {'tiếng':>5} {'t0':>6} {'t1':>6}  thiết bị")
for L, n, t0, t1 in rows:
    flag = ' <-- quá 25 tiếng' if n > 25 else ''
    print(f"{L['id']:5} {L.get('beat',''):12} {n:5d} {t0:6.1f} {t1:6.1f}  {', '.join(L.get('device', []))}{flag}")
print(f"\nTổng: {total:.1f} s, lời đọc {speech:.1f} s = {100*speech/total:.0f} % (luật: 70-78 %)")
first = rows[0]; print(f"Câu 1: {first[1]} tiếng, xong ở {first[3]:.1f} s (luật: <= 11 tiếng, xong trước 3,0 s)")
def first_t(pred):
    for L, n, t0, t1 in rows:
        if pred(L): return t0
cut = first_t(lambda L: L.get('beat') in ('kham-pha', 'bo-doi'))
print(f"Nhìn vào bên trong ở: {cut if cut is None else round(cut,1)} s (luật: < 10 s)")
quiz = first_t(lambda L: any(d.startswith('cau-do') for d in L.get('device', [])) and L.get('beat') == 'cau-do')
print(f"Câu đố ở: {quiz if quiz is None else round(quiz,1)} s = {'' if quiz is None else round(100*quiz/total)} % (luật: 25-45 %)")
hooks = [t0 for L, n, t0, t1 in rows if [d for d in L.get('device', []) if d != 'the-muc']] + [total - END]
gaps = [(round(hooks[i],1), round(hooks[i+1]-hooks[i],1)) for i in range(len(hooks)-1)]
worst = max(g for _, g in gaps)
print(f"Móc lại (giây bắt đầu): {[round(h,1) for h in hooks[:-1]]}")
print(f"Khoảng dài nhất giữa hai móc lại: {worst} s (luật: <= 15 s)")
ans = first_t(lambda L: L.get('beat') == 'tra-loi-loi')
print(f"Trả lời câu hỏi lõi ở: {ans if ans is None else round(100*ans/total)} % (luật: 75-90 %)")
ch = (S.get('channel') or '').strip()
print(f"Tên kênh trên vật: {ch!r}" if ch else "Tên kênh trên vật: CHƯA CÓ. Hỏi người dùng tên kênh rồi điền vào \"channel\" (phần 5.8).")
