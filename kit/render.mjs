#!/usr/bin/env node
// Creor Studio: render the Three.js scene frame by frame in Node, with no browser.
// WebGL 2 comes from headless-gl (npm "gl", ANGLE): SwiftShader on the CPU on Linux (no X server, no GPU),
// Direct3D 11 on Windows, Metal on macOS. Text on screen is drawn with @napi-rs/canvas (Skia) using the same
// web/overlay.js code as the browser page, and the same Be Vietnam Pro files from @fontsource.
//
// Run from the video's folder (videos/<slug>/: script.json, timeline.json, scene.js); the kit is found from this file:
//   node ../../kit/render.mjs check                       WebGL renderer, fonts, timeline, channel name
//   node ../../kit/render.mjs still 12.5 khung.png        one PNG at t = 12.5 s
//   node ../../kit/render.mjs faces mat                   check kids' faces at rest and singing
//   node ../../kit/render.mjs video out.mp4 [F0 F1]       frames F0..F1-1 (default: all) piped to ffmpeg, H.264
// Flags: --backend=auto|swiftshader|opengl|d3d11|metal   (default auto; env HEADLESS_GL_BACKEND does the same)
//        --gpu       same as --backend=auto (on Windows that is Direct3D 11 on the graphics card)
//        --cpu       same as --backend=swiftshader
//        --browser   use the older Playwright + Chromium renderer instead (render-browser.mjs; needs a Chromium download)
// Each frame is evaluated at f / TL.fps. For kids_mv, delivery:"playback" opts into
// bounded H.264 encoding for MP4. It never interpolates, resamples or drops frames.
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { studioPass } from './web/studio.js';
import { modelLoader, lightModels } from './web/assets.js';
import * as Kids from './web/kids/index.js';

const argv = process.argv.slice(2);
const flags = new Set(argv.filter(a => a.startsWith('--')));
if (flags.has('--browser')) { await import('./render-browser.mjs'); }
else {
const KIT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.cwd();
const [mode, ...rest] = argv.filter(a => !a.startsWith('--'));
if (!['check', 'still', 'video', 'faces'].includes(mode)) {
  console.error('usage: node ../../kit/render.mjs check | faces [prefix] | still <t> <out.png> | video <out.mp4> [F0 F1] [--backend=…|--gpu|--cpu|--browser]');
  process.exit(2);
}
for (const f of ['timeline.json', 'scene.js']) if (!fs.existsSync(path.join(ROOT, f))) {
  console.error(`${f} missing in ${ROOT}: run python3 ../../kit/timeline.py, and copy ../../kit/scene_template.js to scene.js`);
  process.exit(1);
}
let gl, napi;
try { gl = await import('gl'); napi = await import('@napi-rs/canvas'); }
catch (e) { console.error('missing packages: cd to the kit folder and run npm install\n' + e.message); process.exit(1); }
const THREE = await import('three');
const K = await import('./web/toon.js');
const M = await import('./web/parts.js');            // detail parts (PROMPT.md D.6)
if (process.env.DETAIL === '0') M.setDetail(0);      // plain boxes and straight tubes, for a before/after or a fast draft
const UI = await import('./web/overlay.js');
const { cameraAt, shotList } = await import('./web/camera.js');

// ---------------- fonts: the same @fontsource files the browser page loads (Vietnamese, Latin, Latin-ext subsets)
const FD = path.join(KIT, 'node_modules', '@fontsource', 'be-vietnam-pro', 'files');
for (const w of [600, 800]) for (const sub of ['vietnamese', 'latin-ext', 'latin']) {
  const f = path.join(FD, `be-vietnam-pro-${sub}-${w}-normal.woff2`);
  if (fs.existsSync(f)) napi.GlobalFonts.registerFromPath(f, 'Be Vietnam Pro');
}
const fontsOk = napi.GlobalFonts.has('Be Vietnam Pro');
K.setCanvasFactory((w, h) => napi.createCanvas(w, h));

// ---------------- timeline and the video's own scene.js (read as source, so it needs no package.json next to it)
const TL = JSON.parse(fs.readFileSync(path.join(ROOT, 'timeline.json'), 'utf8'));
const playback = TL.mode === 'kids_mv' && TL.delivery === 'playback';
if (TL.mode === 'kids_mv' && TL.delivery != null && !['playback','master'].includes(TL.delivery)) {
  throw Error('kids_mv delivery must be "playback" or "master"');
}
const src = fs.readFileSync(path.join(ROOT, 'scene.js'), 'utf8');
const S = mode==='faces'?await import('./web/kids/faces.js'):
  await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const W = TL.w, H = TL.h; K.VIEWPORT.set(W, H);

// ---------------- WebGL 2 without a browser
let backend = (argv.find(a => a.startsWith('--backend=')) || '').split('=')[1];
if (!backend && flags.has('--cpu')) backend = 'swiftshader';
if (!backend && flags.has('--gpu')) backend = 'auto';
const glCanvas = gl.createCanvas(W, H, backend ? { backend } : undefined);
let why = '';
glCanvas.addEventListener?.('webglcontextcreationerror', e => { why = e.statusMessage || ''; });
const ctx3 = glCanvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
if (!ctx3) { console.error('could not create a WebGL 2 context: ' + why); process.exit(1); }
THREE.ColorManagement.enabled = false;                       // hex values go to the screen unchanged
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, context: ctx3, antialias: false });
renderer.debug.onShaderError=(gl,program,vs,fs)=>{
  throw Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join('\n'));
};
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const kids = TL.mode === 'kids_mv';
const look=kids ? 'classic' : process.env.CREOR_LOOK || TL.look || 'studio';
K.setLook(look);
const studio=look==='studio' && process.env.CREOR_AO!=='0' ? studioPass(W,H) : null;
const rt = new THREE.WebGLRenderTarget(W, H, { samples: studio?0:4, depthBuffer: !studio, stencilBuffer: !studio });
const scene = new THREE.Scene();
const perspective = kids ? null : new THREE.PerspectiveCamera(40, W / H, 0.05, 30);
const model=modelLoader(async file=>new Uint8Array(await fs.promises.readFile(file)).buffer, async bytes=>{
  const image=await napi.loadImage(Buffer.from(bytes));
  const ctx=napi.createCanvas(image.width,image.height).getContext('2d');
  ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,image.width,image.height).data;
  const tex=new THREE.DataTexture(new Uint8Array(pixels.buffer,pixels.byteOffset,pixels.byteLength),image.width,image.height);
  tex.generateMipmaps=true;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;
  return tex;
});
const canvas = (w,h) => napi.createCanvas(w,h);
const world = await S.build({ THREE, K, M, TL, model, Kids, canvas });
const cam = kids ? world.cam : perspective;
scene.background = new THREE.Color(world.background || '#f7f3ec');
scene.add(world.root);
const environment=lightModels(world,scene,renderer);
const SHOT = kids ? null : shotList(TL.lines);
const lastT0 = TL.lines.at(-1)?.t0 ?? 0;

