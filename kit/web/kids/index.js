import * as THREE from 'three';
import {group,painter,random,brushes} from './paint.js';
import {scenery,palettes} from './sets.js';
import {character,actions,moods,mouths,views,validateCharacter} from './cast.js';
import {animate,validateAnimation} from './animation.js';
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
const joints=['lookX','lookY','tilt','leftArm','rightArm','leftElbow','rightElbow'];
function poseFields(a,id){
  if(a.view!==undefined) check(a.view,views,'view');
  if(a.action!==undefined) check(a.action,actions,'action');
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
    for(const k of ['mood','action','mouth','view']) if(k in key) a[k]=key[k];
  }
  for(const k of joints){
    let at=0;
    for(const key of actor.keys){
      if(!(k in key)) continue;
      if(key.at>seconds){
        if(k in a || ['lookX','lookY','tilt'].includes(k)){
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
  if(tl.w*9!==tl.h*16) throw Error('kids_mv requires 16:9');
  if(!tl.cast || !Object.keys(tl.cast).length) throw Error('Missing cast');
  if(tl.poseFps!=null && !(Number.isFinite(tl.poseFps)&&tl.poseFps>0)) throw Error('Invalid poseFps');
  for(const [id,a] of Object.entries(tl.cast)){
    check(a.kind,['fox','rabbit','child'],id);
    validateCharacter(a,id);
    numeric(a.delay??0,id+'.delay');
  }
  for(const [i,s] of tl.shots.entries()){
    check(s.set??'orchard',Object.keys(palettes),'set');
    if(!s.actors || !Object.keys(s.actors).length) throw Error('Missing actors in shot '+i);
    for(const [id,a] of Object.entries(s.actors)){
      check(id,Object.keys(tl.cast),'actor');
      poseFields(a,id);
      numeric(a.x,id+'.x');numeric(a.y,id+'.y');
      for(const k of ['scale','toX','toY','phase']) if(k in a) numeric(a[k],id+'.'+k);
      if(a.scale<=0) throw Error('scale must be positive');
      let previous=-1;
      for(const key of a.keys??[]){
        numeric(key.at,id+'.keys.at');
        if(key.at<0||key.at<=previous||key.at+s.start> (tl.shots[i+1]?.start??tl.duration)) throw Error('Invalid key time for '+id);
        previous=key.at;
        poseFields(key,id);
      }
    }
    for(const key of ['camera','toCamera']) if(s[key]!=null){
      const v=s[key];
      if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite)||v[2]<1) throw Error(key+' expects [x,y,zoom>=1]');
    }
    if(s.callout) {
      check(s.callout.actor,Object.keys(s.actors),'callout.actor');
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

export function stage({TL,canvas},customize) {
  validate(TL);
  const art=painter(canvas),root=new THREE.Group();
  root.scale.y=-1;
  const sets=new Map(),cast=new Map();
  for(const id of new Set(TL.shots.map(s=>s.set??'orchard'))) sets.set(id,scenery(root,art,id,TL.palette));
  let order=20;
  for(const [id,actor] of Object.entries(TL.cast)){
    cast.set(id,character(root,art,order,actor)); order+=30;
  }
  const extra=customize?.({root,art,cast,sets,THREE,brushes,group,TL});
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
    const i=Math.max(0,TL.shots.findLastIndex(s=>s.start<=t));
    const shot=TL.shots[i], end=TL.shots[i+1]?.start??TL.duration;
    const u=Math.max(0,Math.min(1,(t-shot.start)/(end-shot.start)));
    const from=shot.camera??[800,450,1], to=shot.toCamera??from;
    const [x,y,z]=from.map((v,j)=>mix(v,to[j],u*u*(3-2*u)));
    cam.position.set(x,-y,500); cam.zoom=z;
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const set=shot.set??'orchard';
    sets.forEach((v,k)=>{v.set.visible=k===set; if(v.set.visible) v.move(x-800,t,shot.rain);});
    const poseT=TL.poseFps?Math.max(shot.start,Math.floor(t*TL.poseFps)/TL.poseFps):t;
    const beat=beatAt(poseT,TL.beats,TL.bpm);
    const firstBeat=beatAt(shot.start,TL.beats,TL.bpm);
    const length=beatAt(end,TL.beats,TL.bpm)-firstBeat;
    for(const [id,rig] of cast){
      const a=shot.actors[id];
      rig.root.visible=!!a;
      if(!a) continue;
      const cue=TL.mouthCues?.find(q=>q.actor===id&&t>=q.start&&t<q.end);
      const pose=poseAt(a,poseT-shot.start);
      const progress=a.action==='walk'?(beat-firstBeat)/length:u;
      const pause=pose.action==='sing' && TL.music?.singer===id && TL.lyricsSource;
      rig.pose(pose,poseT,beat+(a.phase??0),progress,cue?.shape??(pause?'rest':undefined),((a.toX??a.x)-a.x)/length);
      animate(rig,pose,{t:poseT,local:poseT-shot.start,beat:beat+(a.phase??0),u,shot,actor:a,TL});
    }
    const section=TL.sections?.find(s=>s.start<=t&&t<s.end);
    extra?.({t,shot,u,beat,cam,section});
    return {shot,beat};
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
    if(shot.callout){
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
  return {root,cam,update,overlay,cast,sets};
}
