// Creor Studio — camera per line (spec: PROMPT.md 5.7). One preset per line from its "shot" field
// (or a default by beat); hard cut when the preset changes, slow push + slight orbit while it stays.
// The last line returns to the first frame's exact framing so the reel loops seamlessly.
const ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export const DEFAULT_BY_BEAT = { 'moc-cau': 'wide', 'dat-cuoc': 'wide', 'kham-pha': 'medium', 'bo-doi': 'medium', 'cau-do': 'medium', 'ket-noi-vong': 'wide' };

export function shotList(lines) {
  return lines.map((l, i) => (i === lines.length - 1 ? 'wide' : l.shot || DEFAULT_BY_BEAT[l.beat] || ['close', 'medium', 'low'][i % 3]));
}

/** shots: name -> { eye: [x,y,z], target: [x,y,z], fov } (vertical field of view, 32° close to 42° wide) */
export function cameraAt(t, TL, shots, SHOT = shotList(TL.lines)) {
  const L = TL.lines, n = L.length;
  let i = 0; L.forEach((l, j) => { if (l.t0 - 0.3 <= t) i = j; });
  let a = i; while (a > 0 && SHOT[a - 1] === SHOT[i]) a--;
  let b = i; while (b < n - 1 && SHOT[b + 1] === SHOT[i]) b++;
  const ts = a === 0 ? 0 : L[a].t0 - 0.3, te = b === n - 1 ? TL.duration : L[b + 1].t0 - 0.3;
  const k = i === n - 1 ? 0 : ss((t - ts) / Math.max(te - ts, 1e-3));
  const s = shots[SHOT[i]] || shots.wide, g = s.target;
  let v = [s.eye[0] - g[0], s.eye[1] - g[1], s.eye[2] - g[2]];
  const ang = 0.06 * k, c = Math.cos(ang), sn = Math.sin(ang), push = 1 - 0.08 * k;
  v = [(c * v[0] + sn * v[2]) * push, v[1] * push, (-sn * v[0] + c * v[2]) * push];
  return { eye: [g[0] + v[0], g[1] + v[1], g[2] + v[2]], target: g, fov: s.fov };
}
