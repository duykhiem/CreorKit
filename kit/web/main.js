// Creor Studio — page that renders one frame at a time, at an exact time t (no clock, no animation loop).
// Loads /timeline.json and the video's own /scene.js (copied from kit/scene_template.js), draws the 3D with
// Three.js into an off-screen WebGL canvas, copies it onto the visible 2D canvas and draws the text on top.
// kit/render.mjs calls window.renderFrame(t) from headless Chromium and pipes the PNGs to ffmpeg.
import * as THREE from 'three';
import * as K from './toon.js';
import * as M from './parts.js';
import * as UI from './overlay.js';
import { studioPass } from './studio.js';
import { modelLoader, lightModels } from './assets.js';
import * as Kids from './kids/index.js';
import { cameraAt, shotList } from './camera.js';

try {
  THREE.ColorManagement.enabled = false;                       // hex values go to the screen unchanged
  const TL = await (await fetch('/timeline.json', { cache: 'no-store' })).json();
  const S = await import('/scene.js');
  const W = TL.w, H = TL.h; K.VIEWPORT.set(W, H);

  const query=new URLSearchParams(location.search);
  const kids = TL.mode === 'kids_mv';
  const look=kids ? 'classic' : query.get('look')||TL.look||'studio';
  K.setLook(look);
  const studio=look==='studio' && query.get('ao')!=='0' ? studioPass(W,H) : null;
  const renderer = new THREE.WebGLRenderer({ antialias: !studio, stencil:true, preserveDrawingBuffer: true });
  renderer.debug.onShaderError=(gl,program,vs,fs)=>{
    throw Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join('\n'));
  };
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  const perspective = kids ? null : new THREE.PerspectiveCamera(40, W / H, 0.05, 30);
  await document.fonts.load('800 40px "Be Vietnam Pro"', 'Ắ ư');
  await document.fonts.load('600 30px "Be Vietnam Pro"', 'Ắ ư');
  const model=modelLoader(async file=>(await fetch('/'+file)).arrayBuffer(),async (bytes,type)=>{
    const image=await createImageBitmap(new Blob([bytes],{type}),{colorSpaceConversion:'none'});
    return new THREE.Texture(image);
  });
  const canvas = (w,h) => Object.assign(document.createElement('canvas'), {width:w,height:h});
  const world = await S.build({ THREE, K, M, TL, model, Kids, canvas });
  const cam = kids ? world.cam : perspective;
  scene.background = new THREE.Color(world.background || '#f7f3ec');
  scene.add(world.root);
  lightModels(world,scene,renderer);
  const SHOT = kids ? null : shotList(TL.lines);
  const lastT0 = TL.lines.at(-1)?.t0 ?? 0;

  const out = document.getElementById('out'); out.width = W; out.height = H;
  const ctx = out.getContext('2d');
  const v = new THREE.Vector3();
  const project = p => { v.set(p[0], p[1], p[2]).project(cam); return [(v.x * 0.5 + 0.5) * W, (1 - (v.y * 0.5 + 0.5)) * H]; };

  window.renderFrame = (t, type = 'image/png') => {
    const st = world.update(t) || {};
    if (!kids) {
      const c = (world.camera || cameraAt)(t, TL, world.shots, SHOT);
      cam.position.set(...c.eye); cam.fov = c.fov; cam.updateProjectionMatrix(); cam.lookAt(...c.target); cam.updateMatrixWorld();
    }
    if(studio) studio.render(renderer,scene,cam); else renderer.render(scene,cam);
    ctx.drawImage(renderer.domElement, 0, 0);
    if (kids) world.overlay(ctx,t,st);
    else UI.drawOnscreen(ctx, t, TL, project, world.anchors || {}, (st.cut || 0) * (t < lastT0 ? 1 : 0));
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
