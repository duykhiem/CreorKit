// Creor Studio: detail parts for cel-shaded product models (PROMPT.md D.6).
// Every helper returns a THREE.Mesh or THREE.Group built from toon.js part(), so the two-tone shading and the
// ink outline stay the same as the rest of the kit. Units: metres, Y up. Positions are given the same way as
// toon.js box(): either bounds (x0, x1, y0, y1, z0, z1) or a centre you set afterwards with .position.
//
// Why these and not plain boxes (research summary in PROMPT.md D.6):
//  - Rounded or bevelled edges catch the light: the two-tone shader turns a 1 to 2 cm bevel into a thin lit or
//    shaded band along every edge, which is what makes a toon product look manufactured instead of a grey block.
//  - Each separate part gets its own ink outline, so panel lines, seams, gaskets, screws and vents drawn as small
//    parts give the "interior line" detail that an inverted-hull outline alone cannot draw.
//  - Pipes with real bend radii, coils with fins and parts with wall thickness read as engineering.
//
// setDetail(0) turns every helper back into the plain box / straight-tube version, for a before/after comparison
// or a quick draft. setDetail(1) is the default.
import * as THREE from 'three';
export {surface,loft,shellArc,span,explode,anchor} from './forms.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, box, tube, lathe, OL, printed, canvas2d, OUTLINE_INK } from './toon.js';

let DETAIL = 1;
export function setDetail(d) { DETAIL = d; }
export const detail = () => DETAIL;
const EMPTY = () => new THREE.Group();

// ---------------------------------------------------------------- basic shapes with soft edges

/** Box with rounded edges between bounds, radius r (metres, clamped to half the smallest side).
 *  Use for cabinets, doors, panels, trims, feet. r ≈ 1 to 3 % of the part's size reads well; 0.004 for thin trims. */
export function rbox(x0, x1, y0, y1, z0, z1, r, color, opts) {
  if (!DETAIL) return box(x0, x1, y0, y1, z0, z1, color, opts);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, rr = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const m = part(new RoundedBoxGeometry(w, h, d, 3, Math.max(rr, 1e-4)), color, opts);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return m;
}

/** Rounded-rectangle outline (centre 0,0) as a THREE.Shape; hole=true winds it the other way for use as a hole. */
export function rrect(w, h, r, hole = false) {
  r = Math.min(r, w / 2, h / 2); const s = hole ? new THREE.Path() : new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Flat shape pushed out `depth` along +Z with a bevel on its front and back edges. `shape` is a THREE.Shape
 *  (holes allowed). Centred on z = 0..depth. For badges, bezels, frames, brackets, fan blades, gears. */
export function extrude(shape, depth, color, opts, bevel = 0.004) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(depth - 2 * bevel, 1e-4), bevelEnabled: DETAIL > 0 && bevel > 0,
    bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 10 });
  g.translate(0, 0, bevel); return part(mergeVertices(g, 1e-5), color, opts);
}

/** Rounded plate w × h, `depth` thick, facing +Z, centred on its back face. */
export const plate = (w, h, depth, r, color, opts) => extrude(rrect(w, h, r), depth, color, opts, Math.min(0.004, depth / 3));

/** Frame: rounded plate with a rounded hole (door frame, display bezel, oven window). */
export function frame(w, h, border, depth, r, color, opts) {
  const s = rrect(w, h, r); s.holes.push(rrect(w - 2 * border, h - 2 * border, Math.max(r - border, 0.002), true));
  return extrude(s, depth, color, opts, Math.min(0.003, depth / 3));
}

// ---------------------------------------------------------------- pipes and wires

