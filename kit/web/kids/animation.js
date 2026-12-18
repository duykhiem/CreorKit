// Upper-body motion layered over cast.pose(). No frame history: shots can render in parallel.
import {LinearInterpolant, MathUtils, Vector3} from 'three';

const {clamp, lerp, smootherstep} = MathUtils;
const hands = ['left', 'right'];
const TAU = Math.PI * 2;

// Angles are radians from downward vertical. The elbow is relative to its upper arm.
// Keep the hips and feet under control of the base action, including during a walk.
const paired = (upper, forearm) => ({
  leftArm: upper, leftElbow: forearm, rightArm: -upper, rightElbow: -forearm
});
const gestures = {
  nod: ({hit}) => ({headY: 13*hit, tilt: .07*hit}),
  bow: ({u}) => {
    const depth = smootherstep(u,0,.38) * (1-smootherstep(u,.56,1));
    return {...paired(.18,-1.13), bodyY: 19*depth, headY: 21*depth, tilt: .13*depth};
  },
  sway: ({wave,lag}) => ({lean: .19*wave, tilt: -.12*lag}),
  cheer: ({hit}) => ({...paired(1.84+.24*hit,.57), bodyY: 8*hit, headY: -6*hit}),
  peekaboo: ({hit}) => ({...paired(1.45+.68*hit,1.28), headY: 19*hit}),
  flutter: ({wave,lag}) => ({...paired(1.43+.48*wave,.28*lag), lean: .05*wave}),
  row: ({wave,lag}) => ({...paired(.72+.5*wave,-.82+.56*lag), bodyY: 10*wave}),
  wave: ({wave}) => ({rightArm: -1.65, rightElbow: -1.14-.34*wave}),
  clap: ({hit}) => ({...paired(1.1-1.12*hit,-.71*hit), bodyY: 5*hit}),
  drum: ({wave}) => ({
    leftArm:.85, rightArm:-.85, leftElbow:.61+.78*wave, rightElbow:-.61+.78*wave,
    lean:.055*wave
  })
};
export const motions = Object.freeze(Object.keys(gestures));

const curves = new WeakMap();
function sample(path, local) {
  if (typeof path[0] === 'number') return path.slice();
  let curve = curves.get(path);
  if (!curve) {
    curve = new LinearInterpolant(Float64Array.from(path, k=>k.at),
      new Float64Array(path.flatMap(k=>[k.x,k.y])), 2);
    curves.set(path, curve);
  }
  return Array.from(curve.evaluate(local));
}

// Props and hands can sample exactly the same stage-space path, in shot seconds.
export function targetAt(shot, target, local) {
  if (typeof target === 'string') {
    if (!Object.hasOwn(shot.targets ?? {},target)) throw Error('Unknown target: '+target);
    target = shot.targets[target];
  }
  return sample(target,local);
}

function checkTarget(path,duration,label) {
  if (!Array.isArray(path) || !path.length) throw Error(label+' must be [x,y] or keyframes');
  if (path.length===2 && path.every(Number.isFinite)) return;
  let prev=-1;
  for (const p of path) {
    if (![p?.x,p?.y,p?.at].every(Number.isFinite) || p.at<0 || p.at<=prev || p.at>duration+1e-9)
      throw Error(label+' needs x, y and increasing at within the shot');
    prev=p.at;
  }
}

function checkInterval(item,duration,label) {
  if (![item?.start,item?.end].every(Number.isFinite) ||
      item.start<0 || item.start>=item.end || item.end>duration+1e-9)
    throw Error(label+' needs 0 <= start < end <= shot duration');
  const fade = item.fade;
  if (fade!==undefined && (!Number.isFinite(fade) || fade<0 || 2*fade>item.end-item.start+1e-9))
    throw Error(label+'.fade must fit twice in the interval');
  if (item.weight!==undefined && (!Number.isFinite(item.weight) || item.weight<0 || item.weight>1))
    throw Error(label+'.weight must be in [0,1]');
}

export function validateAnimation(tl) {
  for (const [i,shot] of tl.shots.entries()) {
    const duration=(tl.shots[i+1]?.start ?? tl.duration)-shot.start;
    if (shot.targets!==undefined && (!shot.targets || typeof shot.targets!=='object' || Array.isArray(shot.targets)))
      throw Error('shots['+i+'].targets must map names to stage coordinates');
    for (const [name,path] of Object.entries(shot.targets??{}))
      checkTarget(path,duration,'targets.'+name);
    for (const [id,actor] of Object.entries(shot.actors)) {
      const label='shots['+i+'].actors.'+id;
      for (const field of ['clips','reaches']) {
        if (actor[field]!==undefined && !Array.isArray(actor[field])) throw Error(label+'.'+field+' must be an array');
      }
      const clips=actor.clips??[];
      clips.forEach((clip,j)=>{
        const where=label+'.clips['+j+']';
        checkInterval(clip,duration,where);
        if (!motions.includes(clip.name)) throw Error(where+'.name expected '+motions.join(', '));
        if (clip.rate!==undefined && (!Number.isFinite(clip.rate)||clip.rate<=0)) throw Error(where+'.rate must be positive');
        if (clip.phase!==undefined && !Number.isFinite(clip.phase)) throw Error(where+'.phase must be finite');
        if ((j>0 && (clip.start<=clips[j-1].start || clip.end<=clips[j-1].end)) ||
            (j>1 && clip.start<clips[j-2].end))
          throw Error(where+' must advance in time and overlap at most one preceding clip');
      });
      const last={left:0,right:0};
      for (const [j,r] of (actor.reaches??[]).entries()) {
        const where=label+'.reaches['+j+']';
        checkInterval(r,duration,where);
        if (!hands.includes(r.hand) || r.start<last[r.hand])
          throw Error(where+' needs left or right and ordered non-overlapping reaches per hand');
        last[r.hand]=r.end;
        if (r.bend!==undefined && ![-1,1].includes(r.bend)) throw Error(where+'.bend must be -1 or 1');
        if (typeof r.target==='string') {
          if (!Object.hasOwn(shot.targets??{},r.target)) throw Error(where+' unknown target '+r.target);
        } else checkTarget(r.target,duration,where+'.target');
      }
    }
  }
}

