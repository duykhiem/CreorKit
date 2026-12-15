// Creor Studio — on-screen text drawn with Canvas 2D in the same page, on top of the Three.js frame.
// Spec: PROMPT.md part 6. Main entry: drawOnscreen(ctx, t, TL, project, anchors, cut).
// Reads everything from timeline.json (built from script.json): title, lines[].onscreen, lines[].syl, end_note.
export const W = 1080, H = 1920;
export const INK = '#2a2c36', WHITE = '#ffffff', GREY = '#b8bec7';
export const YELLOW = '#ffd34d', BLUE = '#3d7fe0', RED = '#e2504a', GREEN = '#43b97f';
const FONT = s => `800 ${s}px "Be Vietnam Pro"`, FONT_SMALL = s => `600 ${s}px "Be Vietnam Pro"`;

// ---------------------------------------------------------------- easing
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const ease = (t, a, b) => (b > a ? ss((t - a) / (b - a)) : t >= b ? 1 : 0);
export const lerp = (a, b, k) => a + (b - a) * k;
export const win = (t, a, b, fi = 0.25, fo = 0.25) => (t < a || t > b ? 0 : Math.min(ease(t, a, a + fi), 1 - ease(t, b - fo, b)));
export function pop(t, a, d = 0.35) {           // scale 0 -> overshoot 18 % -> 1
  const k = clamp((t - a) / d);
  if (k <= 0) return 0;
  return k < 1 ? 1 + 0.18 * Math.sin(k * Math.PI) * (1 - k) : 1;
}

// ---------------------------------------------------------------- primitives
const tw = (c, s) => c.measureText(s).width;
function rrect(c, x, y, w, h, r) {
  r = Math.min(r, h / 2, w / 2); c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function pill(c, x, y, w, h, fill, r = null, lw = 3.5) {
  rrect(c, x, y, w, h, r === null ? h / 2 : r); c.fillStyle = fill; c.fill();
  c.strokeStyle = INK; c.lineWidth = lw; c.stroke();
}
function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); }
function outlined(c, s, x, y, fill, sw = 12) {
  c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = sw; c.strokeText(s, x, y); c.fillStyle = fill; c.fillText(s, x, y);
}
function group(c, a, fn) { if (a <= 0) return; c.save(); c.globalAlpha = a; fn(); c.restore(); }

// ---------------------------------------------------------------- elements
export function title(c, t, text, tEnd) {
  // 'Dòng 1 | dòng 2 có [từ khoá]'. Visible from frame 0 (no fade-in), held to tEnd.
  const a = t < tEnd - 0.4 ? 1 : win(t, -1, tEnd, 0.01, 0.4);
  const [l1 = '', l2 = ''] = text.split('|').map(s => s.trim());
  const i0 = l2.indexOf('['), i1 = l2.indexOf(']');
  const pre = i0 >= 0 ? l2.slice(0, i0) : l2, key = i0 >= 0 ? l2.slice(i0 + 1, i1) : '', post = i1 >= 0 ? l2.slice(i1 + 1) : '';
  group(c, a, () => {
    c.font = FONT(76); outlined(c, l1, W / 2 - tw(c, l1) / 2, 230, WHITE, 14);
    const wa = tw(c, pre), wk = tw(c, key), wp = tw(c, post); const x = W / 2 - (wa + wk + wp) / 2;
    if (pre) outlined(c, pre, x, 330, WHITE, 14);
    if (key) {
      rrect(c, x + wa - 14, 262, wk + 28, 92, 16);   // full from frame 0 (the first frame is the thumbnail)
      c.fillStyle = YELLOW; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
      c.fillStyle = INK; c.fillText(key, x + wa, 330);
    }
    if (post) outlined(c, post, x + wa + wk, 330, WHITE, 14);
  });
}

