// Compatibility only. No rendering libraries are loaded until routing succeeds.
import {readFileSync,existsSync} from 'node:fs';

export function resolveEngine(){
  const markers=[];
  if(existsSync('song.json'))markers.push('kid_mv');
  if(existsSync('script.json'))markers.push('explainer_3d');
  if(existsSync('creorkit.json'))markers.push(JSON.parse(readFileSync('creorkit.json','utf8')).engine);
  if(existsSync('timeline.json')){
    const {mode}=JSON.parse(readFileSync('timeline.json','utf8'));
    if(mode)markers.push(mode);
  }
  const choices=new Set(markers.map(m=>m==='kids_mv'?'kid_mv':m==='explainer'?'explainer_3d':m));
  if(choices.size>1)throw Error('Project engine conflict. Check song.json, script.json and timeline.json.');
  const engine=[...choices][0];
  if(engine==='lemo-opuscar')throw Error('Use lemo-opuscar/adapter.py for this project.');
  if(!['kid_mv','explainer_3d'].includes(engine))throw Error('Run from a folder with song.json or script.json.');
  return engine;
}
