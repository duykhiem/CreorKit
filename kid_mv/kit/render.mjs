#!/usr/bin/env node
// Creor Studio: render the Three.js scene frame by frame in Node, with no browser.
// Pick an actual GPU context or use the CPU painter for kid_mv's 2D layers.
// Run from the video's folder (videos/<slug>/: song.json, timeline.json, scene.js); the kit is found from this file:
//   node ../../kid_mv/kit/render.mjs check                       WebGL renderer, fonts, timeline, channel name
//   node ../../kid_mv/kit/render.mjs still 12.5 khung.png        one PNG at t = 12.5 s
//   node ../../kid_mv/kit/render.mjs faces mat                   check kids' faces at rest and singing
//   node ../../kid_mv/kit/render.mjs video out.mp4 [F0 F1]       frames F0..F1-1 (default: all) piped to ffmpeg, H.264
// Flags: --gpu | --cpu | --backend=auto|canvas2d|swiftshader|opengl|opengles|d3d11|metal
//        --encoder=auto|cpu|hardware|nvenc|qsv|amf|mf|videotoolbox    --jobs=auto|N
//        --full-overlay   reference path     --verify-overlay   compare both paths before encoding
//        --browser   use the optional Playwright renderer
// Each frame is evaluated at f / TL.fps. For kid_mv, delivery:"playback" opts into
// bounded H.264 encoding for MP4. It never interpolates, resamples or drops frames.
import fs from 'node:fs';
import path from 'node:path';
import {encodeVideo,frameRange} from './video_pipe.mjs';
import {openBackend,createCpuRenderer} from './render_backend.mjs';
import {jobCount,sendFrames} from './render_jobs.mjs';
import {overlayBands} from './frame_overlay.mjs';
import { fileURLToPath } from 'node:url';
import {loadCast} from './cast_assets.mjs';
import {checkProject, checkStage} from './preflight.mjs';
import * as Kids from './web/kids/index.js';

