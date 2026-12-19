import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {animal,animalKinds,animalActions} from '../web/kids/animals.js';
import {painter} from '../web/kids/paint.js';
import {stage} from '../web/kids/index.js';

function make(kind){
  const parent=new Group();parent.scale.y=-1;
  return animal(parent,painter(createCanvas),15,{kind});
}
const base={x:500,y:723,scale:.77};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

test('all animals have seekable poses, mirrored profiles and finite joint transforms',()=>{
  assert.throws(()=>make('unknown'),/Unknown animal/);
  for(const kind of animalKinds){
    const rig=make(kind);
    function snap(pose,t=1.78){
      rig.pose({...base,...pose},t,t*2);
      const m=[];
      rig.root.parent.updateMatrixWorld(true);
      rig.root.traverseVisible(n=>m.push(...n.matrixWorld.elements));
      assert.ok(m.every(Number.isFinite));
      return m;
    }
    const initial=snap({view:'threeQuarter'});
    for(const [i,action] of animalActions.entries())snap({action,view:'profile',facing:-1},i/5);
    assert.equal(rig.eyes[1].parent.visible,false);
    const second=snap({view:'threeQuarter'});
    assert.equal(second.length,initial.length,kind);
    for(let j=0;j<initial.length;j++)assert.equal(second[j],initial[j],kind+' transform '+j);
    snap({view:'profile'});const nose=rig.point('mouth');
    snap({view:'profile',flip:true});const flipped=rig.point('mouth');
    assert.ok(nose.x>base.x&&Math.abs(flipped.x+nose.x-2*base.x)<1e-6);
    assert.equal(nose.y,flipped.y);
  }
});

test('cat reaches the same relative yarn surface at different scales, even facing left',()=>{
  const rig=make('cat');
  for(const scale of [.47,1.4])for(const facing of [-1,1])for(const view of ['profile','front','threeQuarter']){
    const target={x:base.x+155*facing*scale,y:base.y-65*scale};
    const pose={...base,view,scale,facing,action:'paw',effort:1,target};
    rig.pose(pose,2,5);
    assert.ok(distance(rig.point('paw'),target)<1e-6,view);
    rig.pose({...pose,effort:0},2,5);
    assert.ok(distance(rig.point('paw'),target)>20);
  }
});

test('crow extends the neck while keeping feet planted, sleep keeps eyes closed',()=>{
  const rig=make('rooster');
  const a={...base,view:'threeQuarter',action:'crow'};
  rig.pose({...a,effort:0},1,0);
  const head=rig.point('head'),foot=rig.point('rightFoot');
  rig.pose({...a,effort:1},1.25,.5);
  assert.ok(rig.point('head').y<head.y-15);
  assert.deepEqual(rig.point('rightFoot'),foot);
  const pig=make('pig');
  pig.pose({...base,action:'sleep'},1,2);
  assert.ok(pig.lids.every(l=>l.visible));
  pig.pose({...base,action:'yawn',effort:1},1,2);
  assert.ok(pig.point('head').y<base.y-180);
});

test('vocal peaks change the mouth independently of blink timing',()=>{
  const rig=make('duck');
  let length=0,count=0;
  for(let i=0;i<300;i++){
    const t=i/30;
    rig.pose({...base,vocal:0},t,t*2);
    const before=rig.point('mouth').y,open=rig.eyes[0].visible;
    rig.pose({...base,vocal:1},t,t*2);
    assert.equal(rig.eyes[0].visible,open);
    assert.ok(rig.point('mouth').y>before);
    if(!open)length++;
    else if(length){assert.ok(length>=3);count++;length=0}
  }
  assert.ok(count>=2);
});

test('stage passes an action, a keyframed effort and a mouth cue to the animal',()=>{
  const TL={mode:'kids_mv',w:1600,h:900,duration:4,lyrics:[],beats:[0,.5,1,1.5,2],
    cast:{kitten:{kind:'cat',style:'rig'}},mouthCues:[{actor:'kitten',shape:'open',start:.4,end:1.3}],
    shots:[{start:0,actors:{kitten:{x:400,y:720,action:'paw',effort:0,
      target:[555,655],keys:[{at:1,effort:1}]}}}]};
  const scene=stage({TL,canvas:createCanvas}),cat=scene.cast.get('kitten');
  const at=t=>{scene.update(t);return cat.point('paw')};
  const contact={x:555,y:655};
  assert.ok(distance(at(0),contact)>40);
  assert.ok(distance(at(1),contact)<1e-6);
  assert.ok(cat.anchors.mouth.position.y>0);
  assert.ok(distance(at(.5),contact)>10);
  at(2);assert.equal(cat.anchors.mouth.position.y,0);
});
