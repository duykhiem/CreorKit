// Proof each character independently of the project's staging and camera.
import {OrthographicCamera,Group} from 'three';
import {painter} from './paint.js';
import {character,views} from './cast.js';
import {animal,animalKinds} from './animals.js';
import {celAnimal} from './cels.js';
import {assetRig} from './assets.js';

export function build({TL,canvas,assets}){
  if(!['kid_mv','kids_mv'].includes(TL.mode))throw Error('faces requires kid_mv');
  const cam=new OrthographicCamera(0,1600,0,-900,.1,2000);
  cam.position.z=500;
  const root=new Group(),art=painter(canvas);
  root.scale.y=-1;
  const rows=Object.entries(TL.cast).map(([id,spec],i)=>{
    const actor={...spec,proportions:TL.proportions?.[id]};
    const pet=animalKinds.includes(actor.kind);
    const make=pet?(actor.style==='rig'?animal:celAnimal):character;
    const scale=pet?Math.min(.56,230/(400*(assets?.get(id)?.character.scale??1))):.42;
    const rigs=views.map((view,j)=>{
      const rig=assetRig(assets,id,actor,root,art,30*i)??make(root,art,30*i,{...actor,delay:0});
      const look=rig.assetId?{view:'front',lookX:[0,.8,-.8][j]}:{view};
      return {rig,pose:{...look,x:200+i%4*400,y:310+275*j,scale,shadow:false,action:'idle'}};
    });
    return {id,rigs};
  });
  const pages=Math.ceil(rows.length/4);
  function update(n){
    const page=Math.floor(n/2),mouth=n%2?'wide':'rest';
    for(const [i,{rigs}] of rows.entries())for(const {rig,pose} of rigs){
      rig.root.visible=Math.floor(i/4)===page;
      if(rig.root.visible)rig.pose({...pose,mouth},0,0,0,mouth);
    }
    return {page,mouth};
  }
  function overlay(c,t,{page,mouth}){
    c.save();c.scale(TL.w/1600,TL.h/900);
    c.fillStyle='#184047';c.fillRect(0,0,1600,61);
    c.fillStyle='#fff7e7';c.textAlign='center';c.font='800 24px "Be Vietnam Pro"';
    rows.slice(page*4,page*4+4).forEach(({id},j)=>c.fillText(id+' · '+mouth,200+j*400,39,366));
    c.restore();
  }
  return {root,cam,pages,update,overlay};
}
