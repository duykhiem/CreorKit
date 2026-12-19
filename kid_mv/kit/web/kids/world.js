// All times are absolute seconds. World units use the kids stage (x right, y down).
import {MathUtils, Box2, Vector2} from 'three';

const {lerp, smootherstep} = MathUtils;
const WIDTH = 1600, HEIGHT = 900;
const center = [WIDTH/2, HEIGHT/2];

function check(ok, message) {
  if (!ok) throw new Error('world: '+message);
}
function tuple(a, n) {
  return Array.isArray(a) && a.length===n && a.every(Number.isFinite);
}
function view(camera) {
  check(tuple(camera,3) && camera[2]>0, 'expected [x,y,positive zoom]');
  return camera;
}
function checkSubject({x,y,w=0,h}) {
  check([x,y,w,h].every(Number.isFinite) && w>=0 && h>0, 'expected subject center x,y, w>=0, h>0');
}
function checkPadding(padding) {
  check(Number.isFinite(padding) && padding>=0 && padding<.5, 'padding must be in [0, 0.5)');
}

// The tallest subject sets the desired zoom. Extents of all subjects take precedence.
export function frameSubjects(subjects, {ratio=.35,padding=.08}={}) {
  check(Array.isArray(subjects) && subjects.length, 'empty subject list');
  check(Number.isFinite(ratio) && ratio>0 && ratio<=1, 'ratio must be in (0, 1]');
  checkPadding(padding);
  const bounds = new Box2();
  let tallest = 0;
  for (const subject of subjects) {
    checkSubject(subject);
    const {x,y,w=0,h} = subject;
    bounds.expandByPoint(new Vector2(x-w/2,y-h/2));
    bounds.expandByPoint(new Vector2(x+w/2,y+h/2));
    tallest = Math.max(tallest,h);
  }
  const {x,y} = bounds.getCenter(new Vector2());
  const span = bounds.getSize(new Vector2());
  const fit = (1-2*padding)*Math.min(WIDTH/span.x, HEIGHT/span.y);
  return [x, y, Math.min(fit, HEIGHT*ratio/tallest)];
}

// Screen fractions for staging checks use the same center boxes as frameSubjects.
export function inspectFrame(camera, subjects, {padding=.08,maxRatio=.65}={}) {
  const [cx,cy,zoom] = view(camera), warnings = [];
  checkPadding(padding);
  check(Number.isFinite(maxRatio) && maxRatio>0, 'maxRatio must be positive');
  subjects.forEach((subject,i)=>{
    checkSubject(subject);
    const {id=i,x,y,w=0,h} = subject, ratio = h*zoom/HEIGHT;
    if (ratio>maxRatio+1e-9) warnings.push({id,issue:'large',ratio});
    const dx = (Math.abs(x-cx)+w/2)*zoom/WIDTH;
    const dy = (Math.abs(y-cy)+h/2)*zoom/HEIGHT;
    if (Math.max(dx,dy)>.5-padding+1e-9) warnings.push({id,issue:'edge',ratio});
  });
  return warnings;
}

export function parallax(camera, factor, origin=center) {
  const [x,y] = view(camera);
  check(Number.isFinite(factor) && tuple(origin,2), 'invalid parallax factor or origin');
  return [(x-origin[0])*(1-factor),(y-origin[1])*(1-factor)];
}

export function handoff(t,start,end) {
  check([t,start,end].every(Number.isFinite) && start<end, 'handoff needs finite t and start < end');
  return smootherstep(t,start,end);
}

function hermite(a,b,v0,v1,u) {
  return lerp(a,b,u*u*(3-2*u))+u*(1-u)*((1-u)*v0-u*v1);
}

// Moving targets can be evaluated from the current pose on every frame.
// Pass through the wide view without stopping the pan or overshooting the zoom.
export function handoffCamera(t,start,end,from,to,wide) {
  const u=handoff(t,start,end);
  view(from); view(to);
  if (wide) view(wide);
  return from.map((x,j)=>{
    if (!wide) return lerp(x,to[j],u);
    const a=wide[j]-x, b=to[j]-wide[j];
    const speed=a*b<=0 ? 0 : 2*a*b/(a+b);
    return u<.5 ? hermite(x,wide[j],a,speed,2*u) : hermite(wide[j],to[j],speed,b,2*u-1);
  });
}

