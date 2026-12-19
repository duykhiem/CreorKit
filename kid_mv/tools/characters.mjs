#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {castPacket,library,readPack} from '../kit/cast_assets.mjs';
import {openCast} from '../kit/web/kids/assets.js';
import {packages,search,verify,save} from '../kit/character_catalog.mjs';

const usage='node kid_mv/tools/characters.mjs list [query] | verify | lock <project> | save <trusted-source-folder>';
const [cmd,...args]=process.argv.slice(2);
try{
  if(cmd==='list'){
    console.log(JSON.stringify(search(args.join(' ')),null,2));
  }else if(cmd==='save'&&args.length===1){
    const pack=await save(path.resolve(args[0]));
    console.log(pack.dir,await verify(pack));
  }else if(cmd==='verify'&&!args.length){
    let count=0;
    for(const pack of packages()){
      console.log(pack.dir,await verify(pack));
      count++;
    }
    if(!count)throw Error('No private packs installed in '+library);
  }else if(cmd==='lock'&&args.length===1){
    const project=path.resolve(args[0]);
    const tl=JSON.parse(fs.readFileSync(path.join(project,'timeline.json')));
    const packet=castPacket(tl,project,library,{pin:true});
    if(!packet.roles.length)throw Error('Declare assetId and assetVersion on the actors and regenerate timeline.json first.');
    await openCast(tl,packet);
    const verified=new Set();
    for(const {assetId,version} of packet.roles){
      const [channel,pack]=assetId.split('/');
      const ref=channel+'/'+pack+'@'+version;
      if(verified.has(ref))continue;
      await verify(readPack(library,channel,pack,version));
      verified.add(ref);
    }
    const file=path.join(project,'cast.lock.json');
    if(fs.existsSync(file)){
      castPacket(tl,project); // Never replace an existing approved lock.
    }else{
      fs.writeFileSync(file,JSON.stringify(packet.lock,null,2)+'\n',{flag:'wx'});
    }
    console.log(file,Object.keys(packet.lock.actors));
  }else if(cmd==='--help')console.log(usage);
  else throw Error(usage);
}catch(error){
  console.error(error.message);
  process.exitCode=1;
}