/** Polyline with every corner rounded to `bend` metres (real pipes bend, they don't fold). Returns a THREE.CurvePath. */
export function bentPath(points, bend = 0.03) {
  const v = points.map(p => new THREE.Vector3(...p)), path = new THREE.CurvePath();
  let prev = v[0].clone();
  for (let i = 1; i < v.length - 1; i++) {
    const a = v[i - 1], b = v[i], c = v[i + 1];
    const r = Math.min(bend, a.distanceTo(b) / 2, b.distanceTo(c) / 2);
    const p0 = b.clone().add(a.clone().sub(b).setLength(r)), p1 = b.clone().add(c.clone().sub(b).setLength(r));
    if (prev.distanceTo(p0) > 1e-5) path.add(new THREE.LineCurve3(prev, p0));
    path.add(new THREE.QuadraticBezierCurve3(p0, b, p1)); prev = p1;
  }
  path.add(new THREE.LineCurve3(prev, v[v.length - 1]));
  return path;
}

/** Pipe through points with rounded bends. bend = bend radius in metres (about 3 × the pipe radius looks real). */
export function pipe(points, radius, color, opts, bend = radius * 3) {
  if (!DETAIL) return tube(points, radius, color, opts, true);
  const path = bentPath(points, bend), segs = Math.min(600, Math.max(24, Math.round(path.getLength() / 0.006)));
  return part(new THREE.TubeGeometry(path, segs, radius, 12, false), color, opts);
}

/** Even points along a bentPath, for flowPoints() so the dots follow the rounded bends too. */
export function pathPoints(points, bend, step = 0.01) {
  const path = bentPath(points, bend), n = Math.max(2, Math.round(path.getLength() / step));
  return path.getSpacedPoints(n).map(p => [p.x, p.y, p.z]);
}

/** Serpentine (zig-zag coil) in a plane: runs along axis `run` (0=x,1=y,2=z) between a0..a1, steps along axis `step`
 *  from b0 to b1 in n passes, at fixed `at` on the third axis. Returns the corner points; feed them to pipe() with a
 *  bend of half the pass spacing for round U-bends. Condensers, evaporators, floor heating, radiator grids. */
export function serpentine(run, a0, a1, step, b0, b1, n, at) {
  const third = 3 - run - step, pts = [];
  for (let i = 0; i < n; i++) {
    const b = b0 + (b1 - b0) * i / Math.max(n - 1, 1), ends = i % 2 ? [a1, a0] : [a0, a1];
    for (const a of ends) { const p = [0, 0, 0]; p[run] = a; p[step] = b; p[third] = at; pts.push(p); }
  }
  return pts;
}

/** Helix around a straight line from p0 to p1 (capillary wound on a suction line, springs, heater coils). */
export function helix(p0, p1, radius, turns, perTurn = 24) {
  const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1), ax = b.clone().sub(a), L = ax.length(); ax.normalize();
  const u = new THREE.Vector3(1, 0, 0); if (Math.abs(ax.x) > 0.9) u.set(0, 1, 0);
  const v1 = u.clone().cross(ax).normalize(), v2 = ax.clone().cross(v1), n = Math.round(turns * perTurn), out = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, th = k * turns * Math.PI * 2;
    const p = a.clone().addScaledVector(ax, k * L).addScaledVector(v1, Math.cos(th) * radius).addScaledVector(v2, Math.sin(th) * radius);
    out.push([p.x, p.y, p.z]);
  }
  return out;
}

/** Smooth wire or thin tube through many points (no bend rounding needed: use with helix()). */
export function wire(points, radius, color, opts) {
  if (!DETAIL) return EMPTY();
  const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return part(new THREE.TubeGeometry(c, Math.min(900, points.length * 3), radius, 8, false), color, { outline: OL.fine, ...opts });
}

// ---------------------------------------------------------------- repeated details

/** Many copies of one small geometry merged into one mesh (one draw call, one outline): fins, slats, rivets,
 *  rack wires, ribs. place(i) returns {p:[x,y,z], r:[rx,ry,rz], s:[sx,sy,sz]} for copy i. */