// ---------------- 2D canvas for the finished frame: 3D pixels first, then the text on top
const out = napi.createCanvas(W, H), ctx = out.getContext('2d');
const px = new Uint8Array(W * H * 4), img = ctx.createImageData(W, H), row = W * 4;
const v = new THREE.Vector3();
const project = p => { v.set(p[0], p[1], p[2]).project(cam); return [(v.x * 0.5 + 0.5) * W, (1 - (v.y * 0.5 + 0.5)) * H]; };


function drawFrame(t) {
  const st = world.update(t) || {};
  if (!kids) {
    const c = (world.camera || cameraAt)(t, TL, world.shots, SHOT);
    cam.position.set(...c.eye); cam.fov = c.fov; cam.updateProjectionMatrix(); cam.lookAt(...c.target); cam.updateMatrixWorld();
  }
  if(studio) studio.render(renderer,scene,cam,rt);
  else { renderer.setRenderTarget(rt); renderer.render(scene, cam); }
  renderer.setRenderTarget(null);
  renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
  for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * row, (H - y) * row), y * row);   // GL rows are bottom-up
  ctx.putImageData(img, 0, 0);
  if (kids) world.overlay(ctx,t,st);
  else UI.drawOnscreen(ctx, t, TL, project, world.anchors || {}, (st.cut || 0) * (t < lastT0 ? 1 : 0));
}

