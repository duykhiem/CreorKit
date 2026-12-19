#!/usr/bin/env node
// Creor Studio — optional browser renderer: drive headless Chromium (Playwright) to render the same Three.js page.
// The default renderer is render.mjs (Node + headless-gl, no browser). Use this one with `render.mjs --browser`
// (or run it directly) on a machine where a Chromium build is already allowed, e.g. your own PC with --gpu.
// It needs: npm install (playwright-core is optional) and `npx playwright-core install chromium`.
// Run from the video's folder (videos/<slug>/: song.json, timeline.json, scene.js); the kit is found from this file's path:
//   node ../../kid_mv/kit/render.mjs --browser check                     GPU/CPU renderer in use, fonts loaded, timeline read
//   node ../../kid_mv/kit/render.mjs --browser still 12.5 khung.png        one PNG at t = 12.5 s
//   node ../../kid_mv/kit/render.mjs --browser video out.mp4 [F0 F1]       frames F0..F1-1 (default: all) piped to ffmpeg, H.264
// Flags: --gpu       use the real graphics card (Windows: Direct3D 11 through ANGLE; see PROMPT.md D.4)
//        --headed    show a browser window (some GPU drivers only work with a window)
// Env:   CHROME_PATH to use another Chromium/Chrome build; CREOR_GL_ARGS to replace the GPU flags.
// Time is never read from a clock: frame f is drawn at t = f / 30, so every run gives the same frames.
import {castPacket} from './cast_assets.mjs';
import {checkProject, checkSceneFile} from './preflight.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const KIT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.cwd();
const argv = process.argv.slice(2);
const flags = new Set(argv.filter(a => a.startsWith('--')));
const [mode, ...rest] = argv.filter(a => !a.startsWith('--'));
if (!['check', 'still', 'video'].includes(mode)) { console.error('usage: node ../../kid_mv/kit/render.mjs check | still <t> <out.png> | video <out.mp4> [F0 F1] [--gpu] [--headed]'); process.exit(2); }

const TL = JSON.parse(fs.readFileSync(path.join(ROOT, 'timeline.json'), 'utf8'));
checkProject(TL,ROOT,mode);
if(mode==='video') await checkSceneFile(TL,ROOT);
const packet=await castPacket(TL,ROOT);
// ---------------- tiny static server: /kit/... from the kit folder, everything else from the video folder
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
               '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const base = u.startsWith('/kit/') ? KIT : ROOT, rel = u.startsWith('/kit/') ? u.slice(5) : u.slice(1);
  const f = path.resolve(base, rel);
  if (!f.startsWith(path.resolve(base)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const port = server.address().port;

// ---------------- browser
const CPU_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const GPU_ARGS = process.platform === 'win32'
  ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization']
  : ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'];
const glArgs = process.env.CREOR_GL_ARGS ? process.env.CREOR_GL_ARGS.split(' ') : flags.has('--gpu') ? GPU_ARGS : CPU_ARGS;
const browser = await chromium.launch({
  headless: !flags.has('--headed'),
  channel: flags.has('--gpu') ? 'chromium' : undefined,     // full Chromium (new headless) keeps GPU access
  executablePath: process.env.CHROME_PATH || undefined,
  args: glArgs,
});

const page = await browser.newPage({ viewport: { width: TL.w, height: TL.h }, deviceScaleFactor: 1 });
page.on('pageerror', e => console.error('page error:', e.message));
page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text()); });
const options=new URLSearchParams({look:process.env.CREOR_LOOK||'',ao:process.env.CREOR_AO||''});
await page.addInitScript(value=>{window.__creorCast=value},packet);
await page.goto(`http://127.0.0.1:${port}/kit/web/index.html?${options}`);
await page.waitForFunction(() => window.READY || window.ERROR, null, { timeout: 180000 });
const err = await page.evaluate(() => window.ERROR);
if (err) { console.error(err); await browser.close(); server.close(); process.exit(1); }

const frameAt = async t => Buffer.from((await page.evaluate(t => window.renderFrame(t), t)).split(',')[1], 'base64');


try {
  if (mode === 'check') {
    const info = await page.evaluate(() => window.glInfo());
    console.log(JSON.stringify(info, null, 1));
    if (/swiftshader|llvmpipe/i.test(info.renderer)) console.log('CPU rendering (SwiftShader/llvmpipe): works, slow.');
    if (!info.channel) console.log('WARNING: script.json has no "channel": the channel name will not appear (PROMPT.md 5.8).');
    if (!info.font800 || !info.font600) console.log('WARNING: Be Vietnam Pro not loaded: run npm install in the kit folder.');
  } else if (mode === 'still') {
    if(!rest.length || rest.length%2) throw Error('still expects pairs: <seconds> <image.png> ...');
    for(let i=0;i<rest.length;i+=2){
      const t=Number(rest[i]);
      if(!Number.isFinite(t) || t<0 || t>TL.duration) throw Error('Invalid frame time: '+rest[i]);
      fs.writeFileSync(rest[i+1], await frameAt(t)); console.log('wrote', rest[i+1]);
    }
  } else {
    const out = rest[0], NF = Math.ceil(TL.duration * TL.fps);
    const f0 = rest[1] ? +rest[1] : 0, f1 = rest[2] ? Math.min(+rest[2], NF) : NF;
    const ff = spawn(process.env.FFMPEG || 'ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(TL.fps), '-c:v', 'png', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = f0; f < f1; f++) {
      if (!ff.stdin.write(await frameAt(f / TL.fps))) await once(ff.stdin, 'drain');
      if ((f - f0) % 30 === 29) console.log(`${out}: ${f + 1 - f0}/${f1 - f0} frames, ${((Date.now() - t0) / (f + 1 - f0)).toFixed(0)} ms/frame`);
    }
    ff.stdin.end(); const [code] = await once(ff, 'close');
    if (code !== 0) throw new Error('ffmpeg exited with ' + code);
    console.log('wrote', out);
  }
} finally {
  await browser.close(); server.close();
}
