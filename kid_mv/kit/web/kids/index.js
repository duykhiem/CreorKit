import {stageProps} from './props.js';
import {assetRig} from './assets.js';
import {projectPose} from './perspective.js';
export {projectPose,depthFactor,groundAt} from './perspective.js';
import * as THREE from 'three';
import {group,painter,random,brushes} from './paint.js';
import {scenery,palettes} from './sets.js';
import {character,actions,moods,mouths,views,validateCharacter} from './cast.js';
import {animate,validateAnimation} from './animation.js';
import {animal,animalKinds,animalActions} from './animals.js';
import {celAnimal} from './cels.js';
export {celAnimal};
import {createWorld} from './world.js';
import {performances,storyAt} from './director.js';
import {landscape} from './panorama.js';
export * from './animals.js';
export * from './world.js';
export * from './director.js';
export * from './panorama.js';
export {motions,reachHand,targetAt,animate,validateAnimation} from './animation.js';
export {views,validateCharacter};

export {group,painter,brushes,palettes,character,actions,moods,mouths};
const mix=(a,b,t)=>a+(b-a)*t;

export function beatAt(t,beats,bpm=110){
  if(beats.length===1) return (t-beats[0])*bpm/60;
  let lo=0,hi=beats.length-1;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(beats[mid]<=t) lo=mid; else hi=mid;
  }
  return lo+(t-beats[lo])/(beats[lo+1]-beats[lo]);
}

function check(value,options,label) {
  if(!options.includes(value)) throw Error(label+': '+value+' (expected '+options.join(', ')+')');
}
function numeric(x,label) {
  if(!Number.isFinite(x)) throw Error(label+' must be a number');
}
const joints=['lookX','lookY','tilt','leftArm','rightArm','leftElbow','rightElbow','effort','vocal','stepPhase','tuck'];
function poseFields(a,id,pet=false){
  if(a.view!==undefined) check(a.view,views,'view');
  if(a.action!==undefined) check(a.action,pet?animalActions:actions,'action');
  if(pet && a.facing!==undefined)check(a.facing,[-1,1],'facing');
  if(pet && (a.clips?.length||a.reaches?.length))throw Error('Use animal actions and target for '+id);
  if(a.mood!==undefined) check(a.mood,moods,'mood');
  if(a.mouth!==undefined) check(a.mouth,mouths,'mouth');
  for(const k of joints) if(k in a) numeric(a[k],id+'.'+k);
}

