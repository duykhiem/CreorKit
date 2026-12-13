// Creor Studio: worked example of a detailed object built with kit/web/parts.js (PROMPT.md D.6).
// Top-freezer fridge 0.60 × 1.75 × 0.65 m (sizes typical, not one model) in a kitchen, for examples/tu-lanh.
// The refrigerant loop: compressor -> discharge line up the right wall -> condenser serpentine inside the right
// wall (hot, down) -> drier -> capillary wound on the suction line (up) -> evaporator in the freezer (cold)
// -> suction line down -> compressor. Layout is illustrative (simplified).
// Units: metres, Y up, origin on the floor, back wall at z = -1.25.

export const P = {
  bg: '#f7f3ec', floor: '#ead8bb', wall: '#e3efe9', cab: '#bcd6ee', cabGap: '#a9c7e3', plinth: '#8e9aa6', counter: '#f4ede2',
  handle: '#4a4f5c', pot: '#e98d6c', leaf: '#8fcf9a', soil: '#9a6338', skirting: '#f6f1e7', socket: '#fbfbf8',
  shell: '#dfe6ee', foam: '#f6dc8f', liner: '#eef3f7', panel: '#4b5263', brand: '#f4ede2', gasket: '#a7b3bf',
  glass: '#d4eef8', trim: '#e7ecf1', rack: '#9aa8b6', moving: '#7fb2dc', motor: '#a7b3bf', hot: '#f0955a',
  valve: '#f5c95a', pipe: '#e7ecf1', cold: '#9fd8f5', hotGas: '#f59a7a', fins: '#c9d3dc',
  cup: '#f7d47e', bowl: '#f4b3aa', plate: '#fbfbf8', plateRim: '#5d9be0', tomato: '#f19a8a', green: '#8fcf9a',
};
// foam (#F6DC8F) = role "cách nhiệt (bọt xốp)", liner (#EEF3F7) = role "lòng tủ nhựa": added to PROMPT.md 5.4.

// ---------------------------------------------------------------- fridge bounds
const XL = -0.36, XR = 0.24, ZB = -1.21, ZF = -0.58, YB = 0.03, YT = 1.75, T = 0.045;
const XI0 = XL + T, XI1 = XR - T, ZI0 = ZB + T;                 // inside faces
const YDIV0 = 1.20, YDIV1 = 1.26;                              // freezer / fridge divider
const MC_Z = ZB + 0.24, MC_Y = YB + 0.27;                      // machine compartment (rear bottom, outside the cold box)
const XW = XR - T / 2;                                          // middle of the right wall: condenser plane

export const SHOTS = {
  wide:   { eye: [1.45, 1.45, 2.55], target: [-0.12, 1.08, -0.90], fov: 42 },
  medium: { eye: [1.30, 1.30, 1.45], target: [-0.06, 0.92, -0.90], fov: 40 },
  inside: { eye: [0.62, 1.05, 0.55], target: [-0.06, 0.82, -0.92], fov: 38 },
  evap:   { eye: [0.42, 1.58, -0.05], target: [-0.06, 1.46, -1.08], fov: 34 },
  food:   { eye: [0.45, 0.86, 0.10], target: [-0.06, 0.66, -0.92], fov: 36 },
  side:   { eye: [1.75, 1.20, -0.30], target: [0.20, 0.95, -0.90], fov: 40 },
  comp:   { eye: [0.92, 0.48, -0.80], target: [0.00, 0.30, -1.10], fov: 36 },
  capi:   { eye: [0.80, 0.98, -0.55], target: [0.21, 0.86, -1.02], fov: 34 },
  open:   { eye: [-0.95, 1.30, 1.25], target: [0.00, 0.80, -0.85], fov: 40 },
  low:    { eye: [0.95, 0.42, -0.45], target: [0.02, 0.20, -1.06], fov: 36 },
  close:  { eye: [0.62, 1.05, 0.55], target: [-0.06, 0.82, -0.92], fov: 38 },
};

