// Offline QA for locally authored v1 layered animal packages.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {createCanvas,ImageData} from '@napi-rs/canvas';
import {group,painter,brushes} from './web/kids/paint.js';
import {library,readPack,sha,verifySamples,paintSha256,checkAddress,slug} from './cast_assets.mjs';
import {animalKinds} from './web/kids/animals.js';

const folders=dir=>fs.readdirSync(dir,{withFileTypes:true}).filter(d=>d.isDirectory()&&!d.name.startsWith('.')).map(d=>d.name).sort();

export function* packages(root=library){
  if(!fs.existsSync(root))return;
  for(const channel of folders(root))
    for(const pack of folders(path.join(root,channel)))
      for(const version of folders(path.join(root,channel,pack)))
        yield readPack(root,channel,pack,version);
}

const fold=s=>s.normalize('NFC').toLocaleLowerCase('vi').trim().replace(/\s+/g,' ');
export function search(query='',root=library){
  const needle=fold(query);
  const matches=[];
  for(const {catalog,dir} of packages(root)){
    for(const [key,c] of Object.entries(catalog.characters)){
      const assetId=[catalog.channel,catalog.pack,key].join('/');
      const terms=[c.name,...c.aliases??[],key,assetId].map(fold);
      if(!terms.some(t=>t.includes(needle)))continue;
      matches.push({exact:terms.includes(needle),name:c.name,
        actor:{assetId,assetVersion:c.version,kind:c.cast.kind,ageBand:c.ageBand},
        preview:path.join(dir,c.samples.idle.file)});
    }
  }
  return matches.sort((a,b)=>Number(b.exact)-Number(a.exact));
}

const sockets=['head','mouth','crown','paw','leftFoot','rightFoot'];
function checkAnchors(c,layers){
  for(const name of sockets){
    const [index,x,y]=c.anchors[name]??[];
    assert.ok(Number.isInteger(index)&&layers[index]&&Number.isFinite(x)&&Number.isFinite(y),'Invalid '+c.name+' anchor '+name);
  }
}