// Discrete cues hold until the next cue. Joint curves interpolate between keyed values.
export function poseAt(actor,seconds){
  if(!actor.keys?.length) return actor;
  const a={...actor};
  for(const key of actor.keys){
    if(key.at>seconds) break;
    for(const k of ['mood','action','mouth','view','facing','flip','shadow']) if(k in key) a[k]=key[k];
  }
  for(const k of joints){
    let at=0;
    for(const key of actor.keys){
      if(!(k in key)) continue;
      if(key.at>seconds){
        if(k in a || ['lookX','lookY','tilt','stepPhase','tuck'].includes(k)){
          const u=(seconds-at)/(key.at-at);
          a[k]=mix(a[k]??0,key[k],u*u*(3-2*u));
        }
        break;
      }
      at=key.at; a[k]=key[k];
    }
  }
  return a;
}
export function validate(tl) {
  if(tl.w*9!==tl.h*16) throw Error('kid_mv requires 16:9');
  if(!tl.cast || !Object.keys(tl.cast).length) throw Error('Missing cast');
  const lips=tl.music?.lipSync;
  if(lips!==undefined && typeof lips!=='boolean' &&
    (lips===null || typeof lips!=='object' || Array.isArray(lips) ||
      lips.enabled!==undefined && typeof lips.enabled!=='boolean'))
    throw Error('music.lipSync expects a boolean or an object with boolean enabled');
  if(tl.poseFps!=null && !(Number.isFinite(tl.poseFps)&&tl.poseFps>0)) throw Error('Invalid poseFps');
  for(const [id,a] of Object.entries(tl.cast)){
    check(a.kind,['fox','rabbit','child',...animalKinds],id);
    validateCharacter(a,id);
    if(a.style!==undefined&&animalKinds.includes(a.kind)) check(a.style,['cel','rig'],id+'.style');
    numeric(a.delay??0,id+'.delay');
  }
  if(tl.world) createWorld(tl.world);
  const {tracks}=performances(tl);
  for(const {actor,pose,start,end,event} of tracks){
    const pet=animalKinds.includes(tl.cast[actor].kind);
    poseFields({...pose,action:pose.action??event?.action},actor,pet);
    if(pose.scale!=null&&!(pose.scale>0&&Number.isFinite(pose.scale)))throw Error('Invalid performance scale');
    let prev=-1;
    for(const k of pose.keys??[]){
      if(!Number.isFinite(k.at)||k.at<0||k.at<=prev||k.at>end-start+1e-6)throw Error('Invalid key time for '+actor);
      prev=k.at; poseFields(k,actor,pet);
    }
    validateAnimation({duration:end-start,shots:[{start:0,actors:{[actor]:pose}}]});
  }
  for(const [i,s] of tl.shots.entries()){
    check(s.set??'orchard',Object.keys(palettes),'set');
    if(!s.actors || (!tracks.length&&!Object.keys(s.actors).length)) throw Error('Missing actors in shot '+i);
    for(const [id,a] of Object.entries(s.actors)){
      check(id,Object.keys(tl.cast),'actor');
      const pet=animalKinds.includes(tl.cast[id].kind);
      poseFields(a,id,pet);
      numeric(a.x,id+'.x');numeric(a.y,id+'.y');
      for(const k of ['scale','toX','toY','phase']) if(k in a) numeric(a[k],id+'.'+k);
      if(a.scale<=0) throw Error('scale must be positive');
      let previous=-1;
      for(const key of a.keys??[]){
        numeric(key.at,id+'.keys.at');
        if(key.at<0||key.at<=previous||key.at+s.start> (tl.shots[i+1]?.start??tl.duration)) throw Error('Invalid key time for '+id);
        previous=key.at;
        poseFields(key,id,pet);
      }
    }
    for(const key of ['camera','toCamera']) if(s[key]!=null){
      const v=s[key];
      if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite)||v[2]<1) throw Error(key+' expects [x,y,zoom>=1]');
    }
    if(s.callout) {
      check(s.callout.actor,[...Object.keys(s.actors),...tracks.map(k=>k.actor)],'callout.actor');
      if(!s.callout.text) throw Error('Missing callout text');
    }
  }
  validateAnimation(tl);
  const lastMouth=new Map();
  for(const cue of tl.mouthCues??[]){
    check(cue.actor,Object.keys(tl.cast),'mouthCues.actor');
    check(cue.shape,mouths,'mouthCues.shape');
    numeric(cue.start,'mouth start'); numeric(cue.end,'mouth end');
    if(cue.start<(lastMouth.get(cue.actor)??0)||cue.start>=cue.end||cue.end>tl.duration) throw Error('Invalid mouth cue time');
    lastMouth.set(cue.actor,cue.end);
  }
}

// validate() guarantees sorted, non-overlapping cues per actor. Binary search
// keeps random seeks equivalent to playback, including an exact end boundary.
function mouthTrack(cues){
  const tracks=new Map();
  for(const cue of cues??[]){
    if(!tracks.has(cue.actor))tracks.set(cue.actor,[]);
    tracks.get(cue.actor).push(cue);
  }
  return (id,t)=>{
    const track=tracks.get(id);
    let lo=0,hi=track?.length??0;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(track[mid].start<=t)lo=mid+1;
      else hi=mid;
    }
    return lo && t<track[lo-1].end ? track[lo-1].shape : 'rest';
  };
}

