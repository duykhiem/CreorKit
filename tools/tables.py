#!/usr/bin/env python3
"""In bảng kịch bản và bảng chữ trên hình (Markdown) từ script.json, với mốc giây ước lượng như estimate.py."""
import json, sys, re
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
S = json.load(open(sys.argv[1], encoding='utf-8')); rate = 4.5; t = 0.4; prev = None; out = []
for L in S['lines']:
    if prev: t += 0.45 if prev['scene'] == L['scene'] else 0.85
    n = len([w for w in L['text'].split() if re.search(r'\w', w)]); d = n / rate
    out.append((L, n, t, t + d)); t += d + float(L.get('hold', 0)); prev = L
print('| id | giây | nhịp | thiết bị giữ chân | lời đọc | tiếng |\n|---|---|---|---|---|---|')
for L, n, a, b in out:
    print(f"| {L['id']} | {a:.1f}–{b:.1f} |".replace(".", ",") + f" {L.get('beat','')} | {', '.join(L.get('device',[])) or '–'} | {L['text']} | {n} |")
print(f"\nTổng ước lượng: {t+4.5:.1f}".replace(".", ",") + f" s (gồm 4,5 s dải nguồn).\n")
print('| id | chữ trên hình | nguồn |\n|---|---|---|')
for L, n, a, b in out:
    items = []
    for o in L.get('onscreen', []):
        ty = o['type']
        if ty == 'title': items.append('tiêu đề: ' + S['title'].replace('|', '/'))
        elif ty == 'quiz': items.append('thẻ câu đố: ' + ' · '.join(o['options']) + f" (đúng: {o['answer']})")
        elif ty == 'countdown': items.append(f"đếm ngược {o['s']} s")
        elif ty == 'quiz_reveal': items.append('lật đáp án')
        elif ty == 'myth': items.append(f"thẻ ngộ nhận {o['text']} + tem {o['stamp']}")
        elif ty == 'mystery': items.append(f"ô ? lật ra {o['text']}")
        else: items.append(f"{ {'section':'thẻ mục','label':'nhãn','number':'ô số','idea':'ô ý chính','note':'ghi chú'}.get(ty,ty)}: {o.get('text','')}")
    if items or L.get('facts'):
        print(f"| {L['id']} | {'; '.join(items) or '–'} | {', '.join(L.get('facts',[])) or '–'} |")
