import test from 'node:test';
import assert from 'node:assert/strict';
import {OrthographicCamera, Vector3} from 'three';
import {createWorld, frameSubjects, handoff, handoffCamera, inspectFrame, parallax} from '../web/kids/world.js';

const close=(x,y,eps=1e-6)=>assert.ok(Math.abs(x-y)<eps, x+' vs '+y);

test('continuous monotone travel across uneven times with no zoom overshoot, independent of seek order',()=>{
  const keys=[[0,-1200,540,.7],[.25,-60,405,1.2],[2.5,390,405,1.22],[3,1500,670,.91]];
  const {cameraAt}=createWorld({camera:keys});
  for (const [t,...frame] of keys) assert.deepEqual(cameraAt(t),frame);
  const sample=cameraAt(.3);
  assert.deepEqual(cameraAt(55),keys.at(-1).slice(1));
  assert.deepEqual(cameraAt(-1),keys[0].slice(1));
  assert.deepEqual(cameraAt(.3),sample);
  for (let i=1;i<keys.length;i++) {
    const [start,...a]=keys[i-1], [end,...b]=keys[i];
    let prev=a;
    for(let k=1;k<=80;k++) {
      const frame=cameraAt(start+(end-start)*k/80);
      frame.forEach((v,j)=>{
        assert.ok(v>=Math.min(a[j],b[j])-1e-8 && v<=Math.max(a[j],b[j])+1e-8);
        assert.ok((v-prev[j])*(b[j]-a[j])>=-1e-8);
      });
      prev=frame;
    }
  }
  const t=2.5, dt=1e-6;
  const speed=(a,b)=>(cameraAt(b)[0]-cameraAt(a)[0])/dt;
  assert.ok(speed(t-dt,t)>0);
  close(speed(t-dt,t),speed(t,t+dt),.05);
});

test('deliberate hold, cut and stop do not anticipate the next setup',()=>{
  const {cameraAt}=createWorld({camera:[
    [0,0,100,1], {at:1,x:60,y:100,stop:true}, [2,80,100,1],
    {at:3,x:2400,y:500,zoom:1.8,cut:true}, [4,2500,540,1.9]
  ]});
  close(cameraAt(.99999)[0],60);
  close(cameraAt(1.00001)[0],60);
  assert.deepEqual(cameraAt(2.99999),[80,100,1]);
  assert.deepEqual(cameraAt(3),[2400,500,1.8]);
  close(cameraAt(3.00001)[0],2400);
});

test('subject height target yields to bounding box and margins, including a two-actor reveal',()=>{
  const a={id:'a',x:0,y:500,w:200,h:180}, b={id:'b',x:2000,y:600,w:160,h:210};
  const solo=frameSubjects([a],{ratio:.4});
  assert.deepEqual(solo,[0,500,2]);
  const wide=frameSubjects([a,b],{ratio:.4});
  assert.ok(wide[2]<1);
  assert.deepEqual(inspectFrame(wide,[a,b]),[]);
  assert.deepEqual(inspectFrame(solo,[a,b]).map(w=>[w.id,w.issue]),[['b','edge']]);
  assert.equal(inspectFrame([0,500,3.5],[a])[0].issue,'large');
  const world=createWorld({
    anchors:{door:[1980,600]},
    camera:[{at:0,subjects:[a,{anchor:'door',dx:20,w:160,h:210}],ratio:.4},
      {at:1,anchor:'door',dy:-150,zoom:1.25}]
  });
  assert.deepEqual(world.point('door',20),[2000,600]);
  assert.deepEqual(world.cameraAt(0),wide);
  const cam=new OrthographicCamera(-800,800,450,-450,.1,2000);
  assert.deepEqual(world.apply(cam,1),[1980,450,1.25]);
  const p=new Vector3(1980,-450,0).project(cam);
  close(p.x,0);close(p.y,0);
  assert.deepEqual(parallax(world.cameraAt(1),0),[1180,0]);
  assert.deepEqual(parallax(world.cameraAt(1),1),[0,0]);
  close(parallax(world.cameraAt(1),1.1)[0],-118);
});

test('overlap keeps one prop in view during the next cue and returns local time relative to singing',()=>{
  const {window}=createWorld({windows:[
    {id:'red',start:0,end:4,tail:2},{id:'blue',start:4,end:8,lead:2}
  ]});
  assert.equal(window('red',3).phase,'active');
  assert.deepEqual(window('blue',3),{visible:true,local:-1,phase:'enter',weight:.5});
  assert.equal(window('blue',4).phase,'active');
  assert.equal(window('red',4).weight,1);
  assert.equal(window('red',5).phase,'exit');
  assert.equal(window('blue',6).weight,1);
  assert.equal(window('red',6).visible,false);
  assert.equal(window('blue',8).weight,0);
  assert.equal(createWorld({windows:{lamp:{start:1,end:3}}}).window('lamp',1).weight,1);
});

test('handoff can follow a moving subject through an off-center group view',()=>{
  const a=[0,400,1.5], b=[900,600,1.75], wide=[700,510,.85];
  const frame=t=>handoffCamera(t,1,3,a,b,wide);
  assert.equal(handoff(2,1,3),.5);
  assert.deepEqual(frame(-1),a);
  assert.deepEqual(frame(2),wide);
  assert.deepEqual(frame(4),b);
  assert.ok(frame(2.001)[0]-frame(1.999)[0]>.1);
  assert.deepEqual(handoffCamera(2,1,3,a,b),[450,500,1.625]);
  for (let i=0;i<100;i++) {
    const [x,y,z]=frame(1+i/50);
    assert.ok(x>=0 && x<=900 && y>=400 && y<=600 && z>=.85 && z<=1.75);
  }
});

test('invalid anchors, timing, dimensions and zoom fail before rendering',()=>{
  for (const data of [
    {anchors:{bad:[0]}}, {camera:[{at:0,anchor:'missing'}]},
    {camera:[]}, {camera:[[1,0,0,1],[1,400,0,1]]}, {camera:[[0,0,0,0]]},
    {windows:{bird:{start:0,end:3,lead:-.2}}},
    {windows:[{id:'a',start:0,end:1},{id:'a',start:2,end:3}]},
    {camera:[{at:0,subjects:[{x:0,y:0,h:-1}]}]}
  ]) assert.throws(()=>createWorld(data),/world/);
  assert.throws(()=>frameSubjects([{x:0,y:0,h:100}],{padding:.5}));
  assert.throws(()=>handoff(0,1,1));
  assert.throws(()=>createWorld().window('missing',1));
});