// Capture original vector artwork and a restoration baseline. Only enroll
// reviewed, locally authored JS. Do not run code supplied by a movie brief.
export async function save(source,root=library){
  const spec=JSON.parse(fs.readFileSync(path.join(source,'character-pack.json'),'utf8').replace(/^\uFEFF/,''));
  const {channel,pack,version,characters}=spec;
  checkAddress(channel,pack,version);
  assert.ok(spec.status==='approved'&&spec.rights?.trim()&&spec.approval?.trim(),'Require rights and explicit approval');
  assert.ok(characters&&Object.keys(characters).length,'No characters to save');
  const dir=path.join(root,channel,pack,version);
  if(fs.existsSync(dir))throw Error('Version already exists. Choose a new version.');
  const sourceBytes=fs.readFileSync(path.join(source,'art.mjs'));
  const {make}=await import('data:text/javascript;base64,'+sourceBytes.toString('base64'));
  const files=new Map([['art.mjs',sourceBytes]]);
  for(const [key,c] of Object.entries(characters)){
    assert.ok(slug.test(key)&&slug.test(c.tag)&&c.name?.trim()&&animalKinds.includes(c.cast?.kind),'Invalid character '+key);
    assert.ok(['preschool','child','adult','unknown'].includes(c.ageBand),'Missing ageBand for '+key);
    assert.ok(c.scale>0&&Number.isFinite(c.scale)&&c.poses?.idle,'Need positive scale and idle pose');
    const parent=new Group(),layers=[],art=painter(createCanvas);
    const pose=make({art,brushes,group,cast:{[c.tag]:c.cast}})(parent,0,c.tag);
    parent.traverse(n=>{if(n.isMesh)layers.push(n)});
    checkAnchors(c,layers);
    const images=layers.map(mesh=>{
      const {width,height,data}=mesh.material.map.image;
      const image=createCanvas(width,height);
      image.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data),width,height),0,0);
      return image;
    });
    c.layers=layers.map((mesh,i)=>{
      const {width,height,data}=mesh.material.map.image;
      const png=images[i].toBuffer('image/png'),sha256=sha(data);
      files.set('layers/'+sha256+'.png',png);
      return {width,height,order:mesh.renderOrder,sha256,pngSha256:sha(png)};
    });
    c.version=version;
    c.views=['front'];
    c.variant??='base';
    c.samples={};
    for(const [label,args] of Object.entries(c.poses)){
      assert.ok(slug.test(label)&&Array.isArray(args),'Invalid pose '+label);
      pose(...args);
      parent.updateMatrixWorld(true);
      const cards=[],sample=createCanvas(1000,960),ctx=sample.getContext('2d');
      parent.traverseVisible(n=>{if(n.isMesh)cards.push(n)});
      const visible=cards.sort((a,b)=>a.renderOrder-b.renderOrder).map(mesh=>{
        const matrix=mesh.matrixWorld.toArray(),layer=layers.indexOf(mesh);
        assert.ok(layer>=0&&matrix.every(Number.isFinite),'Unstable layers or invalid pose '+label);
        ctx.setTransform(2*matrix[0],2*matrix[1],2*matrix[4],2*matrix[5],540+2*matrix[12],900+2*matrix[13]);
        ctx.drawImage(images[layer],-.5,-.5,1,1);
        return {layer,matrix};
      });
      const file=key+'-'+label+'.png',png=sample.toBuffer('image/png');
      assert.ok(!files.has(file),'Duplicate sample file '+file);
      files.set(file,png);
      c.samples[label]={file,sha256:sha(png),pose:args,visible};
    }
    delete c.poses;
  }
  const catalog={...spec,schema:1,artSha256:sha(sourceBytes),paintSha256};
  fs.mkdirSync(path.dirname(dir),{recursive:true});
  fs.mkdirSync(dir);
  fs.mkdirSync(path.join(dir,'layers'));
  for(const [file,bytes] of files)fs.writeFileSync(path.join(dir,file),bytes,{flag:'wx'});
  fs.writeFileSync(path.join(dir,'catalog.json'),JSON.stringify(catalog,null,2)+'\n',{flag:'wx'});
  return readPack(root,channel,pack,version);
}

export async function verify({catalog,dir,url}){
  const {make}=await import(url);
  const totals={characters:0,layers:0,poses:0};
  for(const [key,c] of Object.entries(catalog.characters)){
    assert.equal(c.version,catalog.version);
    assert.ok(c.samples?.idle&&c.layers?.length&&c.scale>0,'Incomplete asset '+key);
    verifySamples(dir,c);
    const root=new Group();
    const pose=make({art:painter(createCanvas),brushes,group,cast:{[c.tag]:c.cast}})(root,0,c.tag);
    const layers=[];
    root.traverse(n=>{if(n.isMesh)layers.push(n)});
    assert.equal(layers.length,c.layers.length);
    for(const [i,layer] of layers.entries()){
      const {data,width,height}=layer.material.map.image,ref=c.layers[i];
      assert.deepEqual([sha(data),width,height,layer.renderOrder],[ref.sha256,ref.width,ref.height,ref.order],key+' layer '+i);
      totals.layers++;
    }
    checkAnchors(c,layers);
    for(const sample of Object.values(c.samples).reverse()){
      pose(...sample.pose);
      root.updateMatrixWorld(true);
      const cards=[];
      root.traverseVisible(n=>{if(n.isMesh)cards.push(n)});
      const visible=cards.sort((a,b)=>a.renderOrder-b.renderOrder);
      assert.deepEqual(visible.map(n=>layers.indexOf(n)),sample.visible.map(item=>item.layer));
      visible.forEach((mesh,i)=>{
        const ref=sample.visible[i].matrix;
        assert.ok(mesh.matrixWorld.elements.every((x,j)=>Math.abs(x-ref[j])<1e-8),key+' pose '+sample.file);
      });
      totals.poses++;
    }
    totals.characters++;
  }
  return totals;
}
