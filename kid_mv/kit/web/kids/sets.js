import {RepeatWrapping} from 'three';
import {brushes, group, random} from './paint.js';

export const palettes={
  orchard: {sky:'#bce6e2', haze:'#fff0c6', hill:'#aec960', lawn:'#cee47b', grass:'#8bab4e',
    roof:'#c75d40', wall:'#ffe4a2', lake:'#82dcd8', leaf:'#397d61', flower:'#fff7df', ink:'#653c32'},
  veranda: {sky:'#83e0ee', haze:'#ffefcd', hill:'#b5d96a', lawn:'#b2d97b', grass:'#68a469',
    roof:'#d46a4d', wall:'#f4e4be', lake:'#49a59a', leaf:'#246b65', flower:'#ffb89d', ink:'#352e3e'}
};

function sky(c,p) {
  const {oval,rect,gradient}=brushes(c);
  rect(-400,-180,2400,1300,gradient(0,600,p.sky,p.haze));
  for (const [x,y,s] of [[260,148,1],[794,214,.6],[1370,89,.7],[-80,294,.5]]) {
    c.save(); c.translate(x,y); c.scale(s,s);
    for(const [u,v,r] of [[-89,0,38],[0,-20,68],[70,0,48],[132,8,25]]) oval(u,v,r,r*.74,'#fffdf0');
    oval(8,20,182,17,'#fffdf0');
    c.restore();
  }
}

function hills(c,p) {
  const {oval,path,rect,gradient}=brushes(c);
  const rng=random(66);
  path([[-400,410],[90,160,440,370,860,442],[1240,366,1580,130,2000,354],[2000,980],[-400,980]],'#eed18a',null);
  c.save(); c.clip();
  for(let x=-360;x<2000;x+=39) path([[x,530],[x+12,432,x+80,372]],null,'#c19a4b47',7);
  c.restore();
  path([[-400,494],[180,242,621,543,946,466],[1485,318,1720,435,2000,465],[2000,980],[-400,980]],p.hill,null);
  for(let i=0;i<90;i++) {
    const x=rng()*2350-350, y=545+Math.sin(x*.006)*29, r=24+53*rng();
    oval(x,y,r,r*1.4,i%2?'#77a65e':'#8db85e');
  }
  // A windmill with a small dormer and an arched door.
  c.save(); c.translate(368,530); c.rotate(-.035);
  path([[-88,17],[-60,-178],[60,-178],[92,17]],p.wall,null);
  path([[1,-182],[65,-163],[92,17],[5,17]],'#c181482f',null);
  path([[-85,-161],[-25,-252,2,-258],[44,-233,86,-161],[]],p.roof,null);
  rect(-83,-164,168,13,'#8c4d3a');
  path([[-28,15],[-28,-28],[-27,-69,28,-69,28,-28],[28,15]],'#794737',null);
  for(const s of [-1,1]){
    rect(s*41-11,-110,23,32,'#fff3cf'); rect(s*41-8,-107,17,26,'#599899');
    rect(s*41-1,-109,3,30,'#fff3cf');
  }
  c.translate(0,-142); c.rotate(.56);
  for(let i=0;i<4;i++){
    rect(-4,-161,8,164,'#7d5543');
    path([[1,-159],[36,-159],[17,-46],[1,-46]],'#fff8db','#be8951',2);
    for(let j=0;j<5;j++) rect(1,-147+j*21,31-3*j,2,'#d6ad6b');
    c.rotate(Math.PI/2);
  }
  oval(0,0,14,14,'#ffcb56','#784638');
  c.restore();
  rect(-400,551,2400,600,gradient(551,940,p.lawn,p.grass));
  path([[-300,676],[145,522,930,516,2000,642],[2000,835],[894,602,183,572,-300,783]],p.lawn,null);
  path([[325,538],[425,535],[720,595,1420,624,1650,920],[-70,948],[192,678,927,663,325,538]],'#f4d594',null);
  for(let i=0;i<370;i++){
    const x=rng()*2140-300,y=rng()*385+570;
    oval(x,y,2+rng()*11,1+rng()*2,i%3?'#fffed330':'#8661341a',null,-.1);
  }
}

