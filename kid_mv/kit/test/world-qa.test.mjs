import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, unlinkSync, rmdirSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createCanvas} from '@napi-rs/canvas';
import {Group} from 'three';
import {stage, tileLayer} from '../web/kids/index.js';
import {audit} from '../kids_qa.mjs';

function sample() {
  return {
    mode:'kids_mv',fps:30,duration:4,w:640,h:360,channel:'TEST',lyrics:[],beats:[0,.5,1,1.5,2,2.5,3,3.5],
    cast:{left:{kind:'fox'},right:{kind:'rabbit'}},
    world:{
      anchors:{bell:[1410,610]}, landscape:{seed:15},
      camera:[[0,500,510,1],[1,500,510,1],[2,1000,510,.9],[3,1500,510,1],[4,1500,510,1]]
    },
    performances:[
      {actor:'left',path:[[0,500,690,.7]],start:0,end:3},
      {actor:'right',path:[[1,1500,690,.7]],start:1,end:4}
    ],
    shots:[{start:0,actors:{}},{start:2,actors:{}}],
    story:{events:[
      {id:'first',actor:'left',start:0,end:2,enter:0,exit:3,height:.4},
      {id:'second',actor:'right',start:2,end:4,enter:1,exit:4,height:.4,contact:3,target:'bell'}
    ]}
  };
}
test('stage audit measures an overlapping performance, contact fallback and deterministic panorama',()=>{
  const TL=sample(), s=stage({TL,canvas:createCanvas}), report=audit(TL,s);
  assert.deepEqual(report.warnings,[]);
  const at=t=>report.samples.find(r=>r.t===t);
  assert.deepEqual(at(2).camera,[1000,510,.9]);
  assert.deepEqual(Object.keys(at(2).actors),['left','right']);
  assert.ok(at(2).actors.left.x<.4 && at(2).actors.right.x>.6);
  assert.ok(at(1).actors.left.h>.2 && at(1).actors.left.h<.5);
  assert.equal(report.contacts[0].anchor,'bounds');
  assert.equal(report.contacts[0].t,3);
  for(const f of [59,60,61,89,90,91]) assert.ok(report.samples.some(s=>s.frame===f));
});

test('auditor flags a broken join, nondeterministic stage, missed contact and oversized subject',()=>{
  const TL=sample();
  TL.story.events[0].height=.95;
  TL.story.events[1].contactAnchor='mouth';
  TL.world.anchors.bell=[1300,20];
  TL.world.camera.splice(2,0,[1.97,400,510,1]);
  const s=stage({TL,canvas:createCanvas},({cast})=>{
    let i=0;
    return ()=>{cast.get('left').root.position.x+=++i*.001;};
  });
  const issues=new Set(audit(TL,s).warnings.map(w=>w.issue));
  for(const issue of ['camera-jump','seek-mismatch','height','contact-gap']) assert.ok(issues.has(issue),issue);
});

test('unreasonable panorama extents are rejected before allocating any tiles',()=>{
  const layer=tileLayer(new Group(),()=>assert.fail('unexpected allocation'),{z:-10});
  for(const zoom of [0,-1,.00001,Infinity,NaN]) assert.throws(()=>layer(500,zoom),/panorama/);
});

test('a child cannot disappear from supervision between two storyboard samples',()=>{
  const TL=sample();
  TL.safetyReview=true;
  TL.direction={draft:false,safety:{ages:{left:'child',right:'adult'},spans:[
    {start:0,end:1,actors:['left'],hazards:[]},
    {start:1,end:3,actors:['left','right'],hazards:['boat'],caregiver:'right'},
    {start:3,end:4,actors:['right'],hazards:[]}
  ]}};
  TL.world.camera=[[0,800,510,1]];
  TL.performances[1].path=[[0,850,690,.7]];
  const s=stage({TL,canvas:createCanvas});
  const issues=()=>audit(TL,s).warnings.filter(w=>w.issue.startsWith('safety-'));
  assert.ok(issues().some(w=>w.issue==='safety-missing-observation'));
  s.safetyAt=t=>t<1||t>=3?null:{hazards:['boat'],zones:{left:'deck',right:'deck'},
    supervising:{left:'right'},lifeJackets:['left']};
  assert.deepEqual(issues(),[]);
  assert.equal(audit(TL,s).safety.hazardFrames,60);
  const observe=s.safetyAt;
  s.safetyAt=t=>t===43/30?{hazards:['boat'],zones:{},lifeJackets:[]}:observe(t);
  const missed=issues();
  assert.deepEqual(missed.map(w=>w.frame),[43,43]);
  assert.deepEqual(missed.map(w=>w.issue),['safety-supervision','safety-missing-jacket']);
  s.safetyAt=observe;
  const parent=s.cast.get('right').root.parent;
  s.cast.get('right').root.removeFromParent();
  assert.ok(issues().some(w=>w.issue==='safety-missing-caregiver'));
  parent.add(s.cast.get('right').root);
  s.cast.get('right').root.clear();
  assert.ok(issues().some(w=>w.issue==='safety-missing-caregiver'));
  assert.ok(issues().some(w=>w.issue==='safety-untracked-actor'));
});

test('CLI loads a standalone scene, writes local JSON and does not overwrite it on inspect',t=>{
  const cwd=mkdtempSync(join(tmpdir(),'kids-qa-'));
  const files=['scene.js','timeline.json','kids-qa.json'].map(name=>join(cwd,name));
  t.after(()=>{
    for(const file of files) {
      try {unlinkSync(file);} catch(e) {if(e.code!=='ENOENT')throw e;}
    }
    rmdirSync(cwd);
  });
  const TL=sample();
  TL.story.events[1].target='missing';
  writeFileSync(files[0],'export function build(ctx) {return ctx.Kids.stage(ctx)}');
  writeFileSync(files[1],JSON.stringify(TL));
  const cmd=fileURLToPath(new URL('../kids_qa.mjs',import.meta.url));
  const run=(...args)=>spawnSync(process.execPath,[cmd,...args],{cwd,encoding:'utf8'});
  const strict=run('--strict');
  assert.equal(strict.status,1,strict.stderr);
  const json=readFileSync(files[2],'utf8');
  assert.equal(JSON.parse(json).warnings[0].issue,'unresolved-contact');
  const inspect=run('inspect','2','1.125');
  assert.equal(inspect.status,0,inspect.stderr);
  assert.deepEqual(JSON.parse(inspect.stdout).map(row=>row.t),[2,1.125]);
  assert.equal(readFileSync(files[2],'utf8'),json);
});