const argv = process.argv.slice(2);
const flags = new Set(argv.filter(a => a.startsWith('--')));
if (flags.has('--browser')) { await import('./render-browser.mjs'); }
else {
const KIT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.cwd();
const [mode, ...rest] = argv.filter(a => !a.startsWith('--'));
if (!['check', 'still', 'video', 'faces'].includes(mode)) {
  console.error('usage: node ../../kid_mv/kit/render.mjs check | faces [prefix] | still <t> <out.png> | video <out.mp4> [F0 F1] [--backend=…|--gpu|--cpu|--browser]');
  process.exit(2);
}
for (const f of ['timeline.json', 'scene.js']) if (!fs.existsSync(path.join(ROOT, f))) {
  console.error(`${f} missing in ${ROOT}: run python3 ../../kid_mv/kit/music_timeline.py, and create scene.js`);
  process.exit(1);
}
const gl = flags.has('--cpu')&&!flags.has('--backend=swiftshader') ? null : await import('gl').catch(()=>null);
const napi = await import('@napi-rs/canvas');
const THREE = await import('three');
// ---------------- fonts: the same @fontsource files the browser page loads (Vietnamese, Latin, Latin-ext subsets)
const FD = path.join(KIT, 'node_modules', '@fontsource', 'be-vietnam-pro', 'files');
for (const w of [600, 800]) for (const sub of ['vietnamese', 'latin-ext', 'latin']) {
  const f = path.join(FD, `be-vietnam-pro-${sub}-${w}-normal.woff2`);
  if (fs.existsSync(f)) napi.GlobalFonts.registerFromPath(f, 'Be Vietnam Pro');
}
const fontsOk = napi.GlobalFonts.has('Be Vietnam Pro');


// ---------------- timeline and the video's own scene.js (read as source, so it needs no package.json next to it)
const TL = JSON.parse(fs.readFileSync(path.join(ROOT, 'timeline.json'), 'utf8'));
checkProject(TL, ROOT, mode);
const range=mode==='video'?frameRange(TL,rest):null;
const src = fs.readFileSync(path.join(ROOT, 'scene.js'), 'utf8');
const S = mode==='faces'?await import('./web/kids/faces.js'):
  await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const W = TL.w, H = TL.h;

// ---------------- WebGL 2 without a browser
const device=openBackend({gl,width:W,height:H,argv});
const {glCanvas,ctx3,backend}=device;
if(device.reason)console.warn(device.reason);
if(range)console.log('Render:',device.device,device.renderer);
const jobs=range?jobCount(argv,ctx3?'gl':'cpu',TL,range.last-range.first):1;
THREE.ColorManagement.enabled = false;
const out=napi.createCanvas(W,H),ctx=out.getContext('2d');
let renderer, rt;
const cpu=ctx3?null:createCpuRenderer(out);
if(ctx3){
  renderer = new THREE.WebGLRenderer({canvas:glCanvas, context:ctx3,antialias:false});
  renderer.debug.onShaderError=(gl,program,vs,fs)=>{
    throw Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join('\n'));
  };
  renderer.setPixelRatio(1); renderer.setSize(W,H,false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  rt = new THREE.WebGLRenderTarget(W,H,{samples:4,depthBuffer:false,stencilBuffer:true});
}
const scene = new THREE.Scene();
const canvas = (w,h) => napi.createCanvas(w,h);
const world = await S.build({ THREE, TL, Kids, canvas, assets: await loadCast(TL, ROOT) });
if(mode==='video') await checkStage(TL,world);
const cam = world.cam;
scene.background = new THREE.Color(world.background || '#f7f3ec');
scene.add(world.root);
const fast=!!(ctx3&&range&&!flags.has('--full-overlay')&&TL.grain===false);
const compose=fast?overlayBands(ctx,W,H):null;
const buffers=ctx3?Array.from({length:fast?2:1},()=>Buffer.alloc(W*H*4)):[];
// For regression tests compare the compositor paths against one GL readback.
// This avoids attributing run-to-run driver rounding to the overlay.
const ref=fast&&flags.has('--verify-overlay')?napi.createCanvas(W,H).getContext('2d'):null;
const img=ctx3&&(!fast||ref)?ctx.createImageData(W,H):null;
function drawFrame(t,slot=0){
  const state=world.update(t)||{};
  if(cpu)cpu(scene,cam);
  else{
    renderer.setRenderTarget(rt);
    renderer.render(scene,cam);
    renderer.setRenderTarget(null);
    const px=buffers[fast?slot:0];
    renderer.readRenderTargetPixels(rt,0,0,W,H,px);
    if(ctx3.getError()!==ctx3.NO_ERROR)throw Error('WebGL readback failed at '+t);
    if(compose&&!ref)return compose(px,world,t,state);
    const row=W*4;
    for(let y=0;y<H;y++)img.data.set(px.subarray((H-1-y)*row,(H-y)*row),y*row);
    if(ref){
      ref.putImageData(img,0,0);
      world.overlay(ref,t,state);
      const full=ref.getImageData(0,0,W,H).data;
      compose(px,world,t,state);
      for(let y=0;y<H;y++)if(!px.subarray((H-1-y)*row,(H-y)*row).equals(
        new Uint8Array(full.buffer,full.byteOffset+y*row,row)))throw Error('Overlay mismatch at '+t+', row '+y);
      return px;
    }
    ctx.putImageData(img,0,0);
  }
  world.overlay(ctx,t,state);
  if(range)return ctx.getImageData(0,0,W,H).data;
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
    const info = {engine:'Node', backend,device:device.device,renderer:device.renderer,
      webgl2:!!ctx3,msaa:rt?.samples??0,fonts:fontsOk,
      duration: TL.duration, lines: TL.lines?.length??0, estimated: !!TL.estimated, channel: TL.channel || null };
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
    if (/swiftshader|llvmpipe/i.test(info.renderer)) console.log('CPU rendering (SwiftShader): works, slower than a graphics card.');
    if (!info.channel) console.log('WARNING: song.json has no "channel": the channel name will not appear.');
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
    const options={tl:TL,argv,...range,jobs,backend,device:device.device,frame:drawFrame,format:fast?'bottom-up':'rgba'};
    const source=argv.find(a=>a.startsWith('--frame-source='));
    if(source){
      if(!flags.has('--frame-format='+options.format))throw Error('Worker renderer mismatch');
      await sendFrames(options,...source.split('=')[1].split('/').map(Number));
    }else{
      console.log('Render jobs:',jobs);
      await encodeVideo(options);
    }
  }
} finally {
  rt?.dispose(); renderer?.dispose();
}
}
