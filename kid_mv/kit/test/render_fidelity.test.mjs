import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
import {ffmpegPath} from '../video_encoder.mjs';
import {verifyPackets} from '../../tools/benchmark_render.mjs';

const cli=fileURLToPath(new URL('../render.mjs',import.meta.url));
const fixture=fileURLToPath(new URL('./fixtures/benchmark-render/',import.meta.url));

function project(t){
  let ff;
  try{ff=ffmpegPath()}catch{t.skip('FFmpeg unavailable');return}
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'creor-frames-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  const opts={cwd,encoding:'utf8',timeout:60000,windowsHide:true,env:{...process.env,FFMPEG:ff}};
  const tl=JSON.parse(fs.readFileSync(path.join(fixture,'timeline.fixture.json'),'utf8'));
  Object.assign(tl,{w:640,h:360,channel:'Đồng cỏ',lyrics:[
    {start:1.9,end:2.5,text:'Bướm vàng',words:[
      {text:'Bướm',start:1.9,end:2},{text:'vàng',start:2,end:2.5}
    ]}
  ],music:{karaoke:true}});
  tl.shots[0].callout={actor:'fox',text:'Ồ!'};
  fs.writeFileSync(path.join(cwd,'timeline.json'),JSON.stringify(tl));
  fs.copyFileSync(path.join(fixture,'scene.js'),path.join(cwd,'scene.js'));
  const render=(name,...flags)=>{
    const r=spawnSync(process.execPath,[cli,'video',name,'111','136',...flags],opts);
    assert.equal(r.status,0,r.error?.message||r.stderr);
    const inspect=(...args)=>execFileSync(ff,['-v','error','-xerror','-i',name,...args,'-'],opts);
    verifyPackets(inspect('-c','copy','-f','framecrc'),tl,25);
    return inspect('-f','framemd5').split(/\r?\n/).filter(line=>line.startsWith('0,'));
  };
  return {render,cwd,opts};
}

test('pixel comparison against full canvas across a cut, Vietnamese text and camera movement',t=>{
  const p=project(t);if(!p)return;
  const frames=p.render('verified.mp4','--verify-overlay');
  assert.equal(frames.length,25);
});

test('parallel CPU output decodes identically to one job including an odd last frame',t=>{
  const p=project(t);if(!p)return;
  const single=p.render('single.mp4','--cpu','--jobs=1');
  assert.equal(single.length,25);
  assert.deepEqual(p.render('parallel.mp4','--cpu','--jobs=2'),single);
});

test('a worker failing mid-render cannot replace the previous output',t=>{
  const p=project(t);if(!p)return;
  const dest=path.join(p.cwd,'previous.mp4');
  fs.writeFileSync(path.join(p.cwd,'timeline.json'),JSON.stringify({mode:'kid_mv',w:320,h:180,duration:1,fps:60}));
  fs.writeFileSync(dest,'untouched');
  fs.writeFileSync(path.join(p.cwd,'scene.js'),`
    export function build({THREE}){
      const cam=new THREE.OrthographicCamera(-1,1,1,-1,.1,10);
      return {cam,root:new THREE.Group(),cast:new Map(),overlay(){},update(t){
        if(Math.round(t*60)===3)throw Error('Simulated scene failure');
      }};
    }`);
  const r=spawnSync(process.execPath,[cli,'video','previous.mp4','0','9','--cpu','--jobs=2'],p.opts);
  assert.ifError(r.error);
  assert.notEqual(r.status,0);
  assert.match(r.stderr,/Simulated scene failure/);
  assert.equal(fs.readFileSync(dest,'utf8'),'untouched');
  assert.ok(!fs.readdirSync(p.cwd).some(f=>f.startsWith('.creor-video-')));
});
