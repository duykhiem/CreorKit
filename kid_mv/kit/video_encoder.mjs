// Rendering and encoding are independent. A working WebGL adapter does not
// imply that FFmpeg can open a hardware H.264 session on this machine.
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const options = {encoding:'utf8', windowsHide:true, timeout:6000, killSignal:'SIGKILL'};

export function ffmpegPath(){
  if(process.env.FFMPEG)return process.env.FFMPEG;
  if(spawnSync('ffmpeg',['-version'],options).status===0)return 'ffmpeg';
  const python=fileURLToPath(new URL(process.platform==='win32'
    ? './.venv-music/Scripts/python.exe' : './.venv-music/bin/python',import.meta.url));
  if(existsSync(python)){
    const probe=spawnSync(python,['-B','-X','utf8','-c',
      'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'],options);
    if(probe.status===0&&existsSync(probe.stdout.trim()))return probe.stdout.trim();
  }
  throw Error('FFmpeg not found. Set FFMPEG to the executable path.');
}

const codecs = new Map([
  ['cpu','libx264'], ['nvenc','h264_nvenc'], ['qsv','h264_qsv'],
  ['amf','h264_amf'], ['mf','h264_mf'], ['videotoolbox','h264_videotoolbox']
]);

function settings({w,h,fps,delivery},name){
  const playback=delivery==='playback';
  const peak=(w*h<=1280*720?5000:8000)*(fps>30?1.5:1);
  const rate=['-b:v',Math.round(peak*.75)+'k'];
  const controls={
    cpu:playback?['-preset','veryfast','-crf','19']:['-preset','medium','-crf','18'],
    nvenc:['-preset',playback?'p4':'p5','-tune','hq','-rc','vbr','-cq',playback?'19':'16',
      ...(playback?rate:['-b:v','0'])],
    qsv:['-preset','medium',...(playback?rate:['-global_quality','16'])],
    amf:playback?['-quality','balanced','-rc','vbr_peak',...rate]:
      ['-quality','quality','-rc','cqp','-qp_i','16','-qp_p','17','-qp_b','18'],
    // Media Foundation tracks the target closely even for simple animations.
    // Leave room for the driver to spend more on fast movement up to peak.
    mf:['-hw_encoding','1','-rate_control',...(playback?
      ['pc_vbr','-b:v',peak/2+'k']:['quality','-quality','90'])],
    videotoolbox:['-allow_sw','0',...(playback?rate:['-b:v',String(Math.round(w*h*fps*.2))])]
  };
  const args=['-c:v',codecs.get(name),...controls[name]];
  if(playback)args.push('-maxrate',peak+'k','-bufsize',peak*2+'k','-g',String(2*fps),
    '-video_track_timescale',String(1000*fps),'-movflags','+faststart');
  // NV12 is semi-planar 8-bit 4:2:0. The decoded H.264 stream is yuv420p.
  return [...args,'-pix_fmt',name==='mf'||name==='qsv'?'nv12':'yuv420p'];
}

// Probe the actual resolution, conversion, frame rate and rate control. Check
// packet output too: some drivers open successfully and fail during flush.
function probe(binary,{w,h,fps},args,run){
  const result=run(binary,['-nostdin','-hide_banner','-loglevel','error','-xerror',
    '-f','lavfi','-i',`color=s=${w}x${h}:r=${fps},format=rgba`,
    '-frames:v','2',...args,'-f','framecrc','-'],options);
  if(result.error)return result.error.message;
  if(result.status!==0)return result.stderr.trim().split(/\r?\n/)[0]||`exit ${result.status}`;
  const frames=result.stdout.split(/\r?\n/).filter(row=>/^\s*0,/.test(row));
  if(frames.length!==2)return 'expected two encoded frames';
  const timestamps=frames.map(row=>Number(row.split(',')[2])).sort((a,b)=>a-b);
  if(timestamps[0]!==0||timestamps[1]!==1)return 'unexpected presentation timestamps';
  return null;
}

export function selectEncoder(tl,{argv=process.argv.slice(2),forceCpu=false,
                                  binary=ffmpegPath(),run=spawnSync}={}){
  if(![tl.w,tl.h,tl.fps].every(n=>Number.isSafeInteger(n)&&n>0))
    throw Error('Expected positive integer video width, height and fps');
  const flag=argv.find(v=>v.startsWith('--encoder='));
  const request=flag===undefined?'auto':flag.slice('--encoder='.length);
  if(!['auto','hardware'].includes(request)&&!codecs.has(request))
    throw Error('Expected --encoder=auto|hardware|'+[...codecs.keys()].join('|'));
  const diagnostics=[];
  const config=name=>({name,binary,codec:codecs.get(name),args:settings(tl,name),diagnostics});
  // Keep x264 rate control, GOP and the original decoded image by default.
  // Hardware H.264 implementations make different quantization decisions.
  const auto=request==='hardware';
  if(forceCpu||request==='auto'||request==='cpu')return config('cpu');
  const candidates=auto?(process.platform==='darwin'?['videotoolbox']:
    ['nvenc','qsv','amf',...(process.platform==='win32'?['mf']:[])]):[request];
  for(const name of candidates){
    const selected=config(name);
    const failure=probe(binary,tl,selected.args,run);
    if(!failure)return selected;
    diagnostics.push(`${selected.codec}: ${failure}`);
  }
  if(!auto)throw Error(diagnostics[0]+' (use --encoder=auto or --encoder=cpu)');
  return config('cpu');
}