export const ANCHORS = {
  ong: [0.02, 1.32, -1.13], 'dan-bay-hoi': [-0.12, 1.52, -1.11], 'ngan-mat': [-0.06, 0.80, -0.75],
  'do-an': [-0.12, 0.47, -0.80], 'may-nen': [-0.05, 0.13, -1.02], 'thanh-ben': [XW, 1.10, -0.86],
  'ong-mao': [XW, 0.80, -1.10], vo: [XR, 1.2, -0.6],
};

export function build({ THREE, K, M, TL }) {
  const { box, lathe, part, drops, flowPoints, nameplate, OL } = K;
  const { rbox, plate, pipe, pathPoints, serpentine, helix, wire, fins, vent, screw, gasket, barHandle,
          knob, foot, hinge, ratingPlate, layeredWall, fade, repeat, extrude, contactShadow } = M;
  const root = new THREE.Group();
  const add = (m, parent = root) => { parent.add(m); return m; };
  const at = (m, x, y, z, parent = root) => { m.position.set(x, y, z); parent.add(m); return m; };

  // ================================================================ ROOM (kitchen)
  add(box(-2.2, 2.2, -0.02, 0, -1.25, 2.0, P.floor, { outline: 0, mat: 3 }));
  add(box(-2.2, 2.2, 0, 2.6, -1.27, -1.25, P.wall, { outline: 0, mat: 1 }));
  add(rbox(-2.2, 2.2, 0, 0.08, -1.25, -1.235, 0.003, P.skirting, { outline: OL.fine }));             // skirting board
  // base cabinet left of the fridge: carcass, two doors with a gap, bar handles, plinth, countertop
  const CX0 = -1.42, CX1 = -0.42;
  add(rbox(CX0, CX1, 0.10, 0.86, -1.25, -0.64, 0.006, P.cabGap, { outline: OL.body }));
  for (const [a, b] of [[CX0 + 0.005, (CX0 + CX1) / 2 - 0.002], [(CX0 + CX1) / 2 + 0.002, CX1 - 0.005]]) {
    add(rbox(a, b, 0.105, 0.855, -0.64, -0.62, 0.008, P.cab, { outline: OL.part }));
    const h = barHandle(0.16, 0.025, 0.006, P.handle); h.rotation.z = Math.PI / 2; at(h, (a + b) / 2, 0.80, -0.62);
  }
  add(rbox(CX0 + 0.02, CX1 - 0.02, 0, 0.10, -1.20, -0.67, 0.004, P.plinth, { outline: OL.part }));
  add(rbox(CX0 - 0.02, CX1 + 0.01, 0.86, 0.90, -1.25, -0.60, 0.01, P.counter, { outline: OL.part }));
  at(contactShadow(CX1 - CX0, 0.62, { r: 0.01, soft: 0.07 }), (CX0 + CX1) / 2, 0.001, -0.94);        // contact shadows (5.2)
  // things on the counter: a cup and a stack of plates
  at(contactShadow(0.08, 0.08, { r: 0.04, soft: 0.025, strength: 0.28 }), -0.62, 0.901, -0.95);
  at(contactShadow(0.22, 0.22, { r: 0.11, soft: 0.03, strength: 0.28 }), -1.05, 0.901, -0.95);
  at(lathe([[0, 0], [0.035, 0], [0.04, 0.09], [0.036, 0.09], [0.031, 0.006], [0, 0.006]], P.cup, { outline: OL.part }, 28), -0.62, 0.90, -0.95);
  for (let i = 0; i < 5; i++)
    at(lathe([[0, 0], [0.07, 0], [0.11, 0.012], [0.105, 0.014], [0.068, 0.004], [0, 0.004]], P.plate, { outline: OL.fine }, 32), -1.05, 0.90 + i * 0.014, -0.95);
  // wall socket the fridge is plugged into
  const sock = at(new THREE.Group(), 0.42, 0.32, -1.25);
  add(plate(0.08, 0.08, 0.008, 0.008, P.socket, { outline: OL.part }), sock);
  for (const dx of [-0.012, 0.012]) at(part(new THREE.CylinderGeometry(0.003, 0.003, 0.004, 10), P.handle, { outline: 0 }), dx, 0, 0.008, sock).rotation.x = Math.PI / 2;
  add(pipe([[0.42, 0.32, -1.23], [0.30, 0.32, -1.22], [0.22, 0.14, -1.22]], 0.004, P.handle, { outline: OL.fine }, 0.05));
  // plant on the right
  const PX = 0.95, PZ = -0.95;
  at(contactShadow(0.20, 0.20, { r: 0.10, soft: 0.06 }), PX, 0.001, PZ);
  at(lathe([[0, 0], [0.10, 0], [0.13, 0.22], [0.145, 0.23], [0.145, 0.26], [0.12, 0.26], [0.11, 0.24], [0, 0.24]], P.pot, { outline: OL.part }, 32), PX, 0, PZ);
  at(part(new THREE.CylinderGeometry(0.115, 0.115, 0.01, 24), P.soil, { outline: 0 }), PX, 0.245, PZ);
  for (let i = 0; i < 7; i++) {                                     // leaves: flattened ellipsoids fanned around
    const a = i / 7 * Math.PI * 2, lf = part(new THREE.SphereGeometry(1, 14, 10), P.leaf, { outline: OL.part });
    lf.scale.set(0.045, 0.16, 0.018); lf.rotation.set(Math.sin(a) * 0.5, -a, Math.cos(a) * 0.5);
    at(lf, PX + Math.cos(a) * 0.06, 0.38 + (i % 2) * 0.05, PZ + Math.sin(a) * 0.06);
  }

  // ================================================================ FRIDGE: cabinet walls (skin / foam / liner)
  const L3 = { skin: P.shell, core: P.foam, liner: P.liner, r: 0.006 };
  add(layeredWall(XL, XL + T, YB, YT, ZB, ZF, 'x', -1, L3));                         // left
  const right = add(layeredWall(XR - T, XR, YB, YT, ZB, ZF, 'x', +1, L3));           // right: see-through when cut
  add(layeredWall(XI0, XI1, YT - T, YT, ZB, ZF, 'y', +1, L3));                       // top
  add(layeredWall(XI0, XI1, MC_Y, YT - T, ZB, ZI0, 'z', -1, L3));                    // back, above the machine compartment
  add(layeredWall(XI0, XI1, YB, YB + T, MC_Z, ZF, 'y', -1, L3));                     // floor, front part
  add(layeredWall(XI0, XI1, YB, MC_Y + T, MC_Z, MC_Z + T, 'z', -1, L3));             // step: front face of the compartment
  add(layeredWall(XI0, XI1, MC_Y, MC_Y + T, ZB, MC_Z + T, 'y', -1, L3));             // step: top of the compartment
  add(layeredWall(XI0, XI1, YDIV0, YDIV1, ZI0, ZF, 'y', +1, { ...L3, skin: P.liner })); // divider
  for (const x of [XL + 0.06, XR - 0.06]) for (const z of [ZB + 0.06, ZF - 0.06]) at(foot(0.018, YB), x, 0, z);
  at(contactShadow(XR - XL, ZF - ZB, { r: 0.02, soft: 0.08, strength: 0.36 }), (XL + XR) / 2, 0.001, (ZB + ZF) / 2);   // under the fridge
  // front trim above the freezer door, opaque, with the channel name (PROMPT.md 5.8)
  add(rbox(XL + 0.002, XR - 0.002, 1.705, YT - 0.002, ZF, ZF + 0.05, 0.01, P.panel, { outline: OL.part }));
  at(vent(0.10, 0.026, 5, '#22262f', {}, true), XR - 0.09, 1.727, ZF + 0.051);
  if (TL.channel) at(nameplate(TL.channel, 0.34, { surface: P.panel, maxHeight: 0.042 }), -0.10, 1.7275, ZF + 0.0515);

  // ================================================================ doors (hinged on the right edge)
  function door(y0, y1, handleY, handleLen) {
    const pivot = at(new THREE.Group(), XR, 0, ZF);                // hinge axis: right front edge
    const g = at(new THREE.Group(), -XR, 0, -ZF, pivot);            // children use world coordinates
    const panel = add(new THREE.Group(), g);                        // outer door: turns to glass when cut
    add(rbox(XL, XR, y0, y1, ZF + 0.006, ZF + 0.055, 0.018, P.shell, { outline: OL.body }), panel);
    const inner = add(new THREE.Group(), g);                        // hidden when the door turns to glass
    at(gasket(XR - XL - 0.03, y1 - y0 - 0.03, 0.02, 0.007, P.gasket), (XL + XR) / 2, (y0 + y1) / 2, ZF + 0.004, inner);
    // door liner with moulded bins and bottles in them
    add(rbox(XL + 0.03, XR - 0.03, y0 + 0.03, y1 - 0.03, ZF - 0.025, ZF + 0.006, 0.01, P.liner, { outline: OL.part }), inner);
    const nb = Math.max(1, Math.round((y1 - y0) / 0.32));
    for (let i = 0; i < nb; i++) {
      const by = y0 + 0.08 + i * (y1 - y0 - 0.1) / nb;
      add(rbox(XL + 0.04, XR - 0.04, by, by + 0.07, ZF - 0.095, ZF - 0.025, 0.006, P.glass, { outline: OL.fine, alpha: 0.55 }), inner);
      for (let j = 0; j < 3; j++) {
        const col = [P.cup, P.green, P.bowl][(i + j) % 3];
        at(lathe([[0, 0], [0.03, 0], [0.032, 0.12], [0.012, 0.17], [0.012, 0.2], [0, 0.2]], col, { outline: OL.fine }, 18), XL + 0.12 + j * 0.16, by + 0.005, ZF - 0.06, inner);
      }
    }
    at(barHandle(handleLen, 0.032, 0.009, P.handle), XL + 0.045, handleY, ZF + 0.055, panel);
    at(hinge(0.05), XR - 0.005, y1 - 0.03, ZF + 0.03); at(hinge(0.05), XR - 0.005, y0 + 0.03, ZF + 0.03);
    return { pivot, g, panel, inner };
  }
  const fridgeDoor = door(YB + 0.005, YDIV0 + 0.025, 1.00, 0.30);
  const freezerDoor = door(YDIV0 + 0.035, 1.70, 1.36, 0.16);
  at(ratingPlate(0.07), XL + 0.10, 0.16, ZF + 0.0565, fridgeDoor.panel);

  // ================================================================ inside the fridge compartment
  for (const y of [0.44, 0.70, 0.96]) {                             // glass shelves with a front trim and side rails
    add(rbox(XI0 + 0.004, XI1 - 0.004, y, y + 0.006, ZI0 + 0.01, ZF - 0.04, 0.002, P.glass, { outline: OL.fine, alpha: 0.5 }));
    add(rbox(XI0 + 0.004, XI1 - 0.004, y - 0.008, y + 0.014, ZF - 0.06, ZF - 0.04, 0.004, P.trim, { outline: OL.fine }));
    for (const x of [XI0, XI1]) add(rbox(x - 0.004, x + 0.004, y - 0.012, y, ZI0 + 0.02, ZF - 0.08, 0.002, P.liner, { outline: OL.fine }));
  }
  // crisper drawer in front of the step, with vegetables
  add(rbox(XI0 + 0.01, XI1 - 0.01, YB + T + 0.01, MC_Y + 0.02, MC_Z + T + 0.01, ZF - 0.03, 0.012, P.glass, { outline: OL.part, alpha: 0.45 }));
  add(rbox(XI0 + 0.01, XI1 - 0.01, MC_Y + 0.02, MC_Y + 0.035, MC_Z + T, ZF - 0.03, 0.004, P.trim, { outline: OL.fine }));
  [[-0.22, 0.14, -0.80, 0.05, P.green], [-0.10, 0.13, -0.75, 0.045, P.tomato], [0.04, 0.14, -0.82, 0.05, P.green], [0.12, 0.13, -0.72, 0.042, P.tomato]]
    .forEach(([x, y, z, r, c]) => at(part(new THREE.SphereGeometry(r, 18, 12), c, { outline: OL.part }), x, y, z));
  // shelf 1: milk carton, jar, bowl with a lid
  const carton = at(new THREE.Group(), -0.22, 0.446, -0.92);
  add(rbox(-0.035, 0.035, 0, 0.17, -0.035, 0.035, 0.004, P.plate, { outline: OL.part }), carton);
  const roof = add(extrude(new THREE.Shape([new THREE.Vector2(-0.035, 0), new THREE.Vector2(0.035, 0), new THREE.Vector2(0, 0.035)]), 0.07, P.plate, { outline: OL.part }, 0.002), carton);
  roof.position.set(0, 0.17, -0.035);
  add(box(-0.036, 0.036, 0.06, 0.10, -0.036, 0.036, P.plateRim, { outline: 0 }), carton);
  at(lathe([[0, 0], [0.04, 0], [0.042, 0.10], [0.03, 0.115], [0, 0.115]], P.cup, { outline: OL.part }, 24), -0.10, 0.446, -0.82);
  at(lathe([[0, 0], [0.034, 0], [0.034, 0.02], [0, 0.02]], P.bowl, { outline: OL.part }, 24), -0.10, 0.561, -0.82);
  at(lathe([[0, 0], [0.06, 0], [0.085, 0.05], [0.08, 0.052], [0, 0.052]], P.bowl, { outline: OL.part }, 28), 0.06, 0.446, -0.86);
  at(lathe([[0, 0], [0.088, 0], [0.088, 0.008], [0.02, 0.02], [0.02, 0.03], [0, 0.03]], P.glass, { outline: OL.part }, 28), 0.06, 0.498, -0.86);
  // shelf 2: plate under a cover, two cans
  at(lathe([[0, 0], [0.07, 0], [0.11, 0.012], [0.105, 0.014], [0, 0.004]], P.plate, { outline: OL.fine }, 32), -0.10, 0.706, -0.84);
  at(lathe([[0, 0], [0.1, 0], [0.09, 0.05], [0.05, 0.08], [0, 0.085]], P.glass, { outline: OL.part, alpha: 0.5 }, 28), -0.10, 0.72, -0.84);
  for (const x of [0.07, 0.14]) at(lathe([[0, 0], [0.03, 0], [0.033, 0.006], [0.033, 0.11], [0.028, 0.12], [0, 0.12]], P.moving, { outline: OL.part }, 24), x, 0.706, -0.95);
  // shelf 3: eggs in a tray
  add(rbox(-0.25, -0.05, 0.966, 0.99, -1.0, -0.86, 0.006, P.cup, { outline: OL.part }));
  add(repeat(new THREE.SphereGeometry(1, 14, 10), 8, i => ({ p: [-0.225 + (i % 4) * 0.05, 1.01, -0.96 + Math.floor(i / 4) * 0.06], s: [0.019, 0.026, 0.019] }),
    P.plate, { outline: OL.fine }));
  // thermostat box with a dial and a lamp, under the divider
  add(rbox(-0.08, 0.16, YDIV0 - 0.075, YDIV0, -0.80, -0.62, 0.012, P.trim, { outline: OL.part }));
  at(knob(0.022, 0.016, P.plate, P.hot), 0.08, YDIV0 - 0.038, -0.62);
  add(rbox(-0.06, 0.02, YDIV0 - 0.07, YDIV0 - 0.045, -0.79, -0.63, 0.008, '#fff6d6', { outline: OL.fine, emis: [0.03, 0.03, 0.0] }));
  at(screw(0.004), -0.06, YDIV0 - 0.02, -0.619); at(screw(0.004), 0.14, YDIV0 - 0.02, -0.619);

  // ================================================================ freezer: evaporator, wire shelf, ice tray
  const EZ = ZI0 + 0.032;                                            // evaporator plane, 3 cm in front of the back liner
  const evapPts = serpentine(0, 0.13, -0.27, 1, 1.32, 1.62, 6, EZ);
  add(pipe(evapPts, 0.006, P.pipe, { outline: OL.part }, 0.03));
  add(fins([-0.27, 1.47, EZ], 23, 0.018, 'x', 0.0018, 0.36, 0.05, P.fins));
  for (const x of [-0.29, 0.15]) add(rbox(x - 0.006, x + 0.006, 1.28, 1.66, EZ - 0.03, EZ + 0.03, 0.003, P.rack, { outline: OL.fine }));   // end plates
  add(repeat(new THREE.CylinderGeometry(0.003, 0.003, XI1 - XI0 - 0.01, 8), 9, i => ({ p: [(XI0 + XI1) / 2, 1.42, -1.05 + i * 0.05], r: [0, 0, Math.PI / 2] }),
    P.rack, { outline: OL.fine }));                                 // wire shelf
  add(rbox(XI0 + 0.004, XI1 - 0.004, 1.415, 1.425, -0.66, -0.64, 0.003, P.rack, { outline: OL.fine }));
  const tray = at(new THREE.Group(), -0.10, 1.43, -0.80);
  add(rbox(-0.13, 0.13, 0, 0.035, -0.06, 0.06, 0.006, P.glass, { outline: OL.part }), tray);
  add(repeat(new THREE.BoxGeometry(0.03, 0.026, 0.03), 14, i => ({ p: [-0.105 + (i % 7) * 0.035, 0.03, -0.022 + Math.floor(i / 7) * 0.044] }), '#ffffff', { outline: OL.fine }), tray);
  add(rbox(0.04, 0.17, 1.27, 1.37, -1.0, -0.78, 0.008, P.bowl, { outline: OL.part }));        // frozen food box

  // ================================================================ machine compartment: compressor
  const comp = at(new THREE.Group(), -0.05, YB, -1.10);
  add(rbox(-0.13, 0.13, 0, 0.012, -0.09, 0.09, 0.003, P.motor, { outline: OL.part }), comp);           // base plate
  for (const x of [-0.10, 0.10]) for (const z of [-0.065, 0.065]) at(lathe([[0, 0], [0.014, 0], [0.016, 0.012], [0.012, 0.024], [0, 0.024]], P.handle, { outline: OL.fine }, 16), x, 0.012, z, comp);
  const dome = at(lathe([[0, 0], [0.085, 0.0], [0.095, 0.03], [0.095, 0.11], [0.08, 0.17], [0.045, 0.2], [0, 0.205]], P.moving, { outline: OL.body }, 36), 0, 0.03, 0, comp);
  at(lathe([[0.096, 0], [0.101, 0.004], [0.101, 0.012], [0.096, 0.016]], '#6fa2cf', { outline: OL.fine }, 36), 0, 0.10, 0, comp);  // weld seam
  add(rbox(0.085, 0.125, 0.06, 0.12, -0.035, 0.035, 0.008, P.handle, { outline: OL.part }), comp);   // terminal box / relay
  add(pipe([[0.09, 0.11, 0], [0.14, 0.11, 0], [0.14, 0.30, 0.0]], 0.0025, P.handle, { outline: OL.fine }, 0.03), comp);  // power lead

  // ================================================================ refrigerant loop
  const DIS = [[0.03, 0.16, -1.10], [0.12, 0.16, -1.17], [XW, 0.16, -1.17], [XW, 1.62, -1.17]];
  const COND = serpentine(2, -1.06, -0.66, 1, 1.62, 0.46, 11, XW);
  const HOT = [...DIS, ...COND];
  const CAPRUN = [COND[COND.length - 1], [XW, 0.36, -0.66], [XW, 0.36, -1.10]];
  const SUC = [[0.13, 1.62, EZ], [XW, 1.62, -1.10], [XW, 0.24, -1.10], [0.03, 0.24, -1.06]];
  add(pipe(HOT, 0.0055, P.hot, { outline: OL.part }, 0.05));
  add(pipe(CAPRUN, 0.004, P.valve, { outline: OL.fine }, 0.03));
  const drier = part(new THREE.CapsuleGeometry(0.011, 0.07, 6, 16), P.valve, { outline: OL.part });
  drier.rotation.x = Math.PI / 2; at(drier, XW, 0.36, -0.82);
  add(pipe(SUC, 0.0065, P.pipe, { outline: OL.part }, 0.05));
  const HEL = helix([XW, 0.38, -1.10], [XW, 1.30, -1.10], 0.011, 26);
  add(wire(HEL, 0.0022, P.valve));
  const CAPIN = [HEL[HEL.length - 1], [XW - 0.03, 1.31, -1.12], [0.13, 1.32, EZ]];
  add(pipe(CAPIN, 0.0025, P.valve, { outline: OL.fine }, 0.02));

  // flow paths for the dots (evenly spaced points that follow the rounded bends)
  const hotPath = pathPoints(HOT, 0.05), capPath = [...pathPoints(CAPRUN, 0.03), ...HEL.filter((_, i) => i % 3 === 0), ...pathPoints(CAPIN, 0.02)];
  const coldPath = [...pathPoints(evapPts, 0.03), ...pathPoints(SUC, 0.05)];
  const hotDrops = add(drops(P.hotGas)), coldDrops = add(drops(P.cold)), capDrops = add(drops(P.cold, 300));

  // ================================================================ state
  const Ls = TL.lines, ease = (t, a, b) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
  const cutLine = Ls.find(l => l.beat === 'kham-pha' || l.beat === 'bo-doi') || Ls[Math.min(2, Ls.length - 1)], last = Ls[Ls.length - 1];
  const hotLine = Ls.find(l => l.beat === 'giai-do') || cutLine, openLine = Ls.find(l => l.beat === 'tra-loi-loi');
  const doors = [fridgeDoor, freezerDoor], [rSkin, rCore, rLiner] = right.userData.layers, endCut = (openLine || last).t0;
  // cold air spilling out of the open door: three streams that fall to the floor
  const SPILL = [-0.25, -0.06, 0.13].map(x => pathPoints([[x, 0.25, ZF - 0.05], [x, 0.22, ZF + 0.12], [x * 1.3, 0.05, ZF + 0.42], [x * 1.5, 0.01, ZF + 0.75]], 0.15));
  const spill = add(drops(P.cold, 200));

  function update(t) {
    const cut = ease(t, cutLine.t0 + 0.3, cutLine.t0 + 1.6) * (1 - ease(t, endCut, endCut + 1.0));
    const a = 1 - 0.87 * cut;                                      // 1.0 closed -> 0.13 open (5.5)
    doors.forEach(d => { fade(d.panel, a); fade(d.inner, 1 - cut); });
    fade(rSkin, a); fade(rCore, 1 - cut); fade(rLiner, 1 - cut);   // right wall: only its outer skin stays, as glass
    const open = openLine ? ease(t, openLine.t0 + 0.6, openLine.t0 + 1.6) * (1 - ease(t, last.t0, last.t0 + 1.0)) : 0;
    fridgeDoor.pivot.rotation.y = 1.35 * open;                       // swings open around the right edge
    spill.userData.set(open > 0.6 ? SPILL.flatMap(p => flowPoints(p, t, { speed: 0.35, gap: 0.05 })) : [], 0.007);
    const hot = ease(t, hotLine.t0, hotLine.t0 + 0.8);
    dome.userData.setEmis([0.06 * hot, 0.02 * hot, 0]);
    dome.position.x = 0.0015 * Math.sin(t * 90) * cut;               // running hum
    const on = cut > 0.5;
    hotDrops.userData.set(on ? flowPoints(hotPath, t, { speed: 0.5, gap: 0.075 }) : [], 0.0075);
    coldDrops.userData.set(on ? flowPoints(coldPath, t, { speed: 0.45, gap: 0.06 }) : [], 0.0085);
    capDrops.userData.set(on ? flowPoints(capPath, t, { speed: 0.3, gap: 0.06 }) : [], 0.005);
    return { cut };
  }
  return { root, anchors: ANCHORS, shots: SHOTS, background: P.bg, update };
}