export function stage({TL,canvas,assets},customize) {
  validate(TL);
  const art=painter(canvas),root=new THREE.Group();
  root.scale.y=-1;
  const sets=new Map(),cast=new Map();
  const world=createWorld(TL.world), director=performances(TL);
  const panorama=TL.world?.landscape?landscape(root,art,TL.world.landscape):null;
  if(!panorama)for(const id of new Set(TL.shots.map(s=>s.set??'orchard'))) sets.set(id,scenery(root,art,id,TL.palette));
  const option=TL.music?.lipSync;
  // An explicit opt-out also silences old cues and procedural singing.
  // Undefined keeps the behaviour of projects authored before lipSync.
  const lipSync=option!==undefined;
  const muted=option===false||option?.enabled===false;
  const lipAt=muted?()=>'rest':mouthTrack(TL.mouthCues);
  let frameTime;
  // A custom scene can draw a second pose on a turn, or offset the motion
  // clock of an entrance. Both poses must use the unquantized song clock.
  const bound=new WeakSet();
  function bindPose(id,rig){
    const spec=TL.perspective?.actors?.[id];
    if((!lipSync&&!spec&&!rig.proportions)||bound.has(rig.pose))return;
    const draw=rig.pose;
    rig.pose=function(a,t,beat,u,lip,...args){
      if(rig.proportions){
        rig.currentAction=a.action??'idle';
        // A character can reach with its paw and walk at the same time.
        rig.stepPhase=a.stepPhase??0;
      }
      if(spec)a=projectPose(TL.perspective,id,frameTime??t,a,rig.height??({child:465,rabbit:565,fox:460})[rig.kind??TL.cast[id].kind]);
      if(!lipSync)return draw.call(this,a,t,beat,u,lip,...args);
      const shape=lipAt(id,frameTime??t);
      rig.lip=shape;
      return draw.call(this,{...a,mouth:shape},t,beat,u,shape,...args);
    };
    bound.add(rig.pose);
  }
  let order=20;
  for(const [id,spec] of Object.entries(TL.cast)){
    const actor={...spec,proportions:TL.proportions?.[id]};
    const build=animalKinds.includes(actor.kind)?(actor.style==='rig'?animal:celAnimal):character;
    const rig=assetRig(assets,id,actor,root,art,order)??build(root,art,order,actor,{lipSync});
    bindPose(id,rig);
    cast.set(id,rig); order+=30;
  }
  const updateProps=stageProps(root,art,TL,director);
  const extra=customize?.({root,art,cast,sets,THREE,brushes,group,TL,world,director,lipAt});
  // A scene may animate a pinned character, but must not replace its drawing
  // with an untracked prop or remove the original rig from the stage.
  for(const [id,asset] of assets??[]){
    const rig=cast.get(id);
    if(rig?.assetId!==asset.assetId || rig.body.parent!==rig.root || !rig.body.children.length)
      throw Error('Scene removed locked character '+id);
  }
  // Bind replacement drawings too, even if they captured the initial pose.
  if(customize)for(const [id,rig] of cast)bindPose(id,rig);
  const cam=new THREE.OrthographicCamera(-800,800,450,-450,.1,2000);
  const grainRandom=random(40);
  const grain=canvas(400,300), gc=grain.getContext('2d');
  const noise=gc.createImageData(400,300);
  for(let i=0;i<noise.data.length;i+=4){
    noise.data[i]=noise.data[i+1]=noise.data[i+2]=grainRandom()>.5?255:0;
    noise.data[i+3]=grainRandom()*19;
  }
  gc.putImageData(noise,0,0);
  function update(t){
    frameTime=t;
    try{return paintFrame(t)}
    finally{frameTime=undefined}
  }
  function paintFrame(t){
    const i=Math.max(0,TL.shots.findLastIndex(s=>s.start<=t));
    const shot=TL.shots[i], end=TL.shots[i+1]?.start??TL.duration;
    const u=Math.max(0,Math.min(1,(t-shot.start)/(end-shot.start)));
    const from=shot.camera??[800,450,1], to=shot.toCamera??from;
    const frame=world.hasCamera?world.cameraAt(t):from.map((v,j)=>mix(v,to[j],u*u*(3-2*u)));
    const [x,y,z]=frame;
    panorama?.(frame);
    cam.position.set(x,-y,500); cam.zoom=z;
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const set=shot.set??'orchard';
    sets.forEach((v,k)=>{v.set.visible=k===set; if(v.set.visible) v.move(x-800,t,shot.rain);});
    const poseT=TL.poseFps?Math.max(shot.start,Math.floor(t*TL.poseFps)/TL.poseFps):t;
    const beat=beatAt(poseT,TL.beats,TL.bpm);
    const live=director.at(t), story=storyAt(TL.story,t);
    updateProps(t,story.values);
    for(const [id,rig] of cast){
      const track=live.get(id);
      const a=track?.a??shot.actors[id];
      rig.root.visible=!!a;
      if(!a) continue;
      const cue=lipSync?undefined:TL.mouthCues?.find(q=>q.actor===id&&t>=q.start&&t<q.end);
      const start=track?.start??shot.start,finish=track?.end??end;
      const local=Math.max(0,poseT-start);
      const firstBeat=beatAt(start,TL.beats,TL.bpm);
      const length=beatAt(finish,TL.beats,TL.bpm)-firstBeat;
      const pose=poseAt(a,local);
      const progress=pose.action==='walk'?(beat-firstBeat)/length:track?local/(finish-start):u;
      const pause=pose.action==='sing' && TL.music?.singer===id && TL.lyricsSource;
      rig.pose(pose,poseT,beat+(a.phase??0),progress,cue?.shape??(pause?'rest':undefined),((a.toX??a.x)-a.x)/length);
      if(!animalKinds.includes(TL.cast[id].kind))
        animate(rig,pose,{t:poseT,local,beat:beat+(a.phase??0),u,shot,actor:a,TL});
    }
    const section=TL.sections?.find(s=>s.start<=t&&t<s.end);
    extra?.({t,shot,u,beat,cam,section,story,live,frame});
    return {shot,beat,story,live,frame};
  }
  function overlay(c,t,{shot,beat}){
    c.save();
    c.scale(TL.w/1600,TL.h/900);
    if(shot.rain) {
      c.fillStyle='#132f4b25'; c.fillRect(0,0,1600,900);
    }
    if(TL.grain!==false){
      c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,1600,900);
    }
    function label(text,x,y,size,color,max,outline){
      c.font='800 '+size+'px "Be Vietnam Pro"'; c.textAlign='center'; c.lineJoin='round';
      c.lineWidth=size*.16; c.strokeStyle=outline; c.strokeText(text,x,y,max);
      c.fillStyle=color;c.fillText(text,x,y,max);
    }
    if(shot.callout&&cast.get(shot.callout.actor).root.visible){
      const {text,actor}=shot.callout;
      const v=cast.get(actor).head.getWorldPosition(new THREE.Vector3()).project(cam);
      const x=Math.min(1400,Math.max(200,800+800*v.x));
      label(text,x,Math.max(95,450-450*v.y-240*cam.zoom),56+5*Math.cos(beat*2*Math.PI),'#ba493c',370,'#fff7df');
    }
    const lyric=TL.lyrics.find(l=>l.start<=t&&t<l.end);
    if(lyric && TL.music?.karaoke && lyric.words?.length){
      c.save();
      c.font='800 51px "Be Vietnam Pro"';
      const widths=lyric.words.map(w=>c.measureText(w.text).width);
      const width=widths.reduce((a,b)=>a+b,0)+14*(widths.length-1);
      c.translate(800,811);c.scale(Math.min(1,1380/width),1);
      let left=-width/2;
      lyric.words.forEach((word,i)=>{
        const active=t>=word.start && t<word.end;
        label(word.text,left+widths[i]/2,0,51,active?'#ffd959':'#fffbea',widths[i]+1,'#49364c');
        left+=widths[i]+14;
      });
      c.restore();
    } else if(lyric) label(lyric.text,800,811,51,'#fffbea',1380,'#49364c');
    c.globalAlpha=.55;
    label(TL.channel,800,865,26,'#ffffff',700,'#34294444');
    c.restore();
  }
  update(0);
  return {root,cam,update,overlay,cast,sets,world,director,lipAt};
}
