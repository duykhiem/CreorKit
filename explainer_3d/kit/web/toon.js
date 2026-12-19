// Creor Studio — cel-shaded material + ink outline for Three.js (spec: PROMPT.md 5.2 and 5.3).
// Studio uses the two-tone key with a sky fill and a material-dependent highlight.
// Classic retains the original two-tone response.
// Outline = inverted hull: a back-face copy pushed out along a welded normal by a fixed number of SCREEN pixels.
// Colours are raw sRGB hex values: render.mjs (and web/main.js) turn colour management off and outputs without conversion,
// so surface colours and texture samples share the same space.
import * as THREE from 'three';

export const VIEWPORT = new THREE.Vector2(1080, 1920);   // drawing-buffer size, used by the outline width
export const LIGHT = new THREE.Vector3(-0.55, 0.85, 0.65); // direction TO the light, world space (Y up)
export const OUTLINE_INK = '#292b36';
export const OL = { body: 2.6, part: 2.2, fine: 1.3 };     // × 1.35 = 3.5 px, 3.0 px, 1.8 px
// Shared across all draw calls, including old scenes. Set before building a scene.
const relief = { value: 1 };
export function setLook(name = 'studio') {
  if (!['classic', 'studio'].includes(name)) throw new Error('look must be studio or classic');
  relief.value = name === 'classic' ? 0 : 1;
}
// highlight strength, gloss exponent, environment reflection, grazing sheen
export const finishes = {
  satin: [0.14, 38, 0.06, 0.12], metal: [0.45, 90, 0.66, 0.26],
  enamel: [0.32, 100, 0.17, 0.19], rubber: [0.042, 14, 0, 0.07],
  fabric: [0.03, 9, 0, 0.27], glass: [0.58, 165, 0.26, 0.55],
  matte: [0.025, 8, 0, 0.04]
};
// 2D canvas maker for text textures (nameplate). The browser page uses <canvas>; the Node renderer
// (render.mjs) swaps in @napi-rs/canvas with setCanvasFactory, so the same scene code runs in both.
let makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function setCanvasFactory(f) { makeCanvas = f; }
export function hx(s) {
  s = s.replace('#', '');
  return new THREE.Vector3(parseInt(s.slice(0, 2), 16) / 255, parseInt(s.slice(2, 4), 16) / 255, parseInt(s.slice(4, 6), 16) / 255);
}

const VS = /* glsl */`
uniform mat3 nmW;
varying vec3 v_w; varying vec3 v_n; varying vec3 v_l;
void main(){
  mat4 m = modelMatrix; vec3 n;
#ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix; n = normalize(mat3(m) * normal);
#else
  n = normalize(nmW * normal);
#endif
  vec4 w = m * vec4(position, 1.0); v_w = w.xyz; v_n = n; v_l = position;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FS = /* glsl */`
