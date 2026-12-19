import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {availableParallelism,freemem} from 'node:os';
import {Socket} from 'node:net';
import {fileURLToPath} from 'node:url';

export function jobCount(argv,device,tl,frames,cores=availableParallelism(),free=freemem()){
  const flag=argv.find(a=>a.startsWith('--jobs='));
  const request=flag?flag.slice(7):'auto';
  if(request!=='auto'){
    if(!/^[1-9]\d*$/.test(request)||Number(request)>32)throw Error('Expected --jobs=auto or 1..32');
    return Number(request);
  }
  // WebGL already overlaps the encoder. Multiple contexts on one card
  // contend for readback bandwidth. Only fork automatically on Canvas2D.
  if(device!=='cpu')return 1;
  const budget=Math.floor((free-768*2**20)/(384*2**20+tl.w*tl.h*130));
  return Math.max(1,Math.min(4,budget,Math.floor(cores/3),Math.floor(frames/120)));
}

// Workers send uncompressed RGBA over a private pipe, never via stdout.
// One encoder sees the original timeline in order, with no GOP resets or
// MP4 segment boundaries. Blocking writes bound memory on slow machines.
export async function sendFrames({first,last,tl,frame},lane,stride){
  if(!Number.isInteger(stride)||stride<2||stride>32||!Number.isInteger(lane)||lane<1||lane>=stride)
    throw Error('Invalid frame source');
  const pipe=new Socket({fd:3,readable:false,writable:true});
  let error;
  pipe.on('error',e=>{error=e});
  try{
    for(let f=first+lane;f<last;f+=stride){
      const data=frame(f/tl.fps,0);
      await new Promise(resolve=>pipe.write(data,e=>{if(e)error=e;resolve()}));
      if(error)throw error;
    }
    pipe.end();
  }catch(e){pipe.destroy();throw e}
}

async function* readFrames(stream,bytes){
  const buffers=[Buffer.allocUnsafe(bytes),Buffer.allocUnsafe(bytes)];
  let slot=0,offset=0;
  for await(const chunk of stream){
    for(let start=0;start<chunk.length;){
      const n=chunk.copy(buffers[slot],offset,start);
      start+=n;offset+=n;
      if(offset===bytes){
        yield buffers[slot];
        offset=0;slot=1-slot;
      }
    }
  }
  if(offset)throw Error('Partial RGBA frame from worker');
}

export function frameSources({tl,argv,first,last,frame,jobs=1,backend,format,device}){
  const children=[],cli=fileURLToPath(new URL('./render.mjs',import.meta.url));
  const flags=argv.filter(arg=>arg.startsWith('--')&&!/^--(jobs=|backend=|cpu$|gpu$)/.test(arg));
  if(device==='gpu')flags.push('--gpu');
  const count=Math.min(jobs,last-first);
  for(let i=1;i<count;i++){
    const mode=backend==='canvas2d'?'--cpu':'--backend='+backend;
    const worker=spawn(process.execPath,[cli,'video','pipe.mp4',String(first),String(last),
      ...flags,mode,'--jobs=1','--frame-source='+i+'/'+count,'--frame-format='+format],
      {windowsHide:true,stdio:['ignore','inherit','inherit','pipe']});
    const done=once(worker,'close').then(([code])=>code===0?null:Error('Render worker exited with '+code),e=>e);
    const frames=readFrames(worker.stdio[3],tl.w*tl.h*4);
    children.push({worker,frames,done});
  }
  return {
    async draw(f){
      const lane=(f-first)%count;
      if(!lane)return frame(f/tl.fps,Math.floor((f-first)/count)%2);
      const {frames}=children[lane-1];
      const item=await frames.next();
      if(item.done)throw Error('Render worker stopped before frame '+f);
      return item.value;
    },
    async finish(){
      for(const {frames,done} of children){
        if(!(await frames.next()).done)throw Error('Unexpected extra frame from worker');
        const error=await done;
        if(error)throw error;
      }
    },
    async stop(){
      for(const {worker} of children)if(worker.exitCode===null)worker.kill();
      await Promise.all(children.map(c=>c.done));
    }
  };
}
