// Creor Studio — page that renders one frame at a time, at an exact time t (no clock, no animation loop).
// Loads /timeline.json and the video's own /scene.js, draws the 3D with
// Three.js into an off-screen WebGL canvas, copies it onto the visible 2D canvas and draws the text on top.
// kit/render.mjs calls window.renderFrame(t) from headless Chromium and pipes the PNGs to ffmpeg.
import * as THREE from 'three';
import {openCast} from './kids/assets.js';
import * as Kids from './kids/index.js';
try {
  THREE.ColorManagement.enabled = false;                       // hex values go to the screen unchanged
  const TL = await (await fetch('/timeline.json', { cache: 'no-store' })).json();
  const S = await import('/scene.js');
  const W = TL.w, H = TL.h;
  const renderer = new THREE.WebGLRenderer({ antialias: true, stencil:true, preserveDrawingBuffer: true });
  renderer.debug.onShaderError=(gl,program,vs,fs)=>{
    throw Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join('\n'));
  };
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  await document.fonts.load('800 40px "Be Vietnam Pro"', 'Ắ ư');
  await document.fonts.load('600 30px "Be Vietnam Pro"', 'Ắ ư');
  const canvas = (w,h) => Object.assign(document.createElement('canvas'), {width:w,height:h});
  const world = await S.build({ THREE, TL, Kids, canvas, assets: await openCast(TL,window.__creorCast) });
  const cam = world.cam;
  scene.background = new THREE.Color(world.background || '#f7f3ec');
  scene.add(world.root);
  const out = document.getElementById('out'); out.width = W; out.height = H;
  const ctx = out.getContext('2d');
  window.renderFrame = (t, type = 'image/png') => {
    const st = world.update(t) || {};
    renderer.render(scene,cam);
    ctx.drawImage(renderer.domElement, 0, 0);
    world.overlay(ctx,t,st);
    return out.toDataURL(type, 0.95);
  };
  window.glInfo = () => {
    const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info');
    return { renderer: e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
             webgl2: renderer.capabilities.isWebGL2, samples: gl.getParameter(gl.SAMPLES),
             font800: document.fonts.check('800 40px "Be Vietnam Pro"', 'Ắ'), font600: document.fonts.check('600 30px "Be Vietnam Pro"', 'Ắ'),
             duration: TL.duration, lines: TL.lines.length, channel: TL.channel || null };
  };
  window.READY = true;
} catch (e) {
  window.ERROR = String(e && e.stack || e);
}
