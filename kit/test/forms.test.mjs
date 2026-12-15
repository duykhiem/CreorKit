import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import * as M from '../web/parts.js';
import {modelLoader} from '../web/assets.js';

test('label stays on the selected point through parent transforms and reverse playback',()=>{
  const pivot=new T.Group(), shaft=new T.Group();
  pivot.add(shaft);
  shaft.position.x=1;
  const point=M.anchor(shaft,[.5,0,0]);
  assert.deepEqual(point(),[1.5,0,0]);
  pivot.rotation.z=Math.PI/2;
  pivot.position.y=1;
  pivot.scale.setScalar(2);
  assert.ok(new T.Vector3(...point()).distanceTo(new T.Vector3(0,4,0))<1e-7);
  pivot.rotation.z=0;
  assert.deepEqual(point(),[3,1,0]);
});

test('section has real thickness and open sector',()=>{
  const m=M.shellArc(1,.8,.4,'#cccccc',{start:Math.PI/2,sweep:Math.PI});
  const bounds=new T.Box3().setFromObject(m);
  assert.ok(bounds.max.x<1e-6 && bounds.min.x<-.99);
  assert.ok(Math.abs(bounds.max.z-.4)<1e-6);
  assert.throws(()=>M.shellArc(.6,.9,.4,'#cccccc'));
});
test('sampled surfaces update bounds, normals and can be sought backwards',()=>{
  const point=z=>(u,v)=>[u,v,z*u];
  const m=M.surface(point(1),'#af9653',{cols:12,rows:9,outline:.5});
  const before=m.geometry.attributes.position.array.slice();
  m.userData.reshape(point(3));
  assert.equal(m.geometry.boundingBox.max.z,3);
  assert.ok(m.geometry.attributes.onrm.array.every(Number.isFinite));
  m.userData.reshape(point(1));
  assert.deepEqual(m.geometry.attributes.position.array,before);
});
test('assembled position and matching endpoints survive seeking',()=>{
  const m=M.span([.2,0,.4],[.4,.6,.8],.02,'#565656'), move=M.explode([[m,[1,2,3]]]);
  const home=m.position.clone();move(1);move(.25);move(0);assert.ok(home.equals(m.position));
  const top=new T.Vector3(0,m.geometry.parameters.height/2,0);
  assert.ok(m.localToWorld(top).distanceTo(new T.Vector3(.4,.6,.8))<1e-6);
});
test('organic cross sections and material contract',()=>{
  const m=M.loft([[0,.2,.1],[.4,.35,.32],[.7,.06,.07,.1]],'#a3b43a',{finish:'matte'});
  assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite));
  assert.equal(m.userData.finish,'matte');
  assert.throws(()=>M.loft([[0,0,.1]],'#888888'));
});
test('asset loader accepts only paths below the project assets directory',async()=>{
  const read=modelLoader(()=>{throw Error('Unexpected read')});
  await assert.rejects(read('assets/../model.glb'),/Use assets/);
  await assert.rejects(read('https://example.invalid/a.glb'),/Use assets/);
});

test('PBR retains embedded animation and supports random frame access',async()=>{
  const bin=new Float32Array([0,0,0, 1,0,0, 0,1,0, 0,1, 0,0,0, 1,0,0]);
  const doc={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],
    nodes:[{name:'Target',mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],
    buffers:[{byteLength:bin.byteLength}],
    bufferViews:[[0,36],[36,8],[44,24]].map(([byteOffset,byteLength])=>({buffer:0,byteOffset,byteLength})),
    accessors:[
      {bufferView:0,type:'VEC3',componentType:5126,count:3,min:[0,0,0],max:[1,1,0]},
      {bufferView:1,type:'SCALAR',componentType:5126,count:2,min:[0],max:[1]},
      {bufferView:2,type:'VEC3',componentType:5126,count:2}],
    animations:[{name:'Slide',samplers:[{input:1,output:2}],channels:[{sampler:0,target:{node:0,path:'translation'}}]}]};
  let json=JSON.stringify(doc);
  json=json.padEnd(Math.ceil(json.length/4)*4,' ');
  const glb=new ArrayBuffer(28+json.length+bin.byteLength);
  new Uint32Array(glb,0,5).set([0x46546c67,2,glb.byteLength,json.length,0x4e4f534a]);
  new Uint8Array(glb,20,json.length).set(new TextEncoder().encode(json));
  new Uint32Array(glb,20+json.length,2).set([bin.byteLength,0x004e4942]);
  new Float32Array(glb,28+json.length).set(bin);
  const load=modelLoader(async()=>glb);
  const root=await load('assets/movement.glb',{mode:'pbr',clip:'Slide'});
  const target=root.getObjectByName('Target');
  assert.ok(target.material.isMeshStandardMaterial);
  for(const t of [.75,.25,.5]) {
    root.userData.seek(t);
    assert.equal(target.position.x,t);
  }
  await assert.rejects(load('assets/movement.glb',{mode:'pbr',clip:'Missing'}),/Animation not found/);
});
