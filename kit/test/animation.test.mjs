import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group, Vector3} from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {painter} from '../web/kids/paint.js';
import {character} from '../web/kids/cast.js';
import {stage} from '../web/kids/index.js';
import {animate, motions, reachHand, targetAt, validateAnimation} from '../web/kids/animation.js';

const root=new Group();
root.scale.y=-1;
const rig=character(root,painter(createCanvas),20,{kind:'child'});
const actor={x:800,y:710};
const frame=(config,local,shot={})=>{
  const beat=local*2;
  rig.pose(config,local,beat,local/4);
  animate(rig,config,{actor:config,local,beat,shot});
  return [rig.body.position.y,rig.body.rotation.z,rig.head.position.y,rig.head.rotation.z,
    ...rig.arms.flatMap(a=>[a.arm.rotation.z,a.elbow.rotation.z])];
};
function palm(side){
  const hand=rig.anchors[side?'rightHand':'leftHand'];
  return root.worldToLocal(hand.getWorldPosition(new Vector3()));
}

test('all motions seek identically across shuffled times, without disturbing the planted feet',()=>{
  for (const name of motions) {
    const config={...actor,clips:[{name,start:0,end:4}]};
    const base=frame(actor,1.125);
    const foot=rig.legs[1].getWorldPosition(new Vector3());
    const pose=frame(config,1.125);
    assert.ok(pose.every(Number.isFinite),name);
    assert.notDeepEqual(pose,base,name);
    assert.ok(foot.distanceTo(rig.legs[1].getWorldPosition(new Vector3()))<1e-7);
    frame(config,3.8); frame(config,0);
    assert.deepEqual(frame(config,1.125),pose,name);
    assert.deepEqual(frame(config,4),frame(actor,4));
  }
});

test('two fully overlapping envelopes crossfade without losing weight or overriding keyed arms',()=>{
  const a={name:'wave',start:0,end:2.25}, b={name:'cheer',start:1.75,end:4};
  const single=c=>frame({...actor,clips:[c]},2)[6];
  const both={...actor,clips:[a,b]};
  assert.ok(Math.abs(frame(both,2)[6]-(single(a)+single(b))/2)<1e-9);
  assert.equal(frame({...both,rightArm:.25},2)[6],.25);
  for (const edge of [1.75,2.25]) {
    const before=frame(both,edge-1e-6),after=frame(both,edge+1e-6);
    assert.ok(before.every((v,i)=>Math.abs(after[i]-v)<1e-4));
  }
});

test('IK follows stage coordinates despite actor mirroring, scale, rotation and moving target',()=>{
  const shot={targets:{bell:[{at:0,x:890,y:552},{at:2,x:906,y:546}]}};
  const config={...actor,flip:true,scale:.86,action:'dance',
    clips:[{name:'sway',start:0,end:3}],
    reaches:[{hand:'left',start:0,end:3,target:'bell'}]};
  for (const t of [1,1.6,.73,2.5,.2,1]) {
    const xy=targetAt(shot,'bell',t);
    frame(config,t,shot);
    assert.ok(palm(0).distanceTo(new Vector3(...xy,0))<1e-7);
  }
  assert.deepEqual(targetAt(shot,'bell',1),[898,549]);
  assert.deepEqual(targetAt(shot,'bell',2.5),[906,546]);
});

test('an impossible reach clamps at both anatomical limits and never scales the bones',()=>{
  frame(actor,0);
  const shoulder=root.worldToLocal(rig.arms[1].arm.getWorldPosition(new Vector3()));
  assert.equal(reachHand(rig,'right',[1700,0]),false);
  assert.ok(Math.abs(palm(1).distanceTo(shoulder)-95)<1e-7);
  assert.equal(reachHand(rig,'right',[shoulder.x,shoulder.y]),false);
  assert.ok(Math.abs(palm(1).distanceTo(shoulder)-11)<1e-7);
  assert.equal(reachHand(rig,'right',[925,520]),true);
  assert.ok(palm(1).distanceTo(new Vector3(925,520,0))<1e-7);
});

test('shot-local timing, invalid targets, triple overlaps and two hands',()=>{
  const track={start:0,end:1,name:'bow'};
  const reach={start:.5,end:2,target:'bell',hand:'left'};
  function verify(data,targets={bell:[700,530]}){
    validateAnimation({duration:7,shots:[{start:3,targets,actors:{may:{...actor,...data}}}]});
  }
  verify({clips:[track],reaches:[reach,{...reach,hand:'right'}]});
  for (const bad of [
    {clips:[{...track,name:'bad'}]}, {clips:[{...track,end:4.1}]},
    {clips:[track,{...track,start:.3,end:2},{...track,start:.5,end:3}]},
    {reaches:[reach,reach]}, {reaches:[{...reach,bend:0}]},
    {reaches:[{...reach,hand:'near'}]}, {reaches:[{...reach,target:'missing'}]},
    {reaches:[{...reach,target:[NaN,0]}]}, {reaches:[{...reach,fade:-.3}]}
  ]) assert.throws(()=>verify(bad));
  assert.throws(()=>verify({}, {bad:[{at:1,x:0,y:0},{at:.5,x:1,y:1}]}));
});

test('documented bell scene integrates with the stage after an earlier shot',()=>{
  const guide=readFileSync(new URL('../../docs/kids-animation.md', import.meta.url),'utf8');
  const shot=JSON.parse(guide.split('```json')[1].split('```')[0]);
  shot.start=2;
  const TL={w:640,h:360,cast:{may:{kind:'child'}},beats:[0,.5],duration:6,
    shots:[{start:0,actors:{may:actor}},shot],lyrics:[]};
  const world=stage({TL,canvas:createCanvas});
  for(const t of [3.25,3,2.95,3.29]){
    world.update(t);
    const hand=world.cast.get('may').anchors.rightHand.getWorldPosition(new Vector3());
    const target=new Vector3(...targetAt(shot,'bell',t-2),0);
    assert.ok(world.root.worldToLocal(hand).distanceTo(target)<1e-7);
  }
});