uniform float relief;
uniform vec4 finish;
uniform vec3 perforation;
#ifdef ALBEDO
uniform sampler2D albedo;
varying vec2 coord;
#endif
uniform vec3 col; uniform float alpha; uniform vec3 L; uniform int mat; uniform vec3 emis;
varying vec3 v_w; varying vec3 v_n; varying vec3 v_l;
float gridline(vec2 p, float s, float w){ vec2 g = abs(fract(p/s-0.5)-0.5)*s; float d = min(g.x,g.y); return 1.0-smoothstep(w*0.5, w, d); }
void main(){
  vec3 n = normalize(v_n); if(!gl_FrontFacing) n = -n;
  float lit = smoothstep(0.02, 0.10, dot(n, normalize(L)));
  vec3 base = col;
#ifdef ALBEDO
  base *= texture2D(albedo, coord).rgb;
#endif
  // Regular through-holes on a local Y cylinder. Use the same mask on the inside.
  if(perforation.x>0.0){
    vec2 uv=vec2(atan(v_l.z,v_l.x)*perforation.x/6.2831853,v_l.y/perforation.y);
    uv.x+=0.5*mod(floor(uv.y),2.0);
    float d=length(fract(uv)-0.5)-perforation.z;
    if(d<0.0) discard;
    base*=0.72+0.28*smoothstep(0.0,0.08,d);
  }
  if(mat==1){ base = mix(base, base*0.86, gridline(v_w.xy, 0.15, 0.006)); }                       // wall tiles 15 cm
  if(mat==2){ vec2 q = vec2(atan(v_l.z, v_l.x)*3.0, v_l.y*9.0); vec2 g = abs(fract(q)-0.5);
              base = mix(base*0.78, base, smoothstep(0.28,0.34,max(g.x,g.y))); }                   // mesh / filter holes
  if(mat==3){ base = mix(base, base*0.9, gridline(vec2(v_w.x*0.5, v_w.z), 0.18, 0.004)); }        // floor planks
  if(mat==4){ base = mix(base, base*0.92, gridline(vec2(v_w.x, v_w.y*3.0), 0.16, 0.004)); }       // stripes
  vec3 c = mix(base*vec3(0.80,0.81,0.88), base, lit);
  c *= 0.96 + 0.06*max(n.y, 0.0);
  if(relief>0.0){
    vec3 v = normalize(cameraPosition-v_w), l=normalize(L);
    float key=dot(n,l), edge=pow(1.0-clamp(dot(n,v),0.0,1.0),3.0);
    vec3 r=reflect(-v,n);
    // Broad softbox and narrower strip reflected by turned, bevelled surfaces.
    float strip=smoothstep(.87,.965, dot(r,normalize(vec3(.85,.35,-.38))));
    float env=.75+.29*r.y+.23*smoothstep(.07,.13,r.y)+.37*strip
              -.25*smoothstep(.18,.24,r.y)*(1.-smoothstep(.33,.41,r.y));
    vec3 fill=mix(vec3(.56,.62,.73),vec3(.92,.965,1.),.5+.5*n.y);
    vec3 diffuse=base*(fill*.78+.23*lit+.14*max(0.,key));
    float gloss=pow(max(dot(n,normalize(l+v)),0.),finish.y);
    c=mix(diffuse,base*env,finish.z)+finish.x*(gloss+.46*strip)
      +finish.w*edge*vec3(.75,.87,1.);
  }
  gl_FragColor = vec4(c + emis, alpha);
}`;
const OVS = /* glsl */`
uniform float width; uniform vec2 vp; uniform mat3 nmW;
attribute vec3 onrm;
void main(){
  mat4 m = modelMatrix; vec3 wn;
#ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix; wn = normalize(mat3(m) * onrm);
#else
  wn = normalize(nmW * onrm);
#endif
  vec4 c = projectionMatrix * viewMatrix * (m * vec4(position, 1.0));
  vec4 cn = projectionMatrix * viewMatrix * vec4(wn, 0.0);
  vec2 d = cn.xy; float l = length(d); if(l > 1e-6) d /= l;
  c.xy += d * width * 2.0 / vp * c.w;
  gl_Position = c;
}`;
const OFS = /* glsl */`uniform vec4 ink; void main(){ gl_FragColor = ink; }`;

// Outline normals: average every normal that meets at the same point, so hard edges (box corners) open
// into a closed shell instead of splitting apart.
export function withOutlineNormals(g) {
  if (g.getAttribute('onrm')) return g;
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), acc = new Map();
  const key = i => `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`;
  for (let i = 0; i < p.count; i++) {
    const k = key(i), a = acc.get(k) || [0, 0, 0];
    a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); acc.set(k, a);
  }
  const o = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1;
    o[3 * i] = a[0] / l; o[3 * i + 1] = a[1] / l; o[3 * i + 2] = a[2] / l;
  }
  g.setAttribute('onrm', new THREE.BufferAttribute(o, 3));
  return g;
}

function toonMaterial(color, alpha, mat, emis, finish='satin', holes, map) {
  if (!Object.hasOwn(finishes,finish)) throw new Error('Unknown finish: '+finish);
  const u = { col: { value: hx(color) }, alpha: { value: alpha }, L: { value: LIGHT.clone() }, mat: { value: mat },
              relief, finish: {value:new THREE.Vector4(...finishes[finish])},
              perforation: {value:new THREE.Vector3(...(holes || [0,1,0]))},
              emis: { value: new THREE.Vector3(...emis) }, nmW: { value: new THREE.Matrix3() } };
  if (map) u.albedo = {value:map};
  const vertexShader=map ? 'varying vec2 coord;\n'+VS.replace('void main(){','void main(){ coord=uv;') : VS;
  return new THREE.ShaderMaterial({ uniforms: u, vertexShader, defines:map?{ALBEDO:1}:{}, fragmentShader: FS, side: THREE.DoubleSide,
                                    transparent: alpha < 1, depthWrite: alpha >= 1 });
}
function outlineMaterial(width, ink) {
  const c = hx(ink);
  const u = { width: { value: width * 1.35 }, vp: { value: VIEWPORT }, nmW: { value: new THREE.Matrix3() },
              ink: { value: new THREE.Vector4(c.x, c.y, c.z, 1) } };
  return new THREE.ShaderMaterial({ uniforms: u, vertexShader: OVS, fragmentShader: OFS, side: THREE.BackSide });
}
const keepNormalMatrix = obj => { obj.onBeforeRender = () => obj.material.uniforms.nmW.value.getNormalMatrix(obj.matrixWorld); };

/** One part: a cel-shaded mesh with its ink outline as a child.
 *  opts: outline (OL.body / OL.part / OL.fine / 0), alpha, mat (0 plain, 1 tiles, 2 mesh, 3 planks, 4 stripes), emis [r,g,b], ink */
export function part(geom, color, { outline = OL.part, alpha = 1, mat = 0, emis = [0, 0, 0], ink = OUTLINE_INK,
  finish = mat===1 || mat===3 ? 'matte' : 'satin', holes, map } = {}) {
  if (holes) outline = 0; // an inverted hull would cover the perforations
  if (outline > 0) withOutlineNormals(geom);
  else if (!geom.getAttribute('normal')) geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, toonMaterial(color, alpha, mat, emis, finish, holes, map)); keepNormalMatrix(mesh);
  if (outline > 0) { const o = new THREE.Mesh(geom, outlineMaterial(outline, ink)); keepNormalMatrix(o); mesh.add(o); mesh.userData.outline = o; }
  mesh.userData.setAlpha = a => setAlpha(mesh, a);
  mesh.userData.baseAlpha = alpha;
  mesh.userData.finish = finish;
  mesh.userData.setEmis = e => mesh.material.uniforms.emis.value.set(...e);
  if (alpha < 1 && relief.value) setAlpha(mesh,alpha);
  return mesh;
}
export function setAlpha(mesh, a) {
  const m = mesh.material; m.uniforms.alpha.value = a; m.transparent = a < 1; m.depthWrite = a >= 1; mesh.visible = a > 0.005;
  const o = mesh.userData.outline;
  if (o) { const om = o.material; om.uniforms.ink.value.w = a >= 1 ? 1 : Math.min(1, a * 2.2); om.transparent = a < 1; om.depthWrite = a >= 1; }
  // See-through parts: the inverted hull is a dark back-face shell as big as the part, so behind a transparent
  // front it would tint the whole inside grey (and every nested faded part would add another layer). The faded
  // front marks the stencil and its hull is drawn only outside every faded front: only the rim of the glass shows.
  const faded = a < 1;
  m.stencilWrite = faded; m.stencilRef = 1; m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp;
  if (o) { const om = o.material; om.stencilWrite = faded; om.stencilRef = 1; om.stencilFunc = THREE.NotEqualStencilFunc;
           om.stencilZPass = THREE.KeepStencilOp; o.renderOrder = faded ? 2 : 0; }
}

/** Axis-aligned box from (x0,y0,z0) to (x1,y1,z1), metres. */
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
export function box(x0, x1, y0, y1, z0, z1, color, opts) {
  const m = part(UNIT_BOX, color, opts);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.scale.set(x1 - x0, y1 - y0, z1 - z0); return m;
}
/** Round object turned around Y: profile = [[radius, height], ...] from bottom to top. */
export function lathe(profile, color, opts, segments = 40) {
  return part(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), segments), color, opts);
}
/** Pipe / hose / cable through points. sharp=true keeps straight segments with corners. */
export function tube(points, radius, color, opts, sharp = false) {
  const v = points.map(p => new THREE.Vector3(...p));
  let curve;
  if (sharp) { curve = new THREE.CurvePath(); for (let i = 0; i < v.length - 1; i++) curve.add(new THREE.LineCurve3(v[i], v[i + 1])); }
  else curve = new THREE.CatmullRomCurve3(v);
  return part(new THREE.TubeGeometry(curve, Math.max(16, points.length * 12), radius, 14, false), color, opts);
}

/** Channel name printed on a surface, like a maker's logo (PROMPT.md 5.8).
 *  A flat plane of `width` metres facing +Z, shaded with the same two tones as the part under it, so it
 *  sits in light or shadow like real print. Place it 1.5 mm in front of the surface and rotate it to the face.
 *  opts: surface (hex of the face it sits on: the ink becomes a shade of it), ink (explicit text colour),
 *  prefix (e.g. '© '), weight (default 700), alpha (default 0.7: a little faint), maxHeight (metres, default 0.045).
 *  No backing plate: `plate` is ignored. Needs the font loaded first (main.js does). */
const NFS = /* glsl */`
uniform sampler2D map; uniform float alpha; uniform vec3 L;
varying vec3 v_w; varying vec3 v_n; varying vec3 v_l; varying vec2 v_uv;
void main(){
  vec4 t = texture2D(map, v_uv); if(t.a < 0.02) discard;
  vec3 n = normalize(v_n); if(!gl_FrontFacing) n = -n;
  float lit = smoothstep(0.02, 0.10, dot(n, normalize(L)));
  vec3 c = mix(t.rgb*vec3(0.80,0.81,0.88), t.rgb, lit) * (0.96 + 0.06*max(n.y, 0.0));
  gl_FragColor = vec4(c, t.a*alpha);
}`;
const NVS = VS.replace('varying vec3 v_l;', 'varying vec3 v_l; varying vec2 v_uv;').replace('v_l = position;', 'v_l = position; v_uv = uv;');
export function nameplate(text, width, { surface = null, ink = null, plate = null, prefix = '', weight = 700, alpha = 0.7, maxHeight = 0.045 } = {}) {
  // Channel name printed straight on a surface like a maker's mark (PROMPT.md 5.8): no backing plate,
  // small, partly transparent, toned to the surface. `surface` = hex of the face it sits on; the ink is then a
  // darker (light face) or lighter (dark face) shade of it. `plate` is no longer drawn (it read as a black box).
  if (plate && !nameplate.warned) { nameplate.warned = true; console.warn('nameplate: "plate" is ignored (PROMPT.md 5.8: no backing plate)'); }
  if (!ink) {
    if (surface) {
      const v = hx(surface), lum = 0.2126 * v.x + 0.7152 * v.y + 0.0722 * v.z;
      const k = lum > 0.5 ? 0.55 : 1.0, mix = lum > 0.5 ? 0 : 0.55;           // light face: darker shade; dark face: towards white
      const c = [v.x, v.y, v.z].map(x => Math.round(255 * Math.min(1, x * k + (1 - x * k) * mix)));
      ink = '#' + c.map(x => x.toString(16).padStart(2, '0')).join('');
    } else ink = '#3b3f4d';
  }
  const label = (prefix + (text || '')).trim();
  const W = 1024, pad = 12, m0 = makeCanvas(16, 16).getContext('2d');
  let size = 220; m0.font = `${weight} ${size}px "Be Vietnam Pro"`;
  size = Math.min(size, size * (W - 2 * pad) / Math.max(1, m0.measureText(label).width));
  const H = Math.ceil(size * 1.55), cv = makeCanvas(W, H), c = cv.getContext('2d');
  c.font = `${weight} ${size}px "Be Vietnam Pro"`; c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(label, W / 2, H / 2 + size * 0.04);
  width = Math.min(width, maxHeight * W / H);
  const m = printed(cv, width, { alpha });
  m.userData.text = label; m.userData.baseAlpha = alpha;
  return m;
}
export function printed(cv, width, { alpha = 1 } = {}) {
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8;
  tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const u = { map: { value: tex }, alpha: { value: alpha }, L: { value: LIGHT.clone() }, nmW: { value: new THREE.Matrix3() } };
  const h = width * cv.height / cv.width;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, h),
    new THREE.ShaderMaterial({ uniforms: u, vertexShader: NVS, fragmentShader: NFS, side: THREE.DoubleSide,
                               transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  keepNormalMatrix(m); m.renderOrder = 1;
  m.userData.setAlpha = a => { u.alpha.value = a * alpha; m.visible = a > 0.005; };   // fades scale the printed opacity
  m.userData.height = h;
  return m;
}
export const canvas2d = (w, h) => makeCanvas(w, h);

/** Droplets / particles: instanced spheres, re-placed every frame with set(points, radius). */
export function drops(color, max = 600, outline = OL.fine) {
  const g = withOutlineNormals(new THREE.SphereGeometry(1, 10, 8));
  const mesh = new THREE.InstancedMesh(g, toonMaterial(color, 1, 0, [0, 0, 0]), max); mesh.frustumCulled = false;
  const o = new THREE.InstancedMesh(g, outlineMaterial(outline, OUTLINE_INK), max); o.frustumCulled = false;
  o.instanceMatrix = mesh.instanceMatrix; mesh.add(o);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  mesh.userData.set = (points, r = 0.008) => {
    const n = Math.min(points.length, max);
    for (let i = 0; i < n; i++) { p.set(...points[i]); s.setScalar(r); M.compose(p, q, s); mesh.setMatrixAt(i, M); }
    mesh.count = o.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.visible = n > 0;
  };
  mesh.userData.set([]);
  return mesh;
}

/** Points spaced `gap` apart along a polyline, moving at `speed` m/s (spec 5.6); head = how far the flow has reached. */
export function flowPoints(pts, t, { speed = 0.5, gap = 0.03, head = null } = {}) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const out = [], L = cum[cum.length - 1];
  for (let s = (t * speed) % gap; s < L && (head === null || s < head); s += gap) {
    let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
    const k = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), a = pts[i - 1], b = pts[i];
    out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]);
  }
  return out;
}
