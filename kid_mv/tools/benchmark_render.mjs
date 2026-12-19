#!/usr/bin/env node
// Time the entire render CLI, including its startup, checks and encoder drain.
// Never edit a working video. Verification runs outside the timed interval.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ffmpegPath} from '../kit/video_encoder.mjs';

const kit = fileURLToPath(new URL('../kit/', import.meta.url));
const fixture = path.join(kit, 'test/fixtures/benchmark-render');
const usage = `node kid_mv/tools/benchmark_render.mjs [--frames=240] [--size=1920x1080] [--runs=1]
    [--cpu|--gpu|--browser] [--jobs=N] [--encoder=auto|cpu|hardware|nvenc|qsv|amf|mf|videotoolbox]
    [--verify=previous.mp4]

Reports JSON to stdout and renderer logs to stderr. Use identical settings
for each comparison. --verify only checks output from this test scene.`;

import {verifyPackets} from '../kit/video_verify.mjs';
export {verifyPackets};

// Read back each visual frame number after decoding. Packet timestamps alone
// would pass even if multiple render workers wrote to the pipe out of order.
export function verifyOrder(bytes, frames) {
  if (bytes.length !== frames * 16) throw Error('Unexpected decoded frame count');
  for (let i=0; i<frames; i++) {
    let stamp=0;
    for (let bit=0; bit<16; bit++) if (bytes[i*16+bit] > 127) stamp |= 1 << bit;
    if (stamp !== (i | 0x4000)) throw Error(`Invalid or reordered frame at ${i} (stamp ${stamp})`);
  }
}

function verify(ffmpeg, file, timeline, frames) {
  const inspect=(...args)=>execFileSync(ffmpeg, ['-nostdin','-v','error','-xerror','-copyts',
    '-i',file,'-map','0:v:0',...args,'-'], {maxBuffer:8*1024*1024,windowsHide:true});
  verifyPackets(inspect('-c','copy','-f','framecrc').toString(),timeline,frames);
  verifyOrder(inspect('-vf','crop=256:16:0:0,scale=16:1:flags=area,format=gray',
    '-fps_mode','passthrough','-f','rawvideo'),frames);
  return {bytes:fs.statSync(file).size,verifiedFrames:frames};
}

async function main(args) {
  if (args.includes('--help')) return console.log(usage);
  const option=(name,fallback)=>args.find(a=>a.startsWith('--'+name+'='))?.slice(name.length+3) ?? fallback;
  const frames=Number(option('frames',240)), runs=Number(option('runs',1));
  const [w,h,...extra]=option('size','1920x1080').split('x').map(Number);
  const verifyFile=option('verify');
  const flags=args.filter(a=>!/^--(frames|runs|size|verify)=/.test(a));
  if (!Number.isInteger(frames)||frames<1||frames>16384||!Number.isInteger(runs)||runs<1||
      extra.length||!Number.isInteger(w)||!Number.isInteger(h)||w<256||w*9!==h*16||h%2||
      flags.some(a=>!a.startsWith('--'))) throw Error(usage);
  const tl=JSON.parse(fs.readFileSync(path.join(fixture,'timeline.fixture.json'),'utf8'));
  tl.w=w; tl.h=h;
  tl.duration=Math.max(tl.duration,frames/tl.fps);
  const ffmpeg=ffmpegPath();
  if (verifyFile) return console.log(JSON.stringify(verify(ffmpeg,verifyFile,tl,frames)));
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'creorkit-kid-mv-'));
  try {
    fs.copyFileSync(path.join(fixture,'scene.js'),path.join(dir,'scene.js'));
    fs.writeFileSync(path.join(dir,'timeline.json'),JSON.stringify(tl));
    const samples=[];
    for (let i=0;i<runs;i++) {
      const target=path.join(dir,'output.mp4');
      const start=performance.now();
      execFileSync(process.execPath,[path.join(kit,'render.mjs'),'video','output.mp4','0',String(frames),...flags],
        {cwd:dir,stdio:['ignore',2,2],env:{...process.env,FFMPEG:ffmpeg},windowsHide:true});
      const seconds=(performance.now()-start)/1000;
      samples.push({seconds,renderFps:frames/seconds,...verify(ffmpeg,target,tl,frames)});
      fs.unlinkSync(target);
    }
    const times=samples.map(s=>s.seconds).sort((a,b)=>a-b);
    const median=(times[Math.floor((runs-1)/2)]+times[Math.floor(runs/2)])/2;
    console.log(JSON.stringify({w,h,fps:tl.fps,frames,flags,samples,medianSeconds:median,
      medianRenderFps:frames/median,realtimeFactor:frames/(tl.fps*median)},null,2));
  } finally {
    fs.rmSync(dir,{recursive:true,force:true});
  }
}

if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url))
  main(process.argv.slice(2)).catch(err=>{console.error(err.message);process.exitCode=1;});