export function repeat(geom, n, place, color, opts) {
  if (!DETAIL || n <= 0) return EMPTY();
  const gs = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const base = geom.index ? geom.toNonIndexed() : geom;
  for (let i = 0; i < n; i++) {
    const t = place(i), g = base.clone();
    M.compose(new THREE.Vector3(...t.p), q.setFromEuler(e.set(...(t.r || [0, 0, 0]))), new THREE.Vector3(...(t.s || [1, 1, 1])));
    g.applyMatrix4(M); gs.push(g);
  }
  return part(mergeGeometries(gs), color, opts);
}

/** Row of thin fins (heat-exchanger fins, radiator plates). Fins are thin boxes `w × h × thick`, spaced `gap` along
 *  axis ('x' | 'y' | 'z'), first one centred at `start`. */
export function fins(start, n, gap, axis, w, h, thick, color, opts) {
  const k = { x: 0, y: 1, z: 2 }[axis], size = [w, h, thick];
  const g = new THREE.BoxGeometry(...size);
  return repeat(g, n, i => { const p = [...start]; p[k] += i * gap; return { p }; }, color, { outline: OL.fine, ...opts });
}

/** Vent / grille: n rounded slots in a w × h area facing +Z, slots darker than the panel. Centre at 0,0; slots sit
 *  2 mm proud of z = 0. Put it on a panel face and move it with .position. */
export function vent(w, h, n, color = '#4a4f5c', opts = {}, vertical = false) {
  if (!DETAIL) return EMPTY();
  const gap = (vertical ? w : h) / n, sw = vertical ? gap * 0.55 : w, sh = vertical ? h : gap * 0.55;
  const g = new RoundedBoxGeometry(sw, sh, 0.004, 2, Math.min(sw, sh) * 0.45);
  return repeat(g, n, i => ({ p: vertical ? [-w / 2 + gap * (i + 0.5), 0, 0.002] : [0, -h / 2 + gap * (i + 0.5), 0.002] }),
    color, { outline: OL.fine, ...opts });
}

/** Screw or rivet head facing +Z: a low dome with a cross slot. r ≈ 3 to 5 mm. Returns a Group at 0,0,0. */
export function screw(r = 0.004, color = '#a7b3bf') {
  if (!DETAIL) return EMPTY();
  const g = new THREE.Group();
  const head = lathe([[0, 0], [r, 0], [r, r * 0.25], [r * 0.75, r * 0.6], [0, r * 0.7]], color, { outline: OL.fine }, 16);
  head.rotation.x = Math.PI / 2; g.add(head);
  g.add(box(-r * 0.7, r * 0.7, -r * 0.12, r * 0.12, r * 0.45, r * 0.75, '#4a4f5c', { outline: 0 }));
  g.add(box(-r * 0.12, r * 0.12, -r * 0.7, r * 0.7, r * 0.45, r * 0.75, '#4a4f5c', { outline: 0 }));
  return g;
}

/** Rubber gasket / seal: a soft round tube along a closed rounded rectangle w × h in the XY plane (door seals,
 *  lid seals). Centre 0,0,0. */
export function gasket(w, h, r, thick, color = '#a7b3bf', opts = {}) {
  if (!DETAIL) return EMPTY();
  const s = rrect(w, h, r), pts = s.getSpacedPoints(160).map(p => new THREE.Vector3(p.x, p.y, 0));
  const c = new THREE.CatmullRomCurve3(pts, true);
  return part(new THREE.TubeGeometry(c, 240, thick, 8, true), color, { outline: OL.fine, ...opts });
}

/** Bar handle on two stand-offs, length `len` along Y (rotate the group for horizontal handles), sticking out `out`
 *  towards +Z. Centre at 0,0,0 on the mounting face. */
export function barHandle(len, out = 0.035, r = 0.009, color = '#4a4f5c') {
  const g = new THREE.Group(), y = len / 2;
  if (!DETAIL) { g.add(box(-r, r, -y, y, out - r, out + r, color, { outline: OL.part })); return g; }
  g.add(pipe([[0, -y, 0], [0, -y, out], [0, y, out], [0, y, 0]], r, color, { outline: OL.part }, out * 0.6));
  for (const s of [-1, 1]) { const f = lathe([[0, 0], [r * 1.9, 0], [r * 1.6, 0.006], [0, 0.006]], color, { outline: OL.fine }, 20);
    f.rotation.x = Math.PI / 2; f.position.set(0, s * y, 0); g.add(f); }
  return g;
}

