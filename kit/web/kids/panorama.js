// Repeating world layers. Keep a fixed number of meshes regardless of travel distance.
import {group,brushes,random} from './paint.js';

export function tileLayer(parent,art,{z,width=2048,top=-450,height=1800,speed=1,density=1,paint}){
  if(![z,width,top,height,speed,density].every(Number.isFinite)||width<=0||height<=0||density<=0)
    throw Error('Invalid panorama layer');
  const layer=group(parent), tiles=[],key=Symbol('tile');
  return (x,zoom)=>{
    const shift=x*(1-speed), half=800/zoom;
    const first=Math.floor((x-half-shift)/width),last=Math.floor((x+half-shift)/width);
    if(!Number.isFinite(zoom)||zoom<=0||![first,last].every(Number.isSafeInteger)||last-first>=256)
      throw Error('Invalid panorama camera or more than 256 tiles in view');
    layer.position.x=shift;
    for(let i=0;i<=last-first;i++){
      tiles[i]??=art(layer,z,0,top,width,height,paint,density,key);
      tiles[i].position.x=(first+i+.5)*width;
    }
    tiles.forEach((tile,i)=>tile.visible=i<=last-first);
  };
}

export function landscape(root,art,{seed=44,sky='#79d7ee',haze='#fff2c5',lawn='#c7df72',grass='#86c465',hill='#80bfaa',flower='#ff956e'}={}){
  const rng=random(seed), w=2048, tau=2*Math.PI;
  const skyLayer=group(root);
  art(skyLayer,-120,-820,-470,1640,940,c=>{
    const {rect,gradient}=brushes(c);
    rect(-820,-470,1640,940,gradient(-450,143,sky,haze));
  },.4);
  const layers=[];
  function add(z,speed,top,height,paint,density=1){
    layers.push(tileLayer(root,art,{z,speed,top,height,paint,density}));
  }
  add(-115,.11,-310,784,c=>{
    const {oval:o}=brushes(c);
    for(let i=0;i<6;i++){
      let x=158+i*340,y=40+rng()*225,s=.4+rng()*.56;
      for(const [dx,dy,r] of [[-78,4,38],[-18,-17,61],[47,0,42],[92,17,22]])
        o(x+s*dx,y+s*dy,r*s,r*s*.86,'#fffdf0');
      o(x,y+27*s,131*s,13*s,'#fffdf0');
    }
  });
  add(-108,.23,200,660,c=>{
    const {oval:o,path:p}=brushes(c);
    for(let i=-2;i<=10;i++){
      const j=(i+8)%8,x=256*i,y=326+77*Math.cos(j*2.4);
      o(x,728,283,728-y,['#9dd5be','#b8dbac','#afdacc'][j%3]);
      for(let n=-1;n<=1;n++)o(x+23*n,y+52,6,13,'#fffcc658',null,n*.48);
    }
    const ridge=x=>475+74*Math.sin(tau*x/w*3)+29*Math.sin(tau*x/w*5);
    const pts=Array.from({length:257},(_,i)=>[i*8,ridge(i*8)]);
    p([...pts,[w,847],[0,847],[]],hill,null);
    c.save();c.clip();
    for(let i=0;i<w;i+=16)o(i,ridge(i)+26+rng()*85,4,12,'#ecffd347',null,-.5);
    c.restore();
  });
  add(-100,.52,365,516,c=>{
    const {oval:o,path:p,rect:r}=brushes(c);
    for(let i=0;i<5;i++){
      const x=i*375+210,y=516+Math.cos(i*2.7)*33;
      r(x-45,y-48,90,106,i%2?'#f5dd9d':'#fff1b9');
      r(x+19,y-98,14,43,'#ce8765');
      p([[x-60,y-45],[x,y-101],[x+60,y-45],[]],i%2?'#55979b':'#e28c67');
      for(let k=-1;k<2;k++)r(x+25*k-7,y-30,14,26,'#86b3a9');
    }
    for(let i=-2;i<35;i++){
      const j=(i+32)%32,x=64*i,y=589+19*Math.sin(j*1.55),h=70+35*Math.cos(j*.62);
      o(x,y,81,h,j%3?'#70b376':'#91c45c');
      for(let k=-1;k<=1;k++)o(x+k*18,y-h+18,5,8,'#d4e786',null,k*.6);
    }
  });
  add(-90,1,510,990,c=>{
    const {oval:o,path:p,gradient}=brushes(c);
    const y=x=>579+20*Math.sin(tau*x/w*2);
    p([...Array.from({length:257},(_,i)=>[8*i,y(8*i)]),[w,1500],[0,1500],[]],gradient(566,1000,lawn,grass),null);
    for(let i=0;i<410;i++){
      const x=15+rng()*(w-30),v=y(x)+8+rng()*485;
      if(i%10)o(x,v,rng()*9+2,2+rng()*1.85,i%3?'#ffffbc85':'#659d5d45');
      else{
        for(let j=0;j<5;j++)o(x+5*Math.sin(j*tau/5),v+5*Math.cos(j*tau/5),4,4,i%3?flower:'#fff9de');
        o(x,v,3,3,'#ffc655');
      }
    }
  });
  return ([x,y,z])=>{
    skyLayer.position.set(x,y,0);skyLayer.scale.set(1/z,1/z,1);
    for(const layer of layers)layer(x,z);
  };
}
