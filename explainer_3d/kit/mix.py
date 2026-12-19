# Creor Studio — narration + synthesized music bed + retention SFX -> audio/mix.wav (48 kHz stereo).
# Spec: PROMPT.md part 7. Everything is synthesized here: no copyrighted music or sample packs.
# SFX are placed automatically from script.json "onscreen" items and "device" codes, plus any explicit
#   "sfx": [{"type": "ding|pop|whoosh|tick|thud|scratch", "at": seconds after line start}]
# Usage (in the video's folder, after ../../explainer_3d/kit/timeline.py and the voice files voice/<id>.wav):
#   python3 ../../explainer_3d/kit/mix.py   (pip install numpy soundfile soxr)
import json, os, sys, numpy as np, soundfile as sf, soxr
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
SR = 48000; TL = json.load(open('timeline.json', encoding='utf-8')); D = TL['duration']; N = int(D*SR)+SR
rng = np.random.default_rng(1); t = np.arange(N)/SR

# ---------------- voice: one file per line, peak 0.80
voice = np.zeros(N)
for l in TL['lines']:
    p = f"voice/{l['id']}.wav"
    if not os.path.exists(p): print('missing', p); continue
    x, sr = sf.read(p)
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR)
    x = x/(np.max(np.abs(x))+1e-9)*0.80; i = int(l['t0']*SR); voice[i:i+len(x)] += x[:N-i]

# ---------------- music: C-G-Am-F at 96 bpm, pad + plucks, about -18 to -20 dB under the voice
bpm = 96; beat = 60/bpm; bar = 4*beat; music = np.zeros(N)
f = lambda m: 440*2**((m-69)/12); chords = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]
for b in range(int(D/bar)+1):
    ch = chords[b % 4]; s = int(b*bar*SR); e = min(N, int((b+1)*bar*SR)); tt = np.arange(e-s)/SR
    env = np.minimum(1, tt/0.6)*np.minimum(1, (bar-tt)/0.6)
    for m in ch: music[s:e] += 0.05*env*(np.sin(2*np.pi*f(m-12)*tt)+0.3*np.sin(2*np.pi*f(m)*tt*1.003))
    for k in range(8):
        m = ch[[0, 1, 2, 1, 0, 2, 1, 2][k]]+12; ps = s+int(k*beat/2*SR); L = int(0.5*SR)
        if ps+L > N: continue
        tt2 = np.arange(L)/SR; music[ps:ps+L] += 0.06*np.exp(-tt2*7)*(np.sin(2*np.pi*f(m)*tt2)+0.4*np.sin(4*np.pi*f(m)*tt2))
# Centred box filter, including the left bias of np.convolve(..., 'same')
# for even widths. Prefix sums avoid a 12,000-tap convolution per sample.
width = int(.25*SR)
prefix = np.cumsum(np.pad(np.abs(voice), (width//2 + 1, (width-1)//2)))
venv = (prefix[width:] - prefix[:-width]) / width
del prefix
gain = (1-0.55*np.clip(venv/0.08, 0, 1))*np.minimum(1, t/0.3)*np.minimum(1, np.maximum(0, D-t)/2.5)  # duck, fade in 0.3 s, out 2.5 s

# ---------------- SFX synth (each at or below -12 dB relative to the voice peak)
fx = np.zeros(N)
def put(sig, at, g):
    i = int(at*SR)
    if 0 <= i < N: fx[i:i+len(sig)] += g*sig[:N-i]
def band(n, lo, hi):
    F = np.fft.rfft(rng.standard_normal(n)); fr = np.fft.rfftfreq(n, 1/SR); F[(fr < lo) | (fr > hi)] = 0
    x = np.fft.irfft(F, n); return x/(np.std(x)+1e-9)
def sweep(dur, f0, f1):                                  # band of noise whose centre moves f0 -> f1
    n = int(dur*SR); out = np.zeros(n); seg = n//8
    for k in range(8):
        c = f0+(f1-f0)*k/7; out[k*seg:(k+1)*seg] = band(seg, c*0.7, c*1.3)
    return out*np.hanning(n)
def SFX(kind):
    if kind == 'whoosh': return sweep(0.25, 800, 4000), 0.06
    if kind == 'pop':
        n = int(0.06*SR); tt = np.arange(n)/SR; fr = 600-300*tt/0.06
        return np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-tt*50), 0.18
    if kind == 'tick':
        n = int(0.015*SR); tt = np.arange(n)/SR; return np.sin(2*np.pi*1200*tt)*np.hanning(n), 0.2
    if kind == 'ding':
        n = int(0.6*SR); tt = np.arange(n)/SR
        return (np.sin(2*np.pi*880*tt)+0.6*np.sin(2*np.pi*1320*tt))*np.exp(-tt*6), 0.12
    if kind == 'thud':
        n = int(0.2*SR); tt = np.arange(n)/SR
        return (np.sin(2*np.pi*110*tt)+0.3*band(n, 60, 400)/3)*np.exp(-tt*14), 0.3
    if kind == 'scratch': return sweep(0.3, 3000, 300), 0.08
    raise ValueError(kind)
def cue(kind, at, g=1.0):
    sig, base = SFX(kind); put(sig, at, base*g)

LIDX = {l['id']: l for l in TL['lines']}
for i, l in enumerate(TL['lines']):
    t0, t1 = l['t0'], l['t1']
    if i and l['scene'] != TL['lines'][i-1]['scene']: cue('whoosh', t0-0.35)
    if 'dong-bang' in l.get('device', []):                 # comic freeze: record scratch, music stops 0.4 s
        cue('scratch', t0-0.3); a, b = int((t0-0.3)*SR), int((t0+0.1)*SR); gain[a:b] = 0
    for it in l.get('onscreen', []):
        ty = it['type']; on = t0+it.get('at', 0)
        if ty == 'section': cue('whoosh', on-0.4)
        elif ty in ('label', 'quiz'): cue('pop', on)
        elif ty == 'countdown':
            s = int(it.get('s', 3)); a, b = int((t1+0.05)*SR), int((t1+0.05+s)*SR); gain[a:b] *= 0.18   # music to about -30 dB
            for k in range(s): cue('tick', t1+0.05+k)
        elif ty == 'quiz_reveal': cue('ding', on)
        elif ty == 'myth' and it.get('stamp'): cue('thud' if it['stamp'] == 'SAI' else 'ding', on+it.get('stamp_at', 0.6))
        elif ty == 'mystery':
            fa = on+it.get('flip_at', 1.2); cue('whoosh', fa); cue('ding', fa+0.25, 0.5)
    for s in l.get('sfx', []): cue(s['type'], t0+s.get('at', 0))

mix = voice+music*gain+fx
mix = mix/max(1.0, np.max(np.abs(mix))/0.95)
os.makedirs('audio', exist_ok=True)
sf.write('audio/mix.wav', np.stack([mix, mix], 1).astype('float32'), SR)
print('audio/mix.wav', round(D, 2), 's, peak', round(float(np.max(np.abs(mix))), 3))
