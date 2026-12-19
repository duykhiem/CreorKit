#!/usr/bin/env node
// Geometry and timing audit. Runs the project's trusted scene.js, without a GL context.
import {loadCast} from './cast_assets.mjs';
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {createCanvas} from '@napi-rs/canvas';
import * as THREE from 'three';
import * as Kids from './web/kids/index.js';
import {random} from './web/kids/paint.js';
import {reviewMouth} from './review_mouth.mjs';
import {reviewProportions} from './review_proportions.mjs';
import {depthFactor,groundAt} from './web/kids/perspective.js';

const usage = `From a trusted kid_mv project in videos/<slug> after music_timeline.py:
  node ../../kid_mv/kit/kids_qa.mjs [--strict]   write kids-qa.json, fail on warnings with --strict
  node ../../kid_mv/kit/kids_qa.mjs inspect <second> [second ...]   print exact samples only`;
const round=n=>Number(n.toFixed(5));

// Transparent margins on a painted plane can exceed the size of the artwork.
// Find the occupied rectangle once per texture, then project its four corners.
const ink=new WeakMap();
function corners(mesh) {
  const map=mesh.material.map, {data,width,height}=map?.image??{};
  if (!data || !map.isDataTexture || mesh.geometry.type!=='PlaneGeometry') return null;
  if (ink.has(map)) return ink.get(map);
  let x0=width, x1=-1, y0=height, y1=-1;
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    if (data[4*(y*width+x)+3]<32) continue;
    x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y);
  }
  const points=[];
  if (x1>=0) for(const x of [x0,x1+1]) for(const y of [y0,y1+1])
    points.push(new THREE.Vector3(x/width-.5,y/height-.5,0));
  ink.set(map,points);
  return points;
}

function stageBox(rig,root) {
  // A detached rig may still contain its previous mesh and world transform.
  // Only actors actually attached to the visible stage can count as caregivers.
  let ancestor=rig.root;
  while(ancestor && ancestor!==root) {
    if(!ancestor.visible)return null;
    ancestor=ancestor.parent;
  }
  if(!ancestor?.visible)return null;
  const box=new THREE.Box3(), p=new THREE.Vector3();
  rig.root.traverseVisible(node=>{
    if(!node.isMesh || node===rig.shadow || node.material.opacity===0) return;
    const local=corners(node);
    if(local) for(const corner of local) box.expandByPoint(p.copy(corner).applyMatrix4(node.matrixWorld));
    else {
      if(!node.geometry.boundingBox) node.geometry.computeBoundingBox();
      box.union(node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld));
    }
  });
  if(box.isEmpty()) return null;
  const {x,y}=box.getCenter(p), {x:w,y:h}=box.getSize(p);
  return {x,y:-y,w,h};
}

function screenBox({x,y,w,h},[cx,cy,z]) {
  return {x:round(.5+(x-cx)*z/1600),y:round(.5+(y-cy)*z/900),
    w:round(w*z/1600),h:round(h*z/900)};
}

function snapshot(stage,t) {
  const {cam,root,cast}=stage;
  stage.update(t);
  root.updateMatrixWorld(true);
  const frame=[cam.position.x,-cam.position.y,cam.zoom];
  if(!frame.every(Number.isFinite) || frame[2]<=0) throw Error('Invalid camera at '+t);
  const hash=createHash('sha256');
  root.traverseVisible(node=>{
    if(!node.matrixWorld.elements.every(Number.isFinite)) throw Error('Invalid transform at '+t);
    if(node.isMesh) hash.update(JSON.stringify([node.matrixWorld.elements,node.material.opacity,node.renderOrder]));
  });
  const actors={};
  for(const [id,rig] of cast) {
    const box=stageBox(rig,root);
    if(box) actors[id]=screenBox(box,frame);
  }
  // Transforms alone cannot distinguish two cels at the same location.
  for(const [id,rig] of cast) if(rig.root.visible && rig.lip!==undefined)
    hash.update(JSON.stringify([id,rig.lip]));
  return {t:round(t),camera:frame.map(round),actors,signature:hash.digest('hex')};
}

function contact(tl,stage,event,t) {
  const {actor,target,contactAnchor:anchor}=event, rig=stage.cast.get(actor);
  const shot=tl.shots.findLast(s=>s.start<=t);
  let point=stage.director?.paths.get(target)?.(t) ?? tl.world?.anchors?.[target];
  if(!point && Object.hasOwn(shot.targets??{},target)) point=Kids.targetAt(shot,target,t-shot.start);
  if(!rig?.root.visible || !Array.isArray(point)) return {issue:'unresolved-contact'};
  const [x,y]=point;
  let gap;
  if(anchor) {
    const node=rig.anchors?.[anchor];
    if(!node?.isObject3D) return {issue:'unknown-contact-anchor',anchor};
    const p=node.getWorldPosition(new THREE.Vector3());
    gap=Math.hypot(p.x-x,p.y+y);
  } else {
    const box=stageBox(rig,stage.root);
    if(!box) return {issue:'empty-actor'};
    gap=Math.hypot(Math.max(0,Math.abs(box.x-x)-box.w/2),Math.max(0,Math.abs(box.y-y)-box.h/2));
  }
  const screenGap=round(gap*stage.cam.zoom);
  return {anchor:anchor??'bounds',screenGap,...(screenGap>32 ? {issue:'contact-gap'}:{})};
}

