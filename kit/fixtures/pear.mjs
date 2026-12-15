// A small self-contained textured GLB fixture. Run inside an empty video folder.
import fs from 'node:fs';
import {createCanvas} from '@napi-rs/canvas';
import {surface} from '../web/forms.js';
const shape=surface((u,v)=>{
  const a=(.5-u)*2*Math.PI,b=v*Math.PI;
  const r=.11*Math.sin(b)*(.82+.37*Math.cos(b)+.19*Math.sin(2*b))*(1+.028*Math.cos(5*a));
  return [r*Math.sin(a)-.019*v*v,.14-.14*Math.cos(b)+.006*Math.cos(2*b),r*Math.cos(a)]
},'#aaaaaa',{cols:80,rows:60}).geometry;
const canvas=createCanvas(512,512),c=canvas.getContext('2d');
const g=c.createLinearGradient(0,0,512,0);
g.addColorStop(0,'#aec643');g.addColorStop(.27,'#aec643');g.addColorStop(.39,'#ed8d32');
g.addColorStop(.54,'#efd04b');g.addColorStop(.68,'#afbf3d');g.addColorStop(1,'#aec643');
c.fillStyle=g;c.fillRect(0,0,512,512);
let seed=103;
const rand=()=>((seed=(seed*16807)%2147483647)/2147483647);
for(let i=0;i<7000;i++){
 c.fillStyle=rand()>.5?'#80562166':'#fff7ba99';c.beginPath();c.arc(512*rand(),512*rand(),rand()*1.35,0,7);c.fill();
}
const bin=[],views=[],accessors=[];let offset=0;
function push(b){
 views.push({buffer:0,byteOffset:offset,byteLength:b.length});bin.push(b);offset+=b.length;
 if(offset%4){const n=4-offset%4;bin.push(Buffer.alloc(n));offset+=n}
}
for(const attr of [shape.attributes.position,shape.attributes.normal,shape.attributes.uv,shape.index]){
 push(Buffer.from(attr.array.buffer));
 accessors.push({bufferView:views.length-1,count:attr.count,componentType:attr===shape.index?5123:5126,type:['','SCALAR','VEC2','VEC3'][attr.itemSize]});
}
accessors[0].min=shape.boundingBox.min.toArray();accessors[0].max=shape.boundingBox.max.toArray();
push(canvas.toBuffer('image/png'));
const info={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:'Pear'}],
 meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2},indices:3,material:0}]}],
 materials:[{pbrMetallicRoughness:{metallicFactor:0,baseColorTexture:{index:0}}}],
 textures:[{source:0}],images:[{bufferView:4,mimeType:'image/png'}],accessors,bufferViews:views,buffers:[{byteLength:offset}]};
const json=Buffer.from(JSON.stringify(info));const header=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const words=(...a)=>Buffer.from(new Uint32Array(a).buffer);
fs.mkdirSync('assets',{recursive:true});
fs.writeFileSync('assets/pear.glb',Buffer.concat([words(0x46546c67,2,28+header.length+offset,header.length,0x4e4f534a),header,words(offset,0x004e4942),...bin]),{flag:'wx'});
