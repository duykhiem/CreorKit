import {spawn} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import {frameSources} from './render_jobs.mjs';
import {verifyVideo} from './video_verify.mjs';
import {selectEncoder} from './video_encoder.mjs';

export function frameRange(tl,[file,start='0',end]){
  const count=Math.ceil(tl.duration*tl.fps),first=Number(start),last=Math.min(Number(end??count),count);
  if(!file||!Number.isSafeInteger(first)||!Number.isSafeInteger(last)||first<0||last<=first)
    throw Error('Expected output.mp4 and an optional valid range F0 F1 (exclusive end)');
  return {file,first,last};
}

export function temporaryVideo(file){
  const dir=fs.mkdtempSync(path.join(path.dirname(path.resolve(file)),'.creor-video-'));
  const target=path.join(dir,'picture.mp4');
  return {dir,target,commit(){fs.renameSync(target,file)},clean(){fs.rmSync(dir,{recursive:true,force:true})}};
}

async function pipeVideo(options,encoder,target){
  const {tl,file,first,last,format}=options;
  const input=format==='png'?['-f','image2pipe','-c:v','png']:
    ['-f','rawvideo','-pix_fmt','rgba','-s',tl.w+'x'+tl.h];
  const args=['-nostdin','-loglevel','error','-y',...input,'-framerate',String(tl.fps),'-i','-'];
  if(format==='bottom-up')args.push('-vf','vflip');
  const ff=spawn(encoder.binary,[...args,...encoder.args,target],{stdio:['pipe','inherit','inherit'],windowsHide:true});
  let error;
  const closed=once(ff,'close').catch(e=>{error=e;return [-1]});
  ff.stdin.on('error',e=>{error=e});
  const t0=performance.now(),total=last-first;
  // The producer owns two buffers. A pending write can run while JS and GL
  // prepare the other buffer, even when an 8 MB frame exceeds highWaterMark.
  let pending;
  const sources=frameSources(options);
  try{
    for(let f=first;f<last;f++){
      const data=await sources.draw(f);
      if(pending)await pending;
      if(error||ff.stdin.destroyed)throw error??=Error('FFmpeg closed its input');
      pending=new Promise(resolve=>ff.stdin.write(data,e=>{if(e)error=e;resolve()}));
      const n=f-first+1;
      if(n%120===0||n===total)console.log(file+': '+n+'/'+total+' frames, '+(1000*n/(performance.now()-t0)).toFixed(1)+' fps');
    }
    await pending;
    ff.stdin.end();
    await sources.finish();
    const [code]=await closed;
    if(error||code!==0)throw error??=Error('FFmpeg exited with '+code);
    try{verifyVideo(encoder.binary,target,tl,last-first)}
    catch(e){error=e;throw e}
  }catch(e){
    await sources.stop();
    ff.stdin.destroy();
    ff.kill();
    await closed;
    if(e===error)e.encoderFailure=true;
    throw e;
  }
}

export async function encodeVideo(options){
  const {tl,file,argv}=options;
  const config={argv};
  const encoder=selectEncoder(tl,config);
  for(const note of encoder.diagnostics)console.warn(note);
  console.log('Encoder:',encoder.codec);
  const tmp=temporaryVideo(file);
  try{
    try{await pipeVideo(options,encoder,tmp.target)}
    catch(e){
      if(!e.encoderFailure||encoder.codec==='libx264'||!argv.includes('--encoder=hardware'))throw e;
      console.warn('Hardware encoding failed. Restarting entire range with libx264:',e.message);
      await pipeVideo(options,selectEncoder(tl,{...config,forceCpu:true}),tmp.target);
    }
    tmp.commit();
    console.log('wrote',file);
  }finally{tmp.clean()}
}