export function captions(c, t, lines) {
  // Karaoke: 1-3 syllables at a time, break at punctuation; spoken = white, upcoming = grey.
  let cur = null;
  for (const l of lines) if (l.t0 - 0.05 <= t && t <= l.t1 + 0.25) cur = l;
  if (!cur?.syl?.length) return;
  const syl = cur.syl, chunks = []; let ch = [];
  syl.forEach((s, i) => { ch.push(i); if (ch.length === 3 || ',.?!:;'.includes(s.w.slice(-1))) { chunks.push(ch); ch = []; } });
  if (ch.length) chunks.push(ch);
  let idx = 0; chunks.forEach((chn, j) => { if (t >= syl[chn[0]].t0 - 0.02) idx = j; });
  const chn = chunks[idx], words = chn.map(i => syl[i].w.replace(/[,.?!:;"“”]/g, ''));
  c.font = FONT(92); const space = 26, ws = words.map(w => tw(c, w)), tot = ws.reduce((a, b) => a + b, 0) + space * (ws.length - 1);
  let x = W / 2 - tot / 2; const y = 640, k = Math.min(1, pop(t, syl[chn[0]].t0, 0.18)), s = lerp(0.9, 1, k);
  c.save(); c.translate(W / 2, y - 30); c.scale(s, s); c.translate(-W / 2, -(y - 30));
  words.forEach((w, n) => { outlined(c, w, x, y, t >= syl[chn[n]].t0 - 0.02 ? WHITE : GREY, 16); x += ws[n] + space; });
  c.restore();
}

export function label(c, t, on, off, text, ax, ay, lx, ly) {
  const a = win(t, on, off, 0.2, 0.3); if (a <= 0) return;
  c.font = FONT(30); const w = tw(c, text), pw = w + 48, ph = 54, k = pop(t, on);
  group(c, a, () => {
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(lx, ly); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    circle(c, ax, ay, 8); c.fillStyle = WHITE; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    c.translate(lx, ly); c.scale(k, k); pill(c, -pw / 2, -ph / 2, pw, ph, WHITE);
    c.fillStyle = INK; c.fillText(text, -w / 2, 11);
  });
}

export function tag(c, t, on, off, text) {         // section tag '1 · TÊN PHẦN'
  const a = win(t, on, off, 0.3, 0.3); if (a <= 0) return;
  c.font = FONT(32); const w = tw(c, text), pw = w + 86, ph = 62, x = 56 - (1 - ss(a)) * 60, y = 220;
  group(c, a, () => {
    pill(c, x, y, pw, ph, BLUE); circle(c, x + 32, y + ph / 2, 9); c.fillStyle = WHITE; c.fill();
    c.fillText(text, x + 56, y + ph / 2 + 11);
  });
}

export function badge(c, t, on, off, text, x, y, size = 46, col = INK, txt = WHITE) {   // number / idea box
  const a = win(t, on, off, 0.2, 0.3); if (a <= 0) return;
  const k = pop(t, on); c.font = FONT(size); const w = tw(c, text), pw = w + 50, ph = size * 1.6;
  group(c, a, () => {
    c.translate(x, y); c.scale(k, k); pill(c, -pw / 2, -ph / 2, pw, ph, col, 18);
    c.fillStyle = txt; c.fillText(text, -w / 2, size * 0.36);
  });
}

export function quiz(c, t, on, off, options, answer = null, tReveal = null) {
  const a = win(t, on, off, 0.2, 0.3); if (a <= 0) return;
  const y0 = 760, ph = 84, gap = 24;
  options.forEach((opt, i) => {
    const k = ease(t, on + 0.15 * i, on + 0.15 * i + 0.3); if (k <= 0) return;
    const letter = opt[0], body = opt.length > 2 && '.)'.includes(opt[1]) ? opt.slice(2).trim() : opt;
    const rev = tReveal !== null && t >= tReveal, right = rev && answer && letter === answer;
    const oa = a * k * (rev && !right ? 0.4 : 1), sc = right ? 1.06 : 1;
    c.font = FONT(40); const w = tw(c, body), pw = Math.min(880, w + 150), y = y0 + i * (ph + gap);
    group(c, oa, () => {
      c.translate(W / 2 - (1 - k) * 80, y + ph / 2); c.scale(sc, sc);
      pill(c, -pw / 2, -ph / 2, pw, ph, right ? GREEN : WHITE);
      circle(c, -pw / 2 + 52, 0, 30); c.fillStyle = BLUE; c.fill();
      c.font = FONT(34); c.fillStyle = WHITE; c.fillText(letter, -pw / 2 + 52 - tw(c, letter) / 2, 12);
      c.font = FONT(40); c.fillStyle = right ? WHITE : INK; c.fillText(body, -pw / 2 + 100, 14);
    });
  });
}

export function countdown(c, t, on, s = 3) {        // ring at (960,250), 3-2-1
  if (!(on <= t && t < on + s)) return;
  const n = s - Math.floor(t - on), f = (t - on) % 1, x = 960, y = 250, r = 46;
  c.save(); circle(c, x, y, r); c.fillStyle = INK; c.fill();
  c.beginPath(); c.arc(x, y, r - 4, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * f); c.strokeStyle = YELLOW; c.lineWidth = 8; c.stroke();
  c.font = FONT(52); const str = String(n); outlined(c, str, x - tw(c, str) / 2, y + 19, WHITE, 8); c.restore();
}

export function myth(c, t, on, off, text, stamp = null, tStamp = null) {   // myth card + tilted SAI/ĐÚNG stamp
  const a = win(t, on, off, 0.2, 0.3); if (a <= 0) return;
  c.font = FONT(38); const w = tw(c, text), pw = Math.min(980, w + 80), ph = 96, x = W / 2 - pw / 2, y = 1500;
  const ts = tStamp === null ? on + 0.6 : tStamp;
  group(c, a, () => {
    pill(c, x, y, pw, ph, WHITE, 18); c.fillStyle = INK; c.fillText(text, W / 2 - w / 2, y + ph / 2 + 14);
    if (stamp && t >= ts) {
      const k = lerp(1.3, 1, ease(t, ts, ts + 0.25)); c.font = FONT(64); const sw = tw(c, stamp);
      c.translate(x + pw - 30, y - 30); c.rotate(-8 * Math.PI / 180); c.scale(k, k);   // on the card's top-right corner, not over the text
      pill(c, -sw / 2 - 28, -50, sw + 56, 100, stamp === 'SAI' ? RED : GREEN, 12, 5);
      c.fillStyle = WHITE; c.fillText(stamp, -sw / 2, 23);
    }
  });
}

export function mystery(c, t, on, off, text, x, y, tFlip) {   // yellow '?' box that flips into the number
  const a = win(t, on, off, 0.2, 0.3); if (a <= 0) return;
  const k = clamp((t - tFlip) / 0.3), sx = Math.abs(Math.cos(k * Math.PI)), show = k >= 0.5 ? text : '?';
  const size = show === '?' ? 60 : 46; c.font = FONT(size); const w = tw(c, show), pw = Math.max(w + 50, 110), ph = size * 1.6;
  group(c, a, () => {
    c.translate(x, y); c.scale(Math.max(sx, 0.02), pop(t, on) || 0.001); pill(c, -pw / 2, -ph / 2, pw, ph, YELLOW, 18);
    c.fillStyle = INK; c.fillText(show, -w / 2, size * 0.36);
  });
}

export function watermark(c, text) {                // channel name, PROMPT.md 5.8: fixed, faint, centred
  if (!text) return;
  c.save(); c.font = FONT_SMALL(44); c.globalAlpha = 0.6;
  c.shadowColor = 'rgba(0,0,0,0.4)'; c.shadowBlur = 6; c.shadowOffsetY = 1;
  c.fillStyle = WHITE; c.fillText(text, W / 2 - tw(c, text) / 2, 1640); c.restore();
}

export function endNote(c, t, on, tEnd, text) {     // dark band y 1740-1920, two lines; '|' splits lines
  const a = win(t, on, tEnd, 0.5, 0.01); if (a <= 0) return;
  c.save(); c.fillStyle = `rgba(31,33,43,${0.6 * a})`; c.fillRect(0, 1740, W, 180); c.font = FONT_SMALL(30);
  let rows;
  if (text.includes('|')) rows = text.split('|').map(s => s.trim()).slice(0, 2);
  else { rows = []; let cur = ''; for (const w of text.split(/\s+/)) { const tr = (cur + ' ' + w).trim(); if (tw(c, tr) > W - 80 && cur) { rows.push(cur); cur = w; } else cur = tr; } rows = rows.concat([cur]).slice(0, 2); }
  c.globalAlpha = a; c.fillStyle = WHITE; rows.forEach((ln, i) => c.fillText(ln, W / 2 - tw(c, ln) / 2, 1810 + i * 46)); c.restore();
}

export function fadeOut(c, t, dur) {                 // only at the end; the start has no fade
  const fo = ease(t, dur - 0.5, dur);
  if (fo > 0) { c.save(); c.fillStyle = `rgba(0,0,0,${fo})`; c.fillRect(0, 0, W, H); c.restore(); }
}

// ---------------------------------------------------------------- script-driven
// Optional keys per onscreen item: at, until, anchor | x,y, off [dx,dy], style, stamp_at, flip_at (PROMPT.md 10.2).
export function drawOnscreen(c, t, TL, project, anchors, cut = 0) {
  const lines = TL.lines, LID = Object.fromEntries(lines.map(l => [l.id, l])), dur = TL.duration;
  c.textBaseline = 'alphabetic';
  const endOf = (l, it) => { const u = LID[it.until] || l; return u.t1 + (u.hold || 0) + 0.3; };
  const at = (it, dflt) => {
    if ('x' in it) return [it.x, it.y];
    const p = it.anchor && Object.hasOwn(anchors, it.anchor) && anchors[it.anchor];
    return p ? project(typeof p === 'function' ? p() : p) : dflt;
  };
  let reveal = null;
  for (const l of lines) for (const it of l.onscreen || []) if (it.type === 'quiz_reveal') reveal = { t: l.t0 + (it.at || 0), line: l };
  watermark(c, (TL.channel || '').trim());                    // under every other overlay
  let nLabels = 0;
  for (const l of lines) for (const it of l.onscreen || []) {
    const on = l.t0 + (it.at || 0), off = endOf(l, it);
    switch (it.type) {
      case 'title': { const s2 = lines[1] || l; title(c, t, TL.title || '', s2.t1 + (s2.hold || 0) + 0.2); break; }
      case 'section': tag(c, t, on - 0.4, off + 0.2, it.text); break;
      case 'label': {
        if (nLabels >= 2 || win(t, on, off) <= 0) break;            // at most 2 labels at once
        const [ax, ay] = at(it, [W / 2, 1200]), [dx, dy] = it.off || [160, -280];
        c.font = FONT(30); const pw = tw(c, it.text) + 48;
        const lx = Math.min(Math.max(ax + dx, pw / 2 + 36), W - pw / 2 - 36), ly = Math.min(Math.max(ay + dy, 770), 1660);
        label(c, t, on, off, it.text, ax, ay, lx, ly); nLabels++; break;
      }
      case 'number': {
        const [x, y0] = at(it, [W / 2, 1600]), y = Math.min(Math.max(y0 - 120, 760), 1680), yel = (it.style || 'yellow') === 'yellow';
        badge(c, t, on, off, it.text, x, y, 46, yel ? YELLOW : INK, yel ? INK : WHITE); break;
      }
      case 'idea': case 'note': badge(c, t, on, off, it.text, W / 2, 1760, 40); break;
      case 'quiz': quiz(c, t, on, reveal ? reveal.line.t1 + 0.6 : off + 3, it.options, it.answer || null, reveal ? reveal.t : null); break;
      case 'countdown': countdown(c, t, l.t1 + 0.05, +(it.s || 3)); break;
      case 'myth': myth(c, t, on, off, it.text, it.stamp || null, on + (it.stamp_at ?? 0.6)); break;
      case 'mystery': { const [x, y0] = at(it, [W / 2, 1500]); mystery(c, t, on, off, it.text, x, Math.min(Math.max(y0 - 120, 760), 1680), on + (it.flip_at ?? 1.2)); break; }
    }
  }
  const last = lines[lines.length - 1]; endNote(c, t, last.t1 + 0.6, dur, TL.end_note || '');
  captions(c, t, lines);
  fadeOut(c, t, dur);
}