const visible=box=>box && Math.abs(box.x-.5)<=.5+box.w/2 && Math.abs(box.y-.5)<=.5+box.h/2;

// Geometry alone cannot tell supervision from coincidence. Require a runtime
// observation on hazardous shots, tied to the same state as the drawing.
function safetyAudit(tl,stage,mark,samples,at,warnings) {
  const safety=tl.direction?.safety;
  if(!tl.safetyReview && !safety) return null;
  const spans=Array.isArray(safety?.spans)?safety.spans:[];
  const bySpan=spans.map(()=>new Set()), reported=new Set();
  const coverage={spans:spans.length,checkedFrames:0,hazardFrames:0,actors:Object.create(null)};
  const report=(i,frame,issue,actor)=>{
    const key=JSON.stringify([i,issue,actor]);
    if(reported.has(key))return;
    reported.add(key);
    warnings.push({issue:'safety-'+issue,span:i,frame,t:round(frame/tl.fps),actor});
  };
  if(tl.direction?.draft!==false)report(-1,0,'draft');
  if(!spans.length)report(-1,0,'missing');
  for(const [i,s] of spans.entries()){
    if(!s || !Number.isFinite(s.start) || !Number.isFinite(s.end) ||
        !Array.isArray(s.actors) || !Array.isArray(s.hazards) ||
        s.start<0 || s.end<=s.start || s.end>tl.duration) {
      report(i,0,'invalid-span');
      continue;
    }
    mark(s.start); mark(s.end); mark((s.start+s.end)/2);
    const stride=s.hazards.length?1:Math.max(1,Math.floor(tl.fps/2));
    for(let f=at(s.start);f<at(s.end);f+=stride)samples.add(f);
  }
  function observe(row,t){
    const i=spans.findIndex(s=>s && s.start<=t && t<s.end);
    const s=spans[i], f=row.frame;
    if(!s || !Array.isArray(s.actors) || !Array.isArray(s.hazards))return report(i,f,'missing-span');
    coverage.checkedFrames++;
    const actual=stage.safetyAt?.(t);
    for(const [actor,box] of Object.entries(row.actors)){
      if(!visible(box))continue;
      bySpan[i].add(actor);
      coverage.actors[actor]=(coverage.actors[actor]??0)+1;
      if(!s.actors.includes(actor))report(i,f,'undeclared-actor',actor);
      const age=tl.cast[actor]?.ageBand;
      if(age && age!=='unknown' && age!==safety.ages?.[actor])report(i,f,'age-conflict',actor);
    }
    if(actual && (!Array.isArray(actual.hazards) || actual.hazards.some(h=>!s.hazards.includes(h))))
      report(i,f,'unreviewed-hazard');
    if(!s.hazards.length)return;
    coverage.hazardFrames++;
    if(!Array.isArray(actual?.hazards))return report(i,f,'missing-observation');
    if(s.hazards.some(h=>!actual.hazards.includes(h)))report(i,f,'hazard-mismatch');
    for(const child of s.actors){
      const age=safety.ages?.[child];
      if(age==='adult')continue;
      if(!['preschool','child'].includes(age))report(i,f,'unknown-age',child);
      const adult=s.caregiver, a=row.actors[adult], b=row.actors[child];
      if(!visible(b))continue;
      if(!visible(a) || safety.ages?.[adult]!=='adult')report(i,f,'missing-caregiver',child);
      else {
        // Screen distance is an editorial alarm, not proof of physical safety.
        const gap=Math.hypot(Math.max(0,Math.abs(a.x-b.x)-(a.w+b.w)/2)*1600,
          Math.max(0,Math.abs(a.y-b.y)-(a.h+b.h)/2)*900);
        if(gap>Math.max(a.h,b.h)*900)report(i,f,'caregiver-distant',child);
      }
      if(actual.supervising?.[child]!==adult || !actual.zones?.[child] ||
         actual.zones[child]!==actual.zones[adult])report(i,f,'supervision',child);
      if(s.hazards.includes('boat') && !(Array.isArray(actual.lifeJackets) && actual.lifeJackets.includes(child)))
        report(i,f,'missing-jacket',child);
    }
  }
  function finish(){
    spans.forEach((s,i)=>{
      if(Array.isArray(s?.actors))for(const actor of s.actors)
        if(!bySpan[i].has(actor))report(i,at(s.start),'untracked-actor',actor);
    });
    return coverage;
  }
  return {observe,finish};
}

