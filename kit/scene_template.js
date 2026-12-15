// Creor Studio — starter scene. Copy to <video folder>/scene.js and replace the OBJECT part for each topic.
// Out of the box it renders any script.json with a placeholder appliance in a room, so the whole pipeline
// can be tried before the real object is modelled. Units: metres, Y up, origin on the floor, back wall at z = -1.25.
// build() returns { root, anchors, shots, background, update(t) -> { cut } }.

// ---------------------------------------------------------------- palette (PROMPT.md 5.4: pick by role)
export const P = {
  bg: '#f7f3ec', floor: '#ead8bb', wall: '#e3efe9', cab: '#bcd6ee', plinth: '#8e9aa6', counter: '#f4ede2',
  pot: '#e98d6c', leaf: '#8fcf9a',
  shell: '#dfe6ee', panel: '#4b5263', power: '#e2504a', brand: '#f4ede2',   // brand = channel name ink on the panel
  moving: '#7fb2dc', hot: '#f0955a', valve: '#f5c95a', pipe: '#e7ecf1', water: '#4fb2f0',
};

// ---------------------------------------------------------------- camera presets (5.7)
export const SHOTS = {
  wide:   { eye: [0.95, 1.30, 2.30], target: [-0.1, 0.55, -0.9], fov: 42 },
  medium: { eye: [0.45, 0.85, 0.75], target: [-0.1, 0.45, -0.9], fov: 38 },
  close:  { eye: [0.20, 0.45, -0.20], target: [-0.1, 0.30, -0.9], fov: 32 },
  low:    { eye: [0.25, 0.06, -0.15], target: [-0.1, 0.30, -0.9], fov: 36 },   // below the bottom, through the shell
};

// ---------------------------------------------------------------- OBJECT (replace for each topic)
// Placeholder appliance 0.60 × 0.85 × 0.60 m against the back wall: removable front, a loop of pipe with
// water running in it, a pump that spins, a heater that glows, a valve and a control panel.
const X0 = -0.40, X1 = 0.20, Z0 = -1.24, Z1 = -0.64, HT = 0.85;
const LOOP = [[-0.28, 0.12, -0.95], [-0.28, 0.62, -0.95], [0.08, 0.62, -0.95], [0.08, 0.12, -0.95], [-0.28, 0.12, -0.95]];
export const ANCHORS = {            // names used by "anchor" in script.json → 3D point the label points at
  vo: [0.2, 0.7, -0.64], bom: [-0.1, 0.12, -0.95], nong: [-0.1, 0.4, -0.95],
  van: [-0.28, 0.62, -0.95], ong: [0.08, 0.4, -0.95], 'bang-dieu-khien': [-0.1, 0.8, -0.63],
};