// Monotone cubic Hermite interpolation. At uneven key times a weighted harmonic
// mean of adjacent slopes keeps a continuous velocity without overshooting.
function tangent(left,key,right,j) {
  if (!left || !right || key.stop || key.cut || right.cut) return 0;
  const h0=key.at-left.at, h1=right.at-key.at;
  const d0=(key.value[j]-left.value[j])/h0, d1=(right.value[j]-key.value[j])/h1;
  if (d0*d1<=0) return 0;
  const a=h0+2*h1, b=2*h0+h1;
  return (a+b)/(a/d0+b/d1);
}

function cameraTrack(camera, point) {
  check(Array.isArray(camera) && camera.length, 'camera needs one or more keys');
  const keys=camera.map((source,i)=>{
    const k=Array.isArray(source) ? {at:source[0],x:source[1],y:source[2],zoom:source[3]} : source;
    check(Number.isFinite(k?.at) && k.at>=0, 'invalid camera time at key '+i);
    if (Array.isArray(source)) check(tuple(source,4), 'expected [at,x,y,zoom]');
    for (const flag of ['stop','cut']) if (flag in k) check(typeof k[flag]==='boolean', flag+' must be boolean');
    function position(s) {
      return s.anchor===undefined ? [s.x,s.y] : point(s.anchor,s.dx,s.dy);
    }
    let value;
    if (k.subjects!==undefined) {
      check(Array.isArray(k.subjects) && k.zoom===undefined && k.anchor===undefined &&
        k.x===undefined && k.y===undefined, 'subjects determine the camera center and zoom');
      value=frameSubjects(k.subjects.map(s=>{
        const [x,y]=position(s);
        return {...s,x,y};
      }),k);
    } else value=view([...position(k),k.zoom??1]);
    return {at:k.at, value, stop:k.stop, cut:k.cut};
  });
  for (let i=1;i<keys.length;i++) check(keys[i].at>keys[i-1].at, 'camera times must increase');
  keys.forEach((k,i)=>k.velocity=k.value.map((_,j)=>tangent(keys[i-1],k,keys[i+1],j)));
  return t=>{
    check(Number.isFinite(t), 'invalid camera sample time');
    const i=Math.max(0,keys.findLastIndex(k=>k.at<=t));
    const a=keys[i], b=keys[i+1];
    if (t<=a.at || !b || b.cut) return a.value.slice();
    const dt=b.at-a.at, u=(t-a.at)/dt;
    return a.value.map((v,j)=>hermite(v,b.value[j],dt*a.velocity[j],dt*b.velocity[j],u));
  };
}

function presenceTrack(windows) {
  check(windows && typeof windows==='object', 'windows must be an object or array');
  const tracks=new Map();
  for (const [key,w] of Object.entries(windows)) {
    const id=Array.isArray(windows) ? w?.id : key;
    check(typeof id==='string' && id.length && !tracks.has(id), 'window needs a unique id');
    const {start,end,lead=0,tail=0}=w??{};
    check([start,end,lead,tail].every(Number.isFinite) && start>=0 && start<end && lead>=0 && tail>=0,
      'invalid window '+id);
    tracks.set(id,{start,end,lead,tail});
  }
  return (id,t)=>{
    check(tracks.has(id) && Number.isFinite(t), 'unknown window or invalid sample time for '+id);
    const {start,end,lead,tail}=tracks.get(id);
    const visible=t>=start-lead && t<end+tail;
    const phase=!visible ? 'hidden' : t<start ? 'enter' : t<end ? 'active' : 'exit';
    const weight=!visible ? 0 : t<start ? handoff(t,start-lead,start)
      : t<end ? 1 : 1-handoff(t,end,end+tail);
    return {visible,phase,weight,local:t-start};
  };
}

export function createWorld({anchors={},camera,windows={}}={}) {
  check(anchors && typeof anchors==='object' && !Array.isArray(anchors), 'anchors must map names to [x,y]');
  const points=new Map();
  for (const [name,p] of Object.entries(anchors)) {
    check(tuple(p,2), 'expected [x,y] for '+name);
    points.set(name,p.slice());
  }
  function point(name,dx=0,dy=0) {
    check(points.has(name), 'unknown anchor '+name);
    check([dx,dy].every(Number.isFinite), 'invalid anchor offset');
    const [x,y]=points.get(name);
    return [x+dx,y+dy];
  }
  const cameraAt=cameraTrack(camera===undefined ? [[0,...center,1]] : camera,point);
  function apply(cam,t) {
    const frame=cameraAt(t), [x,y,zoom]=frame;
    cam.position.set(x,-y,500);
    cam.zoom=zoom;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    return frame;
  }
  return {point,cameraAt,apply,hasCamera:camera!==undefined,window:presenceTrack(windows)};
}