try {
  if(mode==='faces'){
    for(let n=0;n<2*world.pages;n++){
      const file=(rest[0]??'faces')+'-'+(1+Math.floor(n/2))+'-'+(n%2?'wide':'rest')+'.png';
      drawFrame(n);
      fs.writeFileSync(file,await out.encode('png'));
      console.log('wrote',file);
    }
  } else if (mode === 'check') {
    const e = ctx3.getExtension('WEBGL_debug_renderer_info');
    const info = { engine: 'node + headless-gl (no browser)', backend: backend || process.env.HEADLESS_GL_BACKEND || 'auto',
      renderer: e ? ctx3.getParameter(e.UNMASKED_RENDERER_WEBGL) : ctx3.getParameter(ctx3.RENDERER),
      webgl2: renderer.capabilities.isWebGL2, msaa: studio?4:rt.samples, look, ao:!!studio, fonts: fontsOk,
      duration: TL.duration, lines: TL.lines.length, estimated: !!TL.estimated, channel: TL.channel || null };
    console.log(JSON.stringify(info, null, 1));
    if(world.placeholder) console.warn('DRAFT: replace the placeholder object in scene.js and remove placeholder:true.');
    const geometry={}, finishes={};
    world.root.traverse(m=>{
      if(!m.isMesh || m.parent?.userData.outline===m) return;
      const type=m.geometry.type, key=m.userData.finish || 'other';
      geometry[type]=(geometry[type]||0)+1;
      finishes[key]=(finishes[key]||0)+1;
      const pos=m.geometry.attributes.position;
      if(!pos || !pos.count || !pos.array.every(Number.isFinite)) throw Error('Empty or non-finite mesh: '+(m.name||type));
    });
    console.log(JSON.stringify({geometry,finishes}));
    if(!kids && !Object.keys(finishes).some(f=>!['other','satin','matte'].includes(f)))
      console.warn('Check material separation on close-ups: only default or matte surfaces detected.');
    if (/swiftshader|llvmpipe/i.test(info.renderer)) console.log('CPU rendering (SwiftShader): works, slower than a graphics card.');
    if (!info.channel) console.log('WARNING: script.json has no "channel": the channel name will not appear (PROMPT.md 5.8).');
    if (!fontsOk) console.log('WARNING: Be Vietnam Pro not found: run npm install in the kit folder.');
    const t0 = Date.now(); drawFrame(0); console.log('one frame:', Date.now() - t0, 'ms (first frame includes shader compile)');
  } else if (mode === 'still') {
    if (!rest.length || rest.length%2) throw Error('still expects pairs: <seconds> <image.png> ...');
    for(let i=0;i<rest.length;i+=2){
      const t=Number(rest[i]);
      if(!Number.isFinite(t) || t<0 || t>TL.duration) throw Error('Invalid frame time: '+rest[i]);
      drawFrame(t);
      fs.writeFileSync(rest[i+1], await out.encode('png')); console.log('wrote', rest[i+1]);
    }
  } else {
    const file = rest[0], NF = Math.ceil(TL.duration * TL.fps);
    const f0 = rest[1] ? +rest[1] : 0, f1 = rest[2] ? Math.min(+rest[2], NF) : NF;
    // Keep timeline fps as the sole clock. VBV limits bursts, and short GOPs
    // reduce decode work when seeking. Explicit MP4 track timescale avoids
    // rounding frame durations and is a multiple of the input frame rate.
    const mbps = (W * H <= 1280 * 720 ? 5 : 8) * (TL.fps > 30 ? 1.5 : 1);
    const settings = playback ? [
      '-preset', 'veryfast', '-crf', '19', '-maxrate', `${mbps * 1000}k`,
      '-bufsize', `${mbps * 2000}k`, '-g', String(2 * TL.fps),
      '-video_track_timescale', String(1000 * TL.fps), '-movflags', '+faststart'
    ] : ['-preset', 'medium', '-crf', '18'];
    const ff = spawn(process.env.FFMPEG || 'ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-framerate', String(TL.fps), '-i', '-',
      '-c:v', 'libx264', ...settings, '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    ff.on('error', e => { console.error('ffmpeg not found in PATH: ' + e.message); process.exit(1); });
    const t0 = Date.now();
    for (let f = f0; f < f1; f++) {
      drawFrame(f / TL.fps);
      const raw = ctx.getImageData(0, 0, W, H).data;
      if (!ff.stdin.write(Buffer.from(raw.buffer, raw.byteOffset, raw.byteLength))) await once(ff.stdin, 'drain');
      if ((f - f0) % 30 === 29) console.log(`${file}: ${f + 1 - f0}/${f1 - f0} frames, ${((Date.now() - t0) / (f + 1 - f0)).toFixed(0)} ms/frame`);
    }
    ff.stdin.end(); const [code] = await once(ff, 'close');
    if (code !== 0) throw new Error('ffmpeg exited with ' + code);
    console.log('wrote', file);
  }
} finally {
  environment?.dispose(); studio?.dispose(); rt.dispose(); renderer.dispose();
}
}
