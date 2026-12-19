// Resolve only pinned packages from this engine's trusted, private library.
// The browser receives verified bytes for selected packs, never a mount of assets/.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {openCast} from './web/kids/assets.js';

export const library=fileURLToPath(new URL('../assets/local/',import.meta.url));
export const sha=data=>createHash('sha256').update(data).digest('hex');
export const paintSha256=sha(fs.readFileSync(new URL('./web/kids/paint.js',import.meta.url)));
export const slug=/^[a-z0-9][a-z0-9_-]*$/;
const semver=/^\d+\.\d+\.\d+$/;
const object=(x)=>x&&typeof x==='object'&&!Array.isArray(x);
function local(root,...parts){
  const base=fs.realpathSync(root),target=fs.realpathSync(path.join(base,...parts));
  if(!target.startsWith(base+path.sep))throw Error('Path leaves character library');
  return target;
}

export function checkAddress(channel,pack,version){
  if(![channel,pack].every(s=>typeof s==='string'&&slug.test(s))||
     typeof version!=='string'||!semver.test(version))throw Error('Invalid character pack ID or version');
}

export function readPack(root,channel,pack,version) {
  checkAddress(channel,pack,version);
  const dir=local(root,channel,pack,version);
  const meta=fs.readFileSync(local(dir,'catalog.json'));
  const catalog=JSON.parse(meta);
  if(catalog.status!=='approved'||catalog.schema!==1||catalog.channel!==channel||
     catalog.pack!==pack||catalog.version!==version||!object(catalog.characters))
    throw Error('Expected approved character catalog for '+dir);
  const art=fs.readFileSync(local(dir,'art.mjs'));
  if(sha(art)!==catalog.artSha256||paintSha256!==catalog.paintSha256)
    throw Error('Character source or paint dependency changed: '+dir);
  return {dir,catalog,digest:sha(meta),url:'data:text/javascript;base64,'+art.toString('base64')};
}

export function castPacket(tl,project=process.cwd(),root=library,{pin=false}={}){
  const file=path.join(project,'cast.lock.json');
  const request=Object.entries(tl.cast??{}).filter(([,a])=>a.assetId!==undefined||a.assetVersion!==undefined);
  if(!request.length&&!fs.existsSync(file)&&!pin)return null;
  const lock=pin?{schema:1,actors:{}}:JSON.parse(fs.readFileSync(file));
  if(lock?.schema!==1||!object(lock.actors))throw Error('Invalid cast.lock.json');
  const items=new Map(),roles=[];
  for(const [id,actor] of request){
    const {assetId,assetVersion:version}=actor;
    const [channel,pack,key,...rest]=typeof assetId==='string'?assetId.split('/'):[];
    if(!key||!slug.test(key)||rest.length)throw Error('Expected assetId channel/pack/character for '+id);
    const ref=channel+'/'+pack+'@'+version;
    if(!items.has(ref))items.set(ref,readPack(root,channel,pack,version));
    const {catalog,digest,url}=items.get(ref);
    const character=Object.hasOwn(catalog.characters,key)&&catalog.characters[key];
    if(!character||character.version!==version||!character.cast?.kind)
      throw Error('Missing character '+assetId+'@'+version);
    const expected={assetId,version,variant:character.variant??'base',digest};
    if(pin)Object.defineProperty(lock.actors,id,{value:expected,enumerable:true});
    const entry=Object.hasOwn(lock.actors,id)&&lock.actors[id];
    if(!entry||Object.keys(expected).some(k=>expected[k]!==entry[k]))
      throw Error('Cast lock mismatch for '+id+' in '+file);
    roles.push({id,url,character,assetId,version});
  }
  if(Object.keys(lock.actors).length!==roles.length)throw Error('Stale cast.lock.json. Check removed or renamed actors.');
  return {roles,lock};
}

export function loadCast(tl,project,root){
  return openCast(tl,castPacket(tl,project,root));
}

export function verifySamples(dir,c){
  for(const s of Object.values(c.samples)){
    if(!/^[a-z0-9_-]+\.png$/.test(s.file)||sha(fs.readFileSync(local(dir,s.file)))!==s.sha256)
      throw Error('Character reference changed: '+s.file);
  }
  for(const layer of c.layers){
    if(!/^[a-f0-9]{64}$/.test(layer.sha256)||
       sha(fs.readFileSync(local(dir,'layers',layer.sha256+'.png')))!==layer.pngSha256)
      throw Error('Missing or changed character layer '+layer.sha256);
  }
}