// Check adjacent rendered frames even when a cue is between two frame times.
export function audit(tl,stage) {
  const fps=tl.fps, last=Math.ceil(tl.duration*fps)-1;
  const samples=new Set([0,last]), cuts=new Set(), warnings=[], contacts=[];
  const at=t=>Math.ceil(t*fps-1e-8);
  function mark(t,cut=false) {
    if(!Number.isFinite(t)) return;
    const f=at(t);
    if(cut) cuts.add(f);
    for(const j of [f-1,f,f+1]) if(j>=0 && j<=last) samples.add(j);
  }
  const events=tl.story?.events??[];
  const projection=tl.perspective;
  const sizes=projection?.actors??{};
  const factor=(id,t)=>sizes[id]?.ground?depthFactor(projection,groundAt(sizes[id].ground,t)):1;
  for(const spec of Object.values(sizes)){
    const keys=spec.ground??[];
    for(let i=0;i<keys.length;i++){
      mark(keys[i][0]);
      if(i)mark((keys[i-1][0]+keys[i][0])/2);
    }
  }
  const sizeIssues=new Set();
  const safety=safetyAudit(tl,stage,mark,samples,at,warnings);
  const anatomy=reviewProportions(tl,stage);
  if(tl.lipSyncReport?.policy==='sources'){
    for(const line of tl.lyrics??[]) for(const word of line.words??[line]) {
      mark(word.start); mark((word.start+word.end)/2); mark(word.end);
    }
    for(const cue of tl.mouthCues??[]){
      mark(cue.start); mark((cue.start+cue.end)/2); mark(cue.end);
    }
  }
  const vocals=new Map();
  if(tl.lipSyncReport) for(const note of tl.vocalEvents){
    const {actor,line,word,start,end}=note;
    // Sample an actual displayed frame near the vowel. Rounding to nearest
    // can land before its onset or inside the next singer's phrase.
    const first=at(start), stop=at(end);
    if(first>=stop){
      warnings.push({frame:first,t:start,issue:'vocal-under-one-frame',actor,line,word});
      continue;
    }
    const f=Math.min(stop-1,Math.max(first,Math.round((start+.45*(end-start))*fps)));
    if(!vocals.has(f)) vocals.set(f,[]);
    vocals.get(f).push(note);
    samples.add(f);
  }
  for(const s of tl.shots) mark(s.start,!!s.cut);
  for(const k of tl.world?.camera??[]) mark(k.at??k[0],k.cut);
  for(const w of Object.values(tl.world?.windows??{})) {
    mark(w.start-(w.lead??0)); mark(w.start); mark(w.end); mark(w.end+(w.tail??0));
  }
  for(const e of events) {
    mark(e.start,e.transition==='cut'); mark(e.enter); mark(e.exit); mark(e.end);
    mark(e.contact); mark(e.changeAt); mark((e.start+e.end)/2);
  }
  for(const p of tl.performances??[]) {
    mark(p.start); mark(p.end);
    if(Array.isArray(p.path)) for(const k of p.path) mark(k[0]);
  }
  for(const path of Object.values(tl.paths??{})) for(const k of path) mark(k[0]);
  const rng=random(417);
  for(let i=0;i<16;i++) mark(Math.floor(rng()*(last+1))/fps);
  const rows=[];
  for(const f of [...samples].sort((a,b)=>a-b)) {
    const t=f/fps, row={frame:f,...snapshot(stage,t)}, prev=rows.at(-1);
    const warn=(issue,extra={})=>warnings.push({frame:f,t:row.t,issue,...extra});
    safety?.observe(row,t);
    anatomy.observe(row,warn);
    // Measure actual ink after custom poses. Remove camera zoom and perspective
    // before comparing adult and child, even on different ground planes.
    if(projection){
      const heights=new Map();
      for(const [actor,spec] of Object.entries(sizes)){
        const box=row.actors[actor];
        if(!box||Math.abs(box.x-.5)>.5+box.w/2||Math.abs(box.y-.5)>.5+box.h/2)continue;
        const height=box.h*900/row.camera[2]/factor(actor,t);
        heights.set(actor,height);
        if(Math.abs(height/spec.height-1)>.24&&!sizeIssues.has(actor)){
          warn('perspective-height',{actor,actual:round(height),expected:spec.height});
          sizeIssues.add(actor);
        }
      }
      for(const {adult,child} of projection.pairs){
        const ratio=heights.get(adult)/heights.get(child);
        const key=adult+'/'+child;
        if(ratio<1.4&&!sizeIssues.has(key)){
          warn('perspective-family',{adult,child,ratio:round(ratio)});
          sizeIssues.add(key);
        }
      }
    }
    reviewMouth(tl,stage,t,warn);
    for(const {actor,line,word,manualOverride} of vocals.get(f)??[]){
      const box=row.actors[actor], lip=stage.cast.get(actor)?.lip;
      if(!box || Math.abs(box.x-.5)>.5+box.w/2 || Math.abs(box.y-.5)>.5+box.h/2)
        warn('singer-not-in-frame',{actor,line,word});
      else if(!manualOverride && !['wide','open','o'].includes(lip))
        warn('singer-mouth-closed',{actor,line,word,lip});
      else if(lip!==stage.lipAt?.(actor,t))
        warn('mouth-track-mismatch',{actor,line,word,lip});
    }
    if(prev && prev.frame===f-1 && !cuts.has(f)) {
      const [x,y,z]=row.camera, [px,py,pz]=prev.camera;
      const shift=Math.hypot((x-px)/1600,(y-py)/900)*z;
      if(shift>.1 || Math.abs(Math.log(z/pz))>.1) warn('camera-jump',{shift:round(shift),zoomFactor:round(z/pz)});
      for(const [actor,b] of Object.entries(row.actors)) {
        const a=prev.actors[actor];
        if(a && Math.hypot(a.x-b.x,a.y-b.y)>.16) warn('actor-jump',{actor});
      }
    }
    for(const e of events) {
      if(f===at(e.contact)) {
        const result=contact(tl,stage,e,t);
        contacts.push({t:row.t,event:e.id,actor:e.actor,target:e.target,...result});
        if(result.issue) warn(result.issue,{event:e.id});
      }
      if(f!==at((e.start+e.end)/2)) continue;
      const box=row.actors[e.actor];
      if(!box || Math.abs(box.x-.5)>.5+box.w/2 || Math.abs(box.y-.5)>.5+box.h/2)
        warn('actor-not-in-frame',{event:e.id,actor:e.actor});
      else if(e.detail){
        if(Math.abs(box.h-e.detail.ratio)>.3)warn('detail-height',{event:e.id,actual:box.h,requested:e.detail.ratio});
      }
      else if(Math.abs(box.h-e.height*factor(e.actor,t))>.15)
        warn('height',{event:e.id,actual:box.h,requested:round(e.height*factor(e.actor,t))});
    }
    rows.push(row);
  }
  // Revisit samples out of order. Late-created panorama tiles are hidden on seek.
  const shuffled=rows.slice();
  for(let i=shuffled.length-1;i>0;i--) {
    const j=Math.floor(rng()*(i+1));
    [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
  }
  for(const row of shuffled) {
    const again=snapshot(stage,row.frame/fps);
    if(again.signature!==row.signature || again.camera.some((v,i)=>v!==row.camera[i]))
      warnings.push({frame:row.frame,t:row.t,issue:'seek-mismatch'});
    delete row.signature;
  }
  return {fps,duration:tl.duration,sampleCount:rows.length,vocalFrames:vocals.size,
    ...(safety?{safety:safety.finish()}:{}),proportions:anatomy.summary,warnings,contacts,samples:rows};
}

export async function main(args) {
  if(args[0]==='--help') return console.log(usage);
  const inspect=args[0]==='inspect';
  if(inspect ? args.length<2 : args.some(a=>a!=='--strict')) throw Error(usage);
  const tl=JSON.parse(readFileSync('timeline.json','utf8'));
  if(!['kid_mv','kids_mv'].includes(tl.mode)||!Number.isFinite(tl.duration*tl.fps)||tl.fps<=0||tl.duration<=0)
    throw Error('Expected a kid_mv timeline with a positive fps and duration');
  const src=readFileSync('scene.js').toString('base64');
  const scene=await import('data:text/javascript;base64,'+src);
  THREE.ColorManagement.enabled=false;
  const stage=await scene.build({TL:tl,THREE,Kids,canvas:createCanvas,assets:await loadCast(tl,process.cwd())});
  if(inspect) {
    const rows=args.slice(1).map(value=>{
      const t=Number(value);
      if(!Number.isFinite(t)||t<0||t>=tl.duration) throw Error('Invalid inspect time '+value);
      const {signature,...row}=snapshot(stage,t);
      return row;
    });
    return console.log(JSON.stringify(rows,null,2));
  }
  const report=audit(tl,stage);
  writeFileSync('kids-qa.json',JSON.stringify(report,null,2)+'\n');
  console.log(`kids-qa.json: ${report.sampleCount} frames checked twice, ${report.contacts.length} contacts, ${report.warnings.length} warnings`);
  if(args.includes('--strict') && report.warnings.length) process.exitCode=1;
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1;});
}
