// Both renderers enforce the same project and runtime review before video encoding.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {loadCast} from './cast_assets.mjs';

export function checkProject(tl,root,mode){
  if(!['kid_mv','kids_mv'].includes(tl.mode)) throw Error('Expected a kid_mv timeline');
  const marker=path.join(root,'creorkit.json');
  if(fs.existsSync(path.join(root,'script.json')) ||
     (fs.existsSync(marker) && JSON.parse(fs.readFileSync(marker,'utf8')).engine!=='kid_mv'))
    throw Error('Project engine conflict. Expected kid_mv.');
  if(mode!=='video')return;
  const songPath=path.join(root,'song.json');
  const song=fs.existsSync(songPath)?JSON.parse(fs.readFileSync(songPath,'utf8').replace(/^\uFEFF/,'')):{};
  const stale=()=>{throw Error('Project changed. Rebuild with music_timeline.py and check director-review.json.');};
  if(song.safetyReview && !tl.safetyReview)stale();
  if(tl.directorReview?.some(r=>r.severity==='error'))throw Error('Fix errors in director-review.json before rendering.');
  const safety=tl.safetyReview || tl.direction?.safety;
  if(safety && tl.direction?.draft!==false)throw Error('Safety review required. Edit the draft in direction.json before rendering.');
  const lips=song.music?.lipSync;
  const sources=lips===true || (lips && lips.enabled!==false && (lips.policy??'sources')==='sources');
  if(!safety && !sources && tl.lipSyncReport?.policy!=='sources')return;
  const inputs=['song.json'];
  if(safety || tl.directorReview || song.director)inputs.push('direction.json');
  for(const file of inputs){
    const p=path.join(root,file);
    if(!fs.existsSync(p)||createHash('sha256').update(fs.readFileSync(p)).digest('hex')!==tl.reviewInputs?.[file])stale();
  }
}
const needsAudit=tl=>tl.safetyReview||tl.direction?.safety||tl.lipSyncReport?.policy==='sources'||
  Object.values(tl.proportions??{}).some(p=>['upright','auto'].includes(p.posture));
export async function checkStage(tl,stage){
  if(!needsAudit(tl))return;
  const {audit}=await import('./kids_qa.mjs');
  const findings=audit(tl,stage).warnings.filter(row=>/^(body-|safety-|voice-|vocal-|mouth-|unexpected-mouth|singer-)/.test(row.issue));
  if(findings.length)throw Error('Fix runtime QA issues before video: '+JSON.stringify(findings.slice(0,4)));
  stage.update(0);
}
export async function checkSceneFile(tl,root){
  if(!needsAudit(tl))return;
  const THREE=await import('three'),Kids=await import('./web/kids/index.js');
  const {createCanvas}=await import('@napi-rs/canvas');
  THREE.ColorManagement.enabled=false;
  const src=fs.readFileSync(path.join(root,'scene.js')).toString('base64');
  const scene=await import('data:text/javascript;base64,'+src);
  const stage=await scene.build({TL:tl, THREE,Kids,canvas:createCanvas,assets:await loadCast(tl,root)});
  await checkStage(tl,stage);
}
