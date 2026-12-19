import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createCanvas} from '@napi-rs/canvas';
import {castPacket,loadCast,readPack} from '../cast_assets.mjs';
import {search,save,verify} from '../character_catalog.mjs';
import {stage} from '../web/kids/index.js';
import {build as faces} from '../web/kids/faces.js';
import {openCast} from '../web/kids/assets.js';

const src=`export function make({art,group,cast}){
 return (parent,z,key)=>{
   const body=group(parent);
   art(body,z,-20,-40,40,40,c=>{c.fillStyle=cast[key].fur;c.fillRect(-20,-40,40,40)});
   const jaw=art(body,z+1,-2,-8,4,4,c=>{c.fillStyle='#ff0000';c.fillRect(-2,-8,4,4)});
   return (t,x,y,k,lean,aim,up,mood,lip)=>{
     body.position.set(x,y,0);body.scale.set(k,k,1);jaw.visible=lip==='o'||lip==='wide';
   }
 }
}`;
const sockets=Object.fromEntries(['head','mouth','crown','paw','leftFoot','rightFoot'].map(s=>[s,[0,0,-5]]));
const spec={status:'approved',channel:'demo',pack:'test',version:'1.0.0',rights:'test only',approval:'test fixture',
  characters:{box:{tag:'box',name:'Hộp',aliases:['Bé Mây'],ageBand:'child',scale:1,cast:{kind:'cat',fur:'#00ff00'},
    anchors:sockets,poses:{idle:[0,0,0,1,0,0,0,'ok','rest'],call:[0,0,0,1,0,0,0,'ok','o']}}}};
const actor={assetId:'demo/test/box',assetVersion:'1.0.0',kind:'cat',ageBand:'child'};
function project(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kid-mv-cast-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  fs.writeFileSync(path.join(dir,'art.mjs'),src);
  fs.writeFileSync(path.join(dir,'character-pack.json'),JSON.stringify(spec));
  return {dir,root:path.join(dir,'assets')};
}
function timeline(id){
  return {mode:'kid_mv',cast:{[id]:{...actor}},music:{lipSync:true},duration:1,w:1600,h:900,beats:[0,.5,1],
    shots:[{start:0,actors:{[id]:{x:500,y:450,action:'sing'}}}],lyrics:[],mouthCues:[{actor:id,start:.2,end:.4,shape:'o'}]};
}

test('trusted source roundtrips and keeps the same artwork under new aliases in Stage, faces and browser packets',async t=>{
  const {dir,root}=project(t),pack=await save(dir,root);
  assert.deepEqual(await verify(pack),{characters:1,layers:2,poses:2});
  assert.deepEqual(search('BÉ MÂY'.normalize('NFD'),root)[0].actor,actor);
  await assert.rejects(save(dir,root),/already exists/);
  for(const id of ['lead','second']){
    const TL=timeline(id);
    const {lock}=castPacket(TL,dir,root,{pin:true});
    fs.writeFileSync(path.join(dir,'cast.lock.json'),JSON.stringify(lock));
    const assets=await loadCast(TL,dir,root);
    const browserAssets=await openCast(TL,JSON.parse(JSON.stringify(castPacket(TL,dir,root))));
    assert.equal(browserAssets.get(id).make,assets.get(id).make);
    const ctx={TL,canvas:createCanvas,assets};
    const world=stage(ctx),rig=world.cast.get(id);
    assert.equal(rig.assetId,actor.assetId);
    assert.deepEqual(rig.point('mouth'),[500,445]);
    const jaw=rig.body.children[0].children[1];
    world.update(.3);assert.ok(jaw.visible);
    world.update(.5);assert.ok(!jaw.visible);
    world.update(.3);assert.ok(jaw.visible);
    const sheet=faces({...ctx,assets:browserAssets});
    sheet.update(1);
    const shapes=[];
    sheet.root.traverseVisible(n=>{if(n.isMesh)shapes.push(n)});
    assert.equal(shapes.length,6);
    assert.throws(()=>stage({TL,canvas:createCanvas}),/not loaded/);
    assert.throws(()=>stage(ctx,({cast})=>{cast.get(id).root.clear()}),/removed locked/);
  }
});

test('missing lock, changed identity, changed files or unreviewed version fail explicitly',async t=>{
  const {dir,root}=project(t),pack=await save(dir,root),TL=timeline('kit');
  assert.throws(()=>castPacket(TL,dir,root),/cast.lock.json/);
  const {lock}=castPacket(TL,dir,root,{pin:true});
  fs.writeFileSync(path.join(dir,'cast.lock.json'),JSON.stringify(lock));
  assert.throws(()=>castPacket(timeline('renamed'),dir,root),/lock mismatch/);
  for(const field of ['fur','ageBand','kind','view']){
    const changed=timeline('kit');
    changed.cast.kit[field]='other';
    await assert.rejects(loadCast(changed,dir,root));
  }
  assert.throws(()=>readPack(root,'..','test','1.0.0'),/Invalid/);
  const ref=pack.catalog.characters.box.samples.idle;
  fs.appendFileSync(path.join(pack.dir,ref.file),'changed');
  await assert.rejects(verify(pack),/reference changed/);
  fs.appendFileSync(path.join(pack.dir,'catalog.json'),' ');
  assert.throws(()=>castPacket(TL,dir,root),/lock mismatch/);
  fs.appendFileSync(path.join(pack.dir,'art.mjs'),' ');
  assert.throws(()=>castPacket(TL,dir,root),/source or paint/);
});
