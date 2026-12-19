import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {stage,mouths,animalKinds,validate} from '../web/kids/index.js';
import {audit} from '../kids_qa.mjs';

function timeline(lipSync,cast,actors,mouthCues){
  return {w:1600,h:900,duration:2,beats:[0,.5,1,1.5],music:{lipSync},
    cast,shots:[{start:0,actors}],mouthCues,lyrics:[],poseFps:4};
}
const pose={x:400,y:630,action:'sing',mouth:'wide',mood:'joy'};
const cue=(actor,start=.07,end=.14,shape='wide')=>({actor,start,end,shape});
const cell=rig=>rig.body.children.find(m=>m.isMesh&&m.visible).material.map.image.data;
const childMouth=rig=>mouths[rig.anchors.mouth.children[0].children.findIndex(m=>m.visible)];

test('QA checks the speaking character on the displayed frame and respects authored rests',()=>{
  const TL=timeline(true,{a:{kind:'child'}},{a:pose},[cue('a',.2,.6)]);
  TL.fps=60;
  TL.lipSyncReport={};
  TL.vocalEvents=[{actor:'a',start:.2,end:.6,line:1,word:1},
    {actor:'a',start:.8,end:1,line:1,word:2},
    {actor:'a',start:1.2,end:1.5,line:1,word:3,manualOverride:true}];
  const report=audit(TL,stage({TL,canvas:createCanvas}));
  assert.equal(report.vocalFrames,3);
  assert.deepEqual(report.warnings.map(w=>[w.issue,w.word]),[['singer-mouth-closed',2]]);
});

test('invalid lipSync flags are rejected before rendering',()=>{
  for(const option of ['true',[],null,{enabled:1}]){
    const TL=timeline(option,{kid:{kind:'child'}},{kid:pose},[]);
    assert.throws(()=>validate(TL),/music\.lipSync/);
  }
});

test('a short phrase between held poses uses the exact song time, even after a turn or reverse seek',()=>{
  const TL=timeline({}, {a:{kind:'child'},b:{kind:'rabbit'}},{a:pose,b:pose},
    [cue('a'),cue('b',.10,.16,'o'),cue('a',.14,.15,'open')]);
  const calls=[];
  const scene=stage({TL,canvas:createCanvas},({cast,lipAt})=>{
    const rig=cast.get('a'),draw=rig.pose;
    rig.pose=(a,t,beat,u,lip)=>{
      calls.push([a.mouth,lip]);
      // Even a captured original drawing cannot override a vocal cue.
      draw({...a,mouth:'smile'},t,beat,u,'smile');
    };
    return ({t})=>{
      assert.equal(lipAt('a',t),rig.lip);
      rig.pose({...pose,view:'profile'},t+.5,0,0,'wide');
    };
  });
  const a=scene.cast.get('a'), b=scene.cast.get('b');
  for(const [t,left,right] of [[.069,'rest','rest'],[.07,'wide','rest'],[.1,'wide','o'],
    [.14,'open','o'],[.15,'rest','o'],[.16,'rest','rest'],[.09,'wide','rest']]){
    calls.length=0;
    scene.update(t);
    assert.deepEqual(calls,[[left,left],[left,left]]);
    assert.equal(childMouth(a),left);
    assert.equal(childMouth(b),right);
    assert.equal(scene.lipAt('b',t),right);
  }
  a.pose(pose,.8,0,0,'wide');
  assert.equal(childMouth(a),'rest');
  assert.equal(pose.mouth,'wide');
});

test('eating, yawning, sleeping, crowing and roaring retain their pose but expose different mouth pixels',()=>{
  const cast={},actors={},cues=[];
  for(const [id,kind] of Object.entries({eat:'pig',yawn:'pig',sleep:'pig',crow:'rooster',roar:'dinosaur'})){
    cast[id]={kind};
    actors[id]={...pose,action:id,effort:1};
    cues.push(cue(id));
  }
  const scene=stage({TL:timeline(true,cast,actors,cues),canvas:createCanvas});
  for(const [id,rig] of scene.cast){
    scene.update(.04);
    const rest=cell(rig),head=rig.point('head');
    scene.update(.09);
    assert.equal(rig.lip,'wide');
    assert.deepEqual(rig.point('head'),head);
    assert.notEqual(Buffer.compare(rest,cell(rig)),0,id);
    scene.update(.18);
    assert.equal(cell(rig)===rest,true,id+' reuses its closed texture');
  }
});

test('joint rig trusts cues over action effort and honors a silent gap',()=>{
  const TL=timeline({enabled:true},{r:{kind:'rooster',style:'rig'}},
    {r:{...pose,action:'crow',effort:1}},[cue('r')]);
  const scene=stage({TL,canvas:createCanvas}), r=scene.cast.get('r');
  const head=r.point('head');
  assert.equal(r.anchors.mouth.position.y,0);
  scene.update(.1);
  assert.ok(r.anchors.mouth.position.y>0);
  assert.deepEqual(r.point('head'),head);
  scene.update(.14);
  assert.equal(r.anchors.mouth.position.y,0);
});

test('every animal exposes the repeated syllables with a separate closure and bounded drawing count',()=>{
  const cast={},actors={},cues=[];
  for(const kind of animalKinds){
    cast[kind]={kind};
    actors[kind]={...pose,vocal:1};
    for(const [i,shape] of ['o','open','wide'].entries()){
      cues.push(cue(kind,.02+.07*i,.065+.07*i,shape));
    }
  }
  const scene=stage({TL:timeline(true,cast,actors,cues),canvas:createCanvas});
  const neutral=new Map([...scene.cast].map(([id,r])=>[id,cell(r)]));
  for(let frame=0;frame<15;frame++){
    const t=frame/60;
    scene.update(t);
    for(const [id,r] of scene.cast){
      const singing=cues.some(c=>c.actor===id && c.start<=t && t<c.end);
      assert.equal(Buffer.compare(neutral.get(id),cell(r))!==0,singing,id+' at '+t);
      assert.ok(r.body.children.filter(n=>n.isMesh).length<=3);
    }
  }
});

test('an omitted lipSync setting preserves legacy mood and action fallbacks',()=>{
  const TL=timeline(undefined,{kid:{kind:'child'},r:{kind:'rooster',style:'rig'}},
    {kid:pose,r:{...pose,action:'crow',effort:1}},[]);
  const scene=stage({TL,canvas:createCanvas});
  assert.equal(childMouth(scene.cast.get('kid')),'wide');
  assert.ok(scene.cast.get('r').anchors.mouth.position.y>0);
});

test('explicitly disabling lipSync silences old cues and action fallbacks',()=>{
  for(const option of [false,{enabled:false}]){
    const TL=timeline(option,{kid:{kind:'child'},r:{kind:'rooster',style:'rig'}},
      {kid:pose,r:{...pose,action:'crow',effort:1}},[cue('kid'),cue('r')]);
    const scene=stage({TL,canvas:createCanvas});
    scene.update(.1);
    assert.equal(childMouth(scene.cast.get('kid')),'rest');
    assert.equal(scene.cast.get('r').anchors.mouth.position.y,0);
    assert.equal(scene.lipAt('kid',.1),'rest');
  }
});
