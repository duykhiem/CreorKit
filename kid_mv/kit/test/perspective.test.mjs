import test from 'node:test';
import assert from 'node:assert/strict';
import {depthFactor,projectPose} from '../web/kids/perspective.js';
import {stage} from '../web/kids/index.js';
import {createCanvas} from '@napi-rs/canvas';
import {audit} from '../kids_qa.mjs';

const perspective={nearY:700,horizonY:200,actors:{
  m:{height:510,ground:[[0,450],[2,700],[4,450]]},
  k:{height:300,ground:[[0,700]]}
},pairs:[{adult:'m',child:'k'}]};

test('moving toward the camera increases size, retreat reverses it, lift is independent',()=>{
  const size=t=>projectPose(perspective,'m',t,{y:100,lift:40},360);
  assert.equal(depthFactor(perspective,450),.5);
  assert.equal(size(0).scale*2,size(2).scale);
  assert.equal(size(0).y,430);
  assert.equal(size(2).y,660);
  assert.deepEqual(size(1),size(3));
  assert.ok(size(0).scale<size(1).scale && size(1).scale<size(2).scale);
  const original={scale:1.2,y:500};
  assert.equal(projectPose(perspective,'other',0,original,360),original);
});

test('stage enforces family scale on custom poses, QA detects a later override',()=>{
  const TL={perspective,cast:{m:{kind:'cat'},k:{kind:'cat'}},beats:[0,.5],bpm:120,
    w:1600,h:900,fps:30,duration:4,lyrics:[],shots:[{start:0,actors:{m:{x:1000,y:700},k:{x:550,y:700}}}]};
  const s=stage({TL,canvas:createCanvas},({cast})=>({t})=>{
    for(const [id,rig] of cast)rig.pose({x:id==='m'?1000:550,y:700,scale:1},t,0,0);
  });
  const m=s.cast.get('m').root, k=s.cast.get('k').root;
  s.update(0);
  assert.equal(m.position.y,450);
  assert.ok(m.scale.y<k.scale.y);
  s.update(2);
  assert.ok(Math.abs(m.scale.y/k.scale.y-1.7)<1e-6);
  const findings=()=>audit(TL,s).warnings.filter(w=>w.issue.startsWith('perspective-'));
  assert.deepEqual(findings(),[]);
  const update=s.update;
  s.update=t=>{update(t);m.scale.copy(k.scale)};
  assert.ok(findings().some(w=>w.issue==='perspective-family'));
});