/** Knob facing +Z: chamfered cylinder with grip ridges and a pointer line. r ≈ 1.5 to 3 cm. */
export function knob(r = 0.02, h = 0.018, color = '#e7ecf1', pointer = '#e2504a') {
  const g = new THREE.Group();
  if (!DETAIL) { const c = part(new THREE.CylinderGeometry(r, r, h, 24), color, { outline: OL.part }); c.rotation.x = Math.PI / 2; c.position.z = h / 2; g.add(c); return g; }
  const prof = [[0, 0], [r * 1.12, 0], [r * 1.12, h * 0.18], [r, h * 0.28]];
  for (let i = 0; i <= 12; i++) { const a = i / 12; prof.push([r * (1 - 0.02 * Math.sin(a * Math.PI)), h * (0.28 + 0.6 * a)]); }
  prof.push([r * 0.86, h], [0, h]);
  const body = lathe(prof, color, { outline: OL.part }, 32); body.rotation.x = Math.PI / 2; g.add(body);
  g.add(repeat(new THREE.BoxGeometry(r * 0.12, r * 0.12, h * 0.5), 16, i => { const a = i / 16 * Math.PI * 2;
    return { p: [Math.cos(a) * r, Math.sin(a) * r, h * 0.6], r: [0, 0, a] }; }, color, { outline: 0 }));
  g.add(box(-r * 0.08, r * 0.08, r * 0.15, r * 0.8, h, h + 0.0015, pointer, { outline: 0 }));
  return g;
}

/** Foot / leveller: a short chamfered cylinder, radius r, height h, standing on y = 0. */
export const foot = (r = 0.02, h = 0.03, color = '#4a4f5c') =>
  DETAIL ? lathe([[0, 0], [r * 0.85, 0], [r, h * 0.2], [r, h * 0.8], [r * 0.7, h], [0, h]], color, { outline: OL.part }, 24)
         : part(new THREE.CylinderGeometry(r, r, h, 20).translate(0, h / 2, 0), color, { outline: OL.part });

/** Hinge on a door edge: a rounded leaf plate with a barrel cylinder along Y. Height h. Centre at the barrel. */
export function hinge(h = 0.06, color = '#a7b3bf') {
  const g = new THREE.Group();
  if (!DETAIL) return g;
  const barrel = part(new THREE.CylinderGeometry(0.006, 0.006, h, 16), color, { outline: OL.fine }); g.add(barrel);
  g.add(rbox(-0.03, 0, -h * 0.45, h * 0.45, -0.002, 0.002, 0.002, color, { outline: OL.fine }));
  return g;
}

// ---------------------------------------------------------------- printed things

/** Sticker / printed panel w metres wide with a drawing function draw(ctx, W, H) on a 2D canvas of pxW × pxH.
 *  Rating plates, dials, warning signs, energy-class bars, button legends. Never a real brand or logo (PROMPT.md 8). */
export function sticker(w, aspect, draw, pxW = 512, opts = {}) {
  if (!DETAIL) return EMPTY();
  const W = pxW, H = Math.round(pxW / aspect), cv = canvas2d(W, H), c = cv.getContext('2d');
  draw(c, W, H); return printed(cv, w, opts);
}

/** Generic rating plate with coloured efficiency bars (no brand, no real numbers). */
export const ratingPlate = (w = 0.06) => sticker(w, 0.62, (c, W, H) => {
  c.fillStyle = '#fbfbf8'; c.beginPath(); c.roundRect(3, 3, W - 6, H - 6, 18); c.fill();
  c.lineWidth = 6; c.strokeStyle = OUTLINE_INK; c.stroke();
  const cols = ['#43b97f', '#8fcf6a', '#f5c95a', '#f0955a', '#e2504a'];
  cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(40, 90 + i * 110, 200 + i * 60, 80); });
  c.fillStyle = '#4b5263'; c.fillRect(40, 30, W - 80, 30);
}, 512);

