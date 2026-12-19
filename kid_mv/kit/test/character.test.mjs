import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, Vector3} from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {painter} from '../web/kids/paint.js';
import {character, views, validateCharacter} from '../web/kids/cast.js';
import {poseAt, validate} from '../web/kids/index.js';

const position=node=>node.getWorldPosition(new Vector3());
const rigFor=actor=>character(new Group(),painter(createCanvas),20,actor);

test('angles swap drawings, reposition sockets and survive a reverse seek for every kind',()=>{
  for(const [i,kind] of ['child','fox','rabbit'].entries()){
    const rig=rigFor({kind,outfit:['overalls','plain','stripes'][i],accessory:['bow','cap','glasses'][i]});
    function sample(view){
      rig.pose({x:412,y:740,view,scale:.92,action:'wave'},1,.321,0);
      const drawing=rig.head.children.find(node=>node.visible&&node.renderOrder===27);
      return {drawing:drawing.material.map.uuid, eyes:rig.eyes.filter(e=>e.visible).length,
        mouth:position(rig.anchors.mouth), hand:position(rig.anchors.rightHand)};
    }
    const [front,quarter,side]=views.map(sample);
    assert.deepEqual([front.eyes,quarter.eyes,side.eyes],[2,2,1]);
    assert.equal(new Set([front.drawing,quarter.drawing,side.drawing]).size,3);
    assert.ok(front.mouth.x<quarter.mouth.x && quarter.mouth.x<side.mouth.x);
    assert.deepEqual(sample('front'),front);
  }
});

test('hand and foot anchors are local to the moving joints, even after a flip',()=>{
  const rig=rigFor({kind:'child',hairstyle:'short',view:'threeQuarter'});
  const pose={x:730,y:680,scale:1.35,action:'wave',mood:'wink'};
  rig.pose(pose,1,.3,0);
  const hand=position(rig.anchors.rightHand);
  assert.equal(rig.lids[0].visible,true);
  assert.equal(rig.eyes[1].visible,true);
  rig.pose({...pose,flip:true},1,.3,0);
  assert.ok(Math.abs(hand.x+position(rig.anchors.rightHand).x-1460)<1e-8);
  assert.deepEqual(position(rig.anchors.leftFoot),rig.legs[0].localToWorld(new Vector3(-4,101,0)));
  rig.arms[1].elbow.rotation.z+=.4;
  assert.deepEqual(position(rig.anchors.rightHand),rig.arms[1].elbow.localToWorld(new Vector3(0,42,0)));
});

test('validate wardrobe and view before drawing',()=>{
  validateCharacter({kind:'child',hairstyle:'bob',accessory:'glasses',outfit:'overalls'});
  for(const field of ['hairstyle','view','accessory','outfit']){
    assert.throws(()=>validateCharacter({kind:'child',[field]:'unknown'},'linh'),new RegExp('linh[.]'+field));
  }
  assert.throws(()=>validateCharacter({kind:'fox',hairstyle:'bob'}),/hairstyle/);
});

test('scene keyframes hold each view until the next drawing',()=>{
  const a={x:400,y:710,view:'front',keys:[{at:.4,view:'threeQuarter'},{at:1,view:'profile'}]};
  const tl={w:960,h:540,duration:2,cast:{na:{kind:'child'}},shots:[{start:0,actors:{na:a}}]};
  validate(tl);
  assert.equal(poseAt(a,1).view,'profile');
  assert.equal(poseAt(a,.9).view,'threeQuarter');
  assert.equal(poseAt(a,.39).view,'front');
  a.keys[1].view='unknown';
  assert.throws(()=>validate(tl),/view/);
});
