import {MathUtils,Vector3} from 'three';
import {brushes,group} from './paint.js';
import {standingLayers,standingParts} from './standing.js';

export async function openCast(tl,packet) {
  const assets=new Map();
  for(const {id,url,character,assetId,version} of packet?.roles??[]){
    const actor=tl.cast[id];
    if(actor.assetId!==assetId||actor.assetVersion!==version||actor.kind!==character.cast.kind||
       (actor.ageBand??'unknown')!==character.ageBand)
      throw Error('Check assetId, assetVersion, kind and ageBand for '+id);
    for(const key of ['fur','hair','skin','iris','nose','outfit','accessory','accent','hairstyle','style']){
      const value=actor[key];
      if(value!==undefined&&String(value).toLowerCase()!==String(character.cast[key]).toLowerCase())
        throw Error('Locked '+id+'.'+key+' requires an approved variant');
    }
    if(actor.view&&!character.views.includes(actor.view))
      throw Error('Unapproved view for '+id+': '+actor.view);
    const {make}=await import(url);
    if(typeof make!=='function')throw Error('Missing character factory for '+id);
    assets.set(id,{make,character,assetId,version});
  }
  return assets;
}

// v1 layered animal artwork. Sockets follow the original moving head and paw
// groups, independently of the actor's alias and the current movie's clock.
export function assetRig(assets,id,actor,parent,art,order) {
  const asset=assets?.get(id);
  if(!asset&&actor.assetId===undefined&&actor.assetVersion===undefined)return null;
  if(!asset||asset.assetId!==actor.assetId||asset.version!==actor.assetVersion)
    throw Error('Locked asset not loaded for '+id+'. Pass assets to Kids.stage.');
  const {character:c,make}=asset;
  const root=group(parent),body=group(root);
  const draw=make({art,brushes,group,cast:{[c.tag]:c.cast}})(body,order,c.tag);
  const layers=[];
  body.traverse(n=>{if(n.isMesh)layers.push(n)});
  if(layers.length!==c.layers.length||layers.some((n,i)=>n.renderOrder!==order+c.layers[i].order))
    throw Error('Changed character layers: '+id);
  const shadow=art(root,order-1,-160,-24,320,48,ctx=>brushes(ctx).oval(0,0,112,15,'#6335252b'),1);
  const anchors={};
  for(const [name,[index,x,y]] of Object.entries(c.anchors)){
    anchors[name]=group(layers[index].parent,x,y);
  }
  const profile=actor.proportions;
  const parts=['auto','upright'].includes(profile?.posture)?standingParts(layers,c.anchors):null;
  if(!parts&&profile?.posture==='upright')
    throw Error(id+' needs separate face, paws, tail, collar and torso layers for upright posture');
  const standing=parts?standingLayers({parts,anchors,art,character:c,profile}):null;
  const point=name=>{
    if(!Object.hasOwn(anchors,name))throw Error('Unknown asset anchor '+name);
    const {x,y}=parent.worldToLocal(anchors[name].getWorldPosition(new Vector3()));
    return [x,y];
  };
  const rig={root,body,anchors,head:anchors.head,shadow,point,kind:actor.kind,
    assetId:actor.assetId,height:standing?.height??360*c.scale,pose,
    proportions:standing?profile:null};
  function pose(a,t,beat,u=0,lip){
    const dir=a.flip||a.facing===-1?-1:1,k=(a.scale??1)*c.scale;
    root.scale.set(k*dir,k,1);
    root.position.set(MathUtils.lerp(a.x,a.toX??a.x,u),MathUtils.lerp(a.y,a.toY??a.y,u),0);
    const fly=['fly','hover','swim'].includes(a.action);
    shadow.visible=a.shadow??!fly;
    const bounce={dance:15,hop:62,walk:7,run:12}[a.action]??0;
    const wave=Math.sin(beat*Math.PI);
    body.position.y=fly?6*wave:-bounce*Math.abs(wave);
    if(standing&&['walk','run','dance'].includes(a.action))body.position.y=0;
    const mood=a.action==='sleep'||a.mood==='sleep'?'sleep':a.mood==='worried'?'sad':a.mood==='joy'?'laugh':'ok';
    const mouth=lip??a.mouth??'rest';
    rig.lip=mouth;
    const shape=mouth==='frown'?'sad':mouth==='smile'?'rest':mouth;
    const reach=a.action==='paw'?(a.effort??Math.sin(Math.PI*u)):0;
    const swing=bounce?.36*wave:0;
    const gaze=MathUtils.clamp(a.lookX==null?(a.view==='profile'?1:a.view==='threeQuarter'?.55:0):dir*a.lookX,-1,1);
    draw(t,0,0,1,(a.tilt??0)+(a.action==='dance'?.09*wave:0),gaze,
      MathUtils.clamp(a.lookY??0,-1,1),mood,shape,[swing,1.35*reach-swing],actor.delay??0);
    standing?.update(a,beat,reach);
  }
  return rig;
}
