# Creor Studio — script.json + voice/dur.json -> timeline.json (line start/end, karaoke syllable times).
# Voice starts at 0.4 s (no fade from black),
# and each line's extra hold comes from its own "hold" field instead of a hard-coded table.
# Usage (run in the video's folder): python3 ../../explainer_3d/kit/timeline.py [script.json] [voice/dur.json]
# Without voice/dur.json it estimates each line at 4.5 syllables per second (for a draft render only).
import json, re, sys, os
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
SCRIPT = sys.argv[1] if len(sys.argv) > 1 else 'script.json'
DURF = sys.argv[2] if len(sys.argv) > 2 else 'voice/dur.json'
S = json.load(open(SCRIPT, encoding='utf-8'))
RATE = 4.5
D = json.load(open(DURF, encoding='utf-8'))['dur'] if os.path.exists(DURF) else None
LEAD, GAP_SAME, GAP_SCENE, TAIL = 0.4, 0.45, 0.85, 4.5

def n_syl(text): return len([w for w in text.split() if re.sub(r'[^\wÀ-ỹ]', '', w)])

t = LEAD; lines = []; prev = None
for L in S['lines']:
    if prev: t += GAP_SAME if prev['scene'] == L['scene'] else GAP_SCENE
    d = D[L['id']] if D else n_syl(L['text'])/RATE
    t0 = t; t1 = t0+d
    toks = L['text'].split(); w = []
    for k in toks:                              # weight = letters + a pause after punctuation
        core = re.sub(r'[^\wÀ-ỹ]', '', k); p = 2.5 if k[-1] in ',;:' else 4.0 if k[-1] in '.?!' else 0.0
        w.append((len(core)+1.5, p))
    tot = sum(a+b for a, b in w); s = t0; syl = []
    for k, (a, b) in zip(toks, w):
        dd = d*a/tot; syl.append({'w': k, 't0': round(s, 3), 't1': round(s+dd, 3)}); s += dd+d*b/tot
    lines.append({**L, 't0': round(t0, 3), 't1': round(t1, 3), 'syl': syl})
    t = t1+float(L.get('hold', 0)); prev = L
out = {'fps': 30, 'w': 1080, 'h': 1920, 'duration': round(t+TAIL, 3), 'estimated': D is None,
       'lines': lines, 'title': S.get('title', ''), 'end_note': S.get('end_note', ''),
       'channel': S.get('channel', '').strip(), 'look': S.get('look','studio')}
json.dump(out, open('timeline.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('duration', out['duration'], '(estimated at 4.5 syllables/s)' if D is None else '')
for l in lines: print(l['id'], l['scene'], l['t0'], l['t1'])
