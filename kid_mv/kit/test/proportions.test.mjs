import test from 'node:test';
import assert from 'node:assert/strict';
import {stage,poseAt} from '../web/kids/index.js';
import {createCanvas} from '@napi-rs/canvas';
import {audit} from '../kids_qa.mjs';
import {checkStage} from '../preflight.mjs';
import {forepawPose,stance,stepForPose} from '../web/kids/standing.js';

test('tucked paws approach each other, the reaching paw extends without crossing the face',()=>{
  const pose={keys:[{at:1,tuck:1},{at:2,tuck:0}]};
  assert.equal(poseAt(pose,.5).tuck,.5);
  assert.equal(poseAt(pose,1.5).tuck,.5);
  for(const chin of [-220,-184,-168]){
    let previous=Infinity;
    for(let i=0;i<=60;i++){
      const [x,y]=forepawPose(chin,1,0,i/60).contact;
      assert.deepEqual(forepawPose(chin,-1,0,i/60).contact,[-x,y]);
      assert.ok(x<previous&&x>20&&y>chin);
      previous=x;
    }
    const [x,y]=forepawPose(chin,1,1).contact;
    assert.ok(x>130&&y>chin);
  }
});

test('cat and mouse move the contact with the pad while feet stay put',()=>{
  const {s}=sample('idle');
  for(const kind of ['cat','mouse']){
    const rig=s.cast.get(kind);
    for(const [tuck,effort] of [[0,0],[1,0],[0,1]]){
      rig.pose({x:0,y:0,action:'paw',tuck,effort},0,0,0);
      const {paw,chin,leftFoot,rightFoot}=rig.anchors;
      const point=forepawPose(chin.position.y,1,effort,tuck).contact;
      assert.deepEqual(paw.position.toArray(),[...point,0]);
      assert.deepEqual([leftFoot,rightFoot].map(n=>n.position.toArray().slice(0,2)),stance());
    }
  }
});

test('a walking or running pose keeps one sole planted and alternates sides',()=>{
  for(const action of ['walk','run']){
    const sides=new Set();
    for(let i=0;i<120;i++){
      const step=stepForPose({action},i/60);
      const [[x,l],[y,r]]=stance(step);
      assert.ok(x<0&&y>0);
      assert.equal(Math.max(l,r),0);
      sides.add(Math.sign(step));
    }
    assert.equal(sides.size,3);
  }
  assert.equal(stepForPose({action:'paw',stepPhase:-.72},0),-.75);
  assert.throws(()=>stepForPose({stepPhase:Infinity},0));
});

function sample(action){
  const cast={},actors={},proportions={};
  for(const [i,kind] of ['cat','mouse','child','fox','rabbit'].entries()){
    cast[kind]={kind};
    actors[kind]={action:action==='run'&&i>=2?'dance':action,x:200+i*300,y:690,scale:.75,flip:i%2===0,view:['profile','front','threeQuarter'][i%3]};
    proportions[kind]={posture:'upright',headShare:i<2?.54:.51};
  }
  const TL={duration:2,fps:30,w:1600,h:900,bpm:120,beats:[0,.5,1,1.5],lyrics:[],
    cast,proportions,shots:[{start:0,actors}]};
  return {TL,s:stage({TL,canvas:createCanvas})};
}

test('QA checks native upright drawings in different views, sizes and poses',()=>{
  for(const action of ['idle','walk','run']){
    const {TL,s}=sample(action);
    const result=audit(TL,s);
    assert.deepEqual(result.warnings.filter(w=>w.issue.startsWith('body-')),[]);
    for(const id of Object.keys(TL.cast))assert.ok(result.proportions[id].grounded>0);
  }
});

test('a reaching paw can coincide with a step without losing foot checks',()=>{
  const {TL}=sample('idle');
  const rigTL=TL.shots[0].actors.cat;
  Object.assign(rigTL,{action:'paw',stepPhase:.75});
  const s=stage({TL,canvas:createCanvas});
  const issues=()=>audit(TL,s).warnings.filter(w=>w.issue.startsWith('body-'));
  assert.deepEqual(issues(),[]);
  const update=s.update;
  s.update=t=>{update(t);s.cast.get('cat').anchors.leftFoot.position.y=0;};
  assert.ok(issues().some(w=>w.issue==='body-wrong-support-foot'));
});

test('QA and encoder preflight catch a collapsed torso and a foot below the floor',async()=>{
  const {TL,s}=sample('idle'),update=s.update;
  s.update=t=>{
    update(t);
    s.cast.get('cat').anchors.chin.position.y+=140;
    s.cast.get('mouse').anchors.leftFoot.position.y+=55;
  };
  const issues=audit(TL,s).warnings.map(w=>w.issue);
  assert.ok(issues.includes('body-head-share'));
  assert.ok(issues.includes('body-foot-height'));
  await assert.rejects(checkStage(TL,s),/body-head-share/);
});