function fadeIn(item, elapsed, available=Infinity) {
  const fade=Math.min(available,item.fade??Math.min(.16,(item.end-item.start)/2));
  return fade===0 ? 1 : smootherstep(elapsed,0,fade);
}

// Closed-form two-link IK. Solve in the shoulder parent's coordinates, so a
// mirrored or scaled actor uses the same elbow convention as an unflipped one.
export function reachHand(rig, hand, target, {bend=hand==='right'?-1:1, weight=1}={}) {
  const chain=rig.arms[hands.indexOf(hand)];
  if (!chain) throw Error('Unknown hand: '+hand);
  const {arm,elbow}=chain;
  const point=new Vector3(target[0],target[1],0);
  rig.root.parent.localToWorld(point);
  arm.parent.worldToLocal(point).sub(arm.position);
  const first=elbow.position;
  const palm=rig.anchors[hand+'Hand'].position;
  const a=Math.hypot(first.x,first.y), b=Math.hypot(palm.x,palm.y);
  const radius=Math.hypot(point.x,point.y);
  const d=clamp(radius,Math.abs(a-b),a+b);
  const turn=bend*Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1));
  const base=Math.atan2(first.y,first.x);
  const aim=radius<1e-9 ? base : Math.atan2(point.y,point.x);
  const shoulderAngle=aim-base-Math.atan2(b*Math.sin(turn),a+b*Math.cos(turn));
  const elbowAngle=turn+base-Math.atan2(palm.y,palm.x);
  for (const [joint,angle] of [[arm,shoulderAngle],[elbow,elbowAngle]]) {
    const delta=angle-joint.rotation.z;
    joint.rotation.z+=Math.atan2(Math.sin(delta),Math.cos(delta))*clamp(weight,0,1);
  }
  return Math.abs(radius-d)<1e-7;
}

function applyClips(rig,pose,clips,local,beat) {
  const channels = {
    lean:[rig.body.rotation,'z'], bodyY:[rig.body.position,'y'],
    tilt:[rig.head.rotation,'z'], headY:[rig.head.position,'y'],
    leftArm:[rig.arms[0].arm.rotation,'z'], rightArm:[rig.arms[1].arm.rotation,'z'],
    leftElbow:[rig.arms[0].elbow.rotation,'z'], rightElbow:[rig.arms[1].elbow.rotation,'z']
  };
  const changes={};
  for (const [i,c] of clips.entries()) {
    if (local<c.start || local>=c.end) continue;
    const prev=clips[i-1], next=clips[i+1];
    const attack=prev && prev.end>c.start ? smootherstep(local,c.start,prev.end)
      : fadeIn(c,local-c.start,(next?.start??c.end)-c.start);
    const release=next && next.start<c.end ? 1-smootherstep(local,next.start,c.end)
      : fadeIn(c,c.end-local,c.end-(prev?.end??c.start));
    const weight=(c.weight??1)*attack*release;
    const angle=TAU*(beat*(c.rate??1)+(c.phase??0));
    const motion=gestures[c.name]({
      u:(local-c.start)/(c.end-c.start), wave:Math.sin(angle),
      lag:Math.sin(angle-.5), hit:(1+Math.cos(angle))*.5
    });
    for (const [key,v] of Object.entries(motion)) {
      const [obj,axis]=channels[key];
      const limb=key.endsWith('Arm')||key.endsWith('Elbow');
      if (limb && pose[key]!==undefined) continue;
      // A shared baseline avoids dipping back to idle in the middle of an overlap.
      changes[key]=(changes[key]??0)+weight*(limb?v-obj[axis]:v);
    }
  }
  for (const [key,delta] of Object.entries(changes)) {
    const [obj,axis]=channels[key];
    obj[axis]+=delta;
  }
}

export function animate(rig,pose,{local,beat,actor,shot}) {
  if (actor.clips?.length) applyClips(rig,pose,actor.clips,local,beat);
  for (const r of actor.reaches??[]) {
    if (local<r.start || local>=r.end) continue;
    const weight=(r.weight??1)*fadeIn(r,local-r.start)*fadeIn(r,r.end-local);
    reachHand(rig,r.hand,targetAt(shot,r.target,local),{bend:r.bend,weight});
  }
}