// ---------------------------------------------------------------- walls with thickness (cutaway)

/** One wall slab made of three layers along its thin axis: outer skin, insulation core, inner liner.
 *  When the slab is cut open (or made see-through) its edge shows the layers, the classic cutaway look.
 *  axis = 'x' | 'y' | 'z' is the thin direction; outerSign = +1 if the outer skin is on the + side.
 *  Returns a Group with userData.layers = [skin, core, liner] so each can fade on its own. */
export function layeredWall(x0, x1, y0, y1, z0, z1, axis, outerSign, { skin, core, liner, skinT = 0.004, linerT = 0.003, r = 0.004 }) {
  const g = new THREE.Group(), b = [[x0, x1], [y0, y1], [z0, z1]], k = { x: 0, y: 1, z: 2 }[axis], [a0, a1] = b[k];
  const cut = (lo, hi) => { const bb = b.map(p => [...p]); bb[k] = [lo, hi]; return bb; };
  const outerLo = outerSign > 0 ? a1 - skinT : a0, innerLo = outerSign > 0 ? a0 : a1 - linerT;
  const sk = cut(outerLo, outerLo + skinT), ln = cut(innerLo, innerLo + linerT);
  const co = outerSign > 0 ? cut(a0 + linerT, a1 - skinT) : cut(a0 + skinT, a1 - linerT);
  const mk = (bb, col, o) => rbox(bb[0][0], bb[0][1], bb[1][0], bb[1][1], bb[2][0], bb[2][1], r, col, o);
  const layers = [mk(sk, skin, { outline: OL.part }), mk(co, core, { outline: OL.fine }), mk(ln, liner, { outline: OL.fine })];
  layers.forEach(m => g.add(m)); g.userData.layers = layers;
  return g;
}

/** Fade a whole group (every part() mesh inside, outlines included) to alpha a. */
export function fade(obj, a) {
  obj.traverse(o => { if (o.userData && o.userData.setAlpha && o.material && o.material.uniforms) o.userData.setAlpha(a); });
}

// ---------------------------------------------------------------- contact shadow (PROMPT.md 5.2)
// A soft dark patch printed flat under an object where it meets the floor or a counter, so it sits on the surface
// instead of floating. It is a texture on one quad, not a shadow map: no extra render pass, close to zero cost.
// w, d = footprint in metres (x, z); r = corner radius (r = w / 2 for a round foot); soft = blur width beyond the
// footprint. Put it at the surface height: contactShadow(0.6, 0.63).position.set(cx, 0.001, cz).
const SHADOW_TINT = '#3b405a';
export function contactShadow(w, d, { r = 0.02, soft = 0.06, strength = 0.32 } = {}) {
  if (!DETAIL) return new THREE.Group();
  const W = w + 2 * soft, D = d + 2 * soft, px = 256, ph = Math.max(16, Math.round(px * D / W));
  const cv = canvas2d(px, ph), c = cv.getContext('2d'), img = c.createImageData(px, ph);
  const hw = w / 2, hd = d / 2, rr = Math.min(r, hw, hd);
  for (let j = 0; j < ph; j++) for (let i = 0; i < px; i++) {
    const x = ((i + 0.5) / px - 0.5) * W, z = ((j + 0.5) / ph - 0.5) * D;
    const qx = Math.abs(x) - (hw - rr), qz = Math.abs(z) - (hd - rr);
    const sd = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - rr;   // <0 inside
    let t = Math.min(1, Math.max(0, (sd + soft * 0.35) / (soft * 1.35))); t = t * t * (3 - 2 * t);
    const k = (j * px + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.round(255 * (1 - t)); img.data[k + 3] = 255;   // alphaMap reads green
  }
  c.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({
    color: SHADOW_TINT, alphaMap: tex, transparent: true, opacity: strength, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = -1; m.userData.isShadow = true;
  return m;
}
