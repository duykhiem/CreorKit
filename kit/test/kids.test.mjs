import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas} from '@napi-rs/canvas';
import {Vector3} from 'three';
import {beatAt,poseAt,stage,validate} from '../web/kids/index.js';

const template=JSON.parse(readFileSync(new URL('../../examples/kids-mv/song.json',import.meta.url),'utf8'));
const TL={...template,w:640,h:360,channel:'TEST',beats:Array.from({length:32},(_,i)=>i/2)};
test('beat interpolation follows nonuniform anchors and extrapolates on the ends',()=>{
  const beats=[.5,1,1.75];
  assert.equal(beatAt(0,beats),-1);
  assert.equal(beatAt(1.375,beats),1.5);
  assert.equal(beatAt(2.5,beats),3);
  assert.equal(beatAt(.75,[.25],120),1);
});
test('pose curves and expression changes can be sampled out of order',()=>{
  const a={lookY:1,mood:'smile',keys:[{at:1,lookY:-1,mood:'joy'},{at:2,lookY:0}]};
  assert.equal(poseAt(a,2).mood,'joy');
  assert.equal(poseAt(a,.5).lookY,0);
  assert.equal(poseAt(a,.99).mood,'smile');
  assert.equal(poseAt(a,1.5).lookY,-.5);
  assert.equal(a.lookY,1);
});
test('bad actor, joint, camera and mouth tracks fail early',()=>{
  validate(TL);
  for(const bad of [{actors:{unknown:{}}},{camera:[0,0,0]},{actors:{dot:{x:0,y:0,keys:[{at:1,tilt:'left'}]}}}]){
    assert.throws(()=>validate({...TL,shots:[{...TL.shots[0],...bad}]}));
  }
  const cue={start:1,end:2,actor:'dot',shape:'o'};
  assert.throws(()=>validate({...TL,mouthCues:[cue,cue]}));
});
test('shot boundaries, planted foot, hand contact and reverse seek',()=>{
  const world=stage({TL,canvas:createCanvas});
  function position(node){return node.getWorldPosition(new Vector3());}
  const leaf=world.cast.get('leaf'), dot=world.cast.get('dot');
  world.update(0);
  const foot=position(leaf.legs[0]);
  world.update(.22);
  assert.ok(foot.distanceTo(position(leaf.legs[0]))<1e-6);
  assert.equal(world.update(4).shot,TL.shots[1]);
  assert.equal(leaf.root.visible,false);
  const gap=()=>dot.arms.map(a=>a.elbow.localToWorld(new Vector3(0,42,0)))
    .reduce((a,b)=>a.distanceTo(b));
  assert.ok(gap()<56);
  world.update(4.25);
  assert.ok(gap()>130);
  function snapshot(t){
    world.update(t);
    world.root.updateMatrixWorld(true);
    const list=[];
    world.root.traverseVisible(n=>list.push(n.matrixWorld.toArray()));
    return [list,world.cam.zoom];
  }
  const pose=snapshot(9.375);
  snapshot(15);snapshot(0);
  assert.deepEqual(snapshot(9.375),pose);
  assert.equal(world.sets.get('veranda').set.visible,true);
  assert.equal(world.sets.get('orchard').set.visible,false);
});