function framing(c,p,veranda) {
  const {path,oval,rect,gradient}=brushes(c);
  const rng=random(156);
  if(veranda) {
    rect(-400,628,2400,500,gradient(628,930,'#efbc85','#d88b62'));
    for(let y=630;y<1100;y+=59) rect(-400,y,2400,3,'#a76554');
    for(let x=-360;x<2110;x+=126) {
      rect(x,505,25,126,'#a55343');rect(x,514,7,116,'#f7ae75');
    }
    rect(-400,494,2400,24,'#924a41');rect(-400,490,2400,9,'#fac28c');
    for(const x of [105,1420]){
      rect(x,0,80,660,'#944d42'); rect(x+7,0,43,660,'#c77252');
      rect(x-12,602,104,74,'#574657'); rect(x-15,602,110,14,'#83616a');
      rect(x-20,75,120,23,p.roof);
    }
    rect(-400,-160,2400,212,'#864236');
    for(let x=-400;x<2000;x+=82) {
      oval(x,48,44,24,p.roof,'#984436');
      rect(x-38,-120,76,164,p.roof);
      path([[x-29,30],[x-29,-50]],null,'#f2a174',6);
    }
  } else {
    for(const x of [46,1500]){
      path([[x-56,620],[x+6,448,x-20,208],[x+25,214],[x+23,498,x+63,620]],'#99593e',null);
      path([[x-4,515],[x-15,439,x-9,346]],null,'#c48453',11);
      for(let i=0;i<24;i++){
        const a=i*2.4,r=150*rng(),u=x+Math.sin(a)*r,v=182+Math.cos(a)*r;
        oval(u,v,83,90,v>210?p.leaf:i%2?'#80bb5e':'#65a75e');
        for(let j=0;j<5;j++) oval(u+90*rng()-42,v+70*rng()-38,12,5,'#dbdf7255',null,-.7);
        if(i%4===1) {oval(u+11,v+23,15,17,'#f4884e'); oval(u+6,v+16,3,5,'#ffdda0');}
      }
    }
    oval(1390,622,265,58,'#ffe1a4'); oval(1390,620,249,49,p.lake);
    for(let i=0;i<30;i++) oval(1200+rng()*370,590+rng()*56,16*rng()+5,2,'#fff7de88');
  }
}

function flowers(c,p) {
  const {oval,path}=brushes(c);
  const rng=random(33);
  for(let i=0;i<85;i++){
    const x=rng()*2200-300, y=905-Math.pow((x-800)/835,4)*143+rng()*105;
    const h=(rng()*125+25)*(Math.abs(x-800)<420?.32:1);
    path([[x,y+40],[x-17,y,x,y-h]],null,p.leaf,5);
    for(const side of [-1,1]) oval(x+side*24,y-h*.38,17,45,i%3?p.leaf:'#7eb450',null,side*.86);
    if(i%4===0) {
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3;
        oval(x+Math.sin(a)*18,y-h+Math.cos(a)*18,10,15,i%8?p.flower:'#ff9c6b',null,-a);
      }
      oval(x,y-h,11,11,'#f5b436');
    }
  }
}

export function scenery(root,art,id,custom={}) {
  if(!Object.hasOwn(palettes,id)) throw Error('Unknown set: '+id);
  const p={...palettes[id],...custom}, set=group(root);
  const planes=[sky,hills,framing,flowers].map((paint,i)=>{
    const layer=group(set);
    art(layer,[-40,-30,-20,9000][i],-400,-180,2400,1300,c=>paint(c,p,id==='veranda'),1);
    return layer;
  });
  const sun=art(planes[0],-39,1080,52,200,200,c=>brushes(c).oval(1180,152,91,91,'#ffedac'),1);
  const storm=art(set,-31,-400,-180,2400,1300,c=>{
    const {rect,gradient}=brushes(c);
    rect(-400,-180,2400,1300,gradient(0,500,'#19363c','#6ba9b0'));
  },.25);
  const rain=art(set,-25,-400,-180,2400,1300,c=>{
    const rng=random(40);
    c.fillStyle='#123f5b66';c.fillRect(-400,-180,2400,1300);
    c.beginPath();
    for(let i=0;i<420;i++){
      const x=rng()*2400-400,y=rng()*1300-180;
      c.moveTo(x,y);c.lineTo(x-5,y+23);
    }
    c.lineWidth=2;c.strokeStyle='#f3ffffad';c.stroke();
  },1);
  rain.material.map.wrapS=rain.material.map.wrapT=RepeatWrapping;
  return {set,p,move(dx,t,wet){
    sun.visible=!wet; storm.visible=rain.visible=!!wet;
    rain.material.map.offset.set(140*t/2400,-644*t/1300);
    planes[0].position.x=.7*dx+18*Math.sin(t*.09);
    planes[1].position.x=.32*dx;
    planes[3].position.x=-.21*dx+4*Math.sin(t*1.5);
  }};
}
