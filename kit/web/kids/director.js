// Absolute-time tracks coexist across shot boundaries. No incremental simulation.
import {MathUtils} from 'three';
import {createWorld} from './world.js';
const {clamp,lerp,smoothstep}=MathUtils;

export function storyAt(story,t){
  const events=story?.events??[];
  return {
    active:events.filter(e=>e.enter<=t && t<e.exit),
    primary:events.filter(e=>e.start<=t && t<e.end),
    values:story?.states?.findLast(s=>s.at<=t)?.values??story?.initial??{}
  };
}

// [second, x, y, optional scale] in the same y-down coordinates as the stage.
export function trajectory(keys,linear=false){
  if(!Array.isArray(keys)||!keys.length) throw Error('Empty trajectory');
  keys.forEach((k,i)=>{
    if(!Array.isArray(k)||![3,4].includes(k.length)||k.length!==keys[0].length||
       !k.every(Number.isFinite)||k[0]<0||k[3]<=0||(i&&keys[i-1][0]>=k[0])) throw Error('Invalid trajectory at key '+i);
  });
  if(!linear){
    const curve=createWorld({camera:keys.map(([at,x,y,scale=1])=>[at,x,y,scale])});
    return t=>curve.cameraAt(t).slice(0,keys[0].length-1);
  }
  return t=>{
    const i=keys.findLastIndex(k=>k[0]<=t);
    if(i<0) return keys[0].slice(1);
    if(i===keys.length-1) return keys[i].slice(1);
    const a=keys[i],b=keys[i+1],u=(t-a[0])/(b[0]-a[0]);
    return a.slice(1).map((x,j)=>lerp(x,b[j+1],u));
  };
}

export function performances(tl){
  const tracks=tl.performances??[];
  if(!Array.isArray(tracks)) throw Error('performances must be an array');
  const paths=new Map(Object.entries(tl.paths??{}).map(([id,keys])=>[id,trajectory(keys)]));
  const byActor=new Map();
  const compiled=tracks.map((item,i)=>{
    const event=tl.story?.events?.find(e=>e.id===item.event);
    if(item.event!=null&&!event) throw Error('Unknown story event '+item.event);
    const {actor=event?.actor,start=event?.enter??0,end=event?.exit??tl.duration,pose={}}=item;
    if(!Object.hasOwn(tl.cast,actor)||!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start||end>tl.duration+1e-6)
      throw Error('Invalid actor or interval in performances['+i+']');
    const list=byActor.get(actor)??[];
    if(list.some(a=>start<a.end&&end>a.start)) throw Error('Overlapping performances for '+actor);
    const resolve=path=>{
      if(typeof path!=='string')return trajectory(path,item.linear);
      if(!paths.has(path))throw Error('Unknown path '+path);
      return paths.get(path);
    };
    const track={actor,start,end,pose,event,at:resolve(item.path),aim:item.aim?resolve(item.aim):null};
    list.push(track);byActor.set(actor,list);
    return track;
  });
  function at(t){
    const live=new Map();
    for(const track of compiled){
      const {start,end,actor,pose,event}=track;
      if(t<start||t>=end)continue;
      const [x,y,scale=pose.scale??1]=track.at(t);
      const a={...pose,x,y,scale};
      if(event){
        if(!a.action) a.action=t<event.start||t>=event.end?'idle':event.action;
        if(event.contact!=null&&a.effort==null) a.effort=1-smoothstep(Math.abs(t-event.contact),0,.35);
      }
      if(track.aim){
        const [tx,ty]=track.aim(t);
        a.target={x:tx,y:ty};
        a.lookX??=clamp((tx-x)/(scale*170),-1,1);
        a.lookY??=clamp((ty-y+scale*235)/(scale*170),-1,1);
      }
      live.set(actor,{a,start,end,event});
    }
    return live;
  }
  return {at,tracks:compiled,paths};
}