// M = kit/web/parts.js: rounded boxes, bent pipes, fins, vents, screws, gaskets, layered cutaway walls (PROMPT.md D.6).
// The placeholder below uses K and M.contactShadow; a real object should use more of M (see examples/tu-lanh/scene.js).
export async function build({ THREE, K, M, TL, model }) {
  // Replace OBJECT using real reference views, or import parts by name, for example
  // const body = await model('assets/body.glb', {height:0.85}); root.add(body);
  const { box, lathe, tube, part, drops, flowPoints, nameplate, OL } = K;
  const root = new THREE.Group();
  const add = m => { root.add(m); return m; };

  // ROOM: keep for the whole series; change by {{BỐI CẢNH}}
  add(box(-1.6, 1.6, -0.02, 0, -1.25, 1.6, P.floor, { outline: 0, mat: 3 }));      // floor planks
  add(box(-1.6, 1.6, 0, 2.4, -1.27, -1.25, P.wall, { outline: 0, mat: 1 }));       // tiled back wall
  add(box(0.45, 1.3, 0.08, 0.86, -1.25, -0.62, P.cab, { outline: OL.body }));       // cabinet
  add(box(0.45, 1.3, 0, 0.08, -1.2, -0.66, P.plinth, { outline: OL.part }));
  add(M.contactShadow(0.85, 0.63, { r: 0.01, soft: 0.07 })).position.set(0.875, 0.001, -0.935);   // contact shadows (5.2)
  add(M.contactShadow(0.24, 0.24, { r: 0.12, soft: 0.06 })).position.set(-1.15, 0.001, -0.95);
  add(box(0.43, 1.32, 0.86, 0.9, -1.25, -0.6, P.counter, { outline: OL.part }));
  add(lathe([[0, 0], [0.11, 0], [0.14, 0.24], [0, 0.24]], P.pot, { outline: OL.part }, 28)).position.set(-1.15, 0, -0.95);
  const leaf = add(part(new THREE.SphereGeometry(1, 16, 12), P.leaf, { outline: OL.part }));
  leaf.position.set(-1.15, 0.36, -0.95); leaf.scale.set(0.17, 0.15, 0.17);

  // OBJECT parts
  add(M.pipe(LOOP, 0.016, P.pipe, { outline: OL.fine, alpha: 0.28, finish:'glass' },0.04));
  const path=M.pathPoints(LOOP,0.04);
  const pump = add(part(new THREE.CylinderGeometry(1, 1, 1, 36), P.moving, { outline: OL.part }));
  pump.position.set(-0.1, 0.12, -0.95); pump.scale.set(0.07, 0.16, 0.07); pump.rotation.order = 'ZYX'; pump.rotation.z = Math.PI / 2;   // spin about its own axis, then lie along X
  const heater = add(box(-0.2, 0, 0.37, 0.43, -0.97, -0.93, P.hot, { outline: OL.part }));
  add(box(-0.31, -0.25, 0.59, 0.65, -0.98, -0.92, P.valve, { outline: OL.part }));
  add(box(X0, X1, HT - 0.1, HT, Z1 - 0.005, Z1 + 0.01, P.panel, { outline: OL.part }));
  const btn = add(part(new THREE.CylinderGeometry(1, 1, 1, 24), P.power, { outline: OL.fine }));
  btn.position.set(0.12, HT - 0.05, Z1 + 0.012); btn.scale.set(0.018, 0.01, 0.018); btn.rotation.x = Math.PI / 2;
  // CHANNEL NAME (5.8): printed on the main object's front panel like a maker's logo. The panel stays opaque
  // when the front cover lifts off, so the name is visible in every wide and medium shot. Text comes from
  // "channel" in script.json; with no name, nothing is drawn and `render.mjs check` warns.
  if (TL.channel) {
    const logo = add(nameplate(TL.channel, 0.34, { surface: P.panel, maxHeight: 0.07 }));
    logo.position.set(-0.12, HT - 0.05, Z1 + 0.0115);           // 1.5 mm in front of the panel face (z = Z1 + 0.01)
  }
  const water = add(drops(P.water));
  add(M.contactShadow(X1 - X0, Z1 - Z0, { r: 0.01, soft: 0.08, strength: 0.36 })).position.set((X0 + X1) / 2, 0.001, (Z0 + Z1) / 2);
  const casing={outline:OL.fine,finish:'enamel'};
  add(M.rbox(X0,X1,0,.035,Z0,Z1,.006,P.plinth,casing));
  add(M.rbox(X0,X1,.035,HT,Z0,Z0+.018,.004,P.shell,casing));
  add(M.rbox(X0,X0+.015,.035,HT,Z0+.018,Z1,.003,P.shell,casing));
  add(M.rbox(X1-.015,X1,.035,HT,Z0+.018,Z1,.003,P.shell,casing));
  add(M.rbox(X0+.015,X1-.015,HT-.017,HT,Z0+.018,Z1-.006,.004,P.shell,casing));
  const shell=add(M.rbox(X0+.016,X1-.016,.036,HT-.102,Z1-.014,Z1,.004,P.shell,casing));
  const open=M.explode([[shell,[0,0,.08]]]);

  // STATE: each line may carry "state": {"flow": 1, "hot": 1, "spin": 0}; a value eases to the new level over
  // 0.6 s from that line's start and holds until another line changes it.
  const L = TL.lines, ease = (t, a, b) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
  const keyed = (name, t, dflt = 0) => {
    let v = dflt, prev = dflt, ts = -1;
    for (const l of L) if (l.state && name in l.state && l.t0 <= t) { prev = v; v = +l.state[name]; ts = l.t0; }
    return ts >= 0 ? prev + (v - prev) * ease(t, ts, ts + 0.6) : v;
  };
  const cutLine = L.find(l => l.beat === 'kham-pha' || l.beat === 'bo-doi') || L[Math.min(2, L.length - 1)], last = L[L.length - 1];   // 'bo-doi' = old beat name

  function update(t) {
    const cut = ease(t, cutLine.t0 + 0.3, cutLine.t0 + 1.6) * (1 - ease(t, last.t0, last.t0 + 1.3));
    open(cut); K.setAlpha(shell,1-cut);
    const hot = keyed('hot', t), spin = keyed('spin', t, 1), flow = keyed('flow', t, 1) * cut;
    heater.userData.setEmis([0.25 * hot, 0.08 * hot, 0]);
    pump.rotation.y = t * 2.6 * spin;                      // 2.6 rad/s (5.6)
    water.userData.set(flow > 0.05 ? flowPoints(path, t) : [], 0.008);
    return { cut };
  }
  return { root, anchors: ANCHORS, shots: SHOTS, background: P.bg, update, placeholder:true };
}
