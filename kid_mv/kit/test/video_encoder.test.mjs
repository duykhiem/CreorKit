import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ffmpegPath,selectEncoder} from '../video_encoder.mjs';

const playback={w:1920,h:1080,fps:60,delivery:'playback'};
const ok={status:0,stdout:'#tb 0: 1/60\n0, 0, 0, 1, 34, 0x00\n0, 1, 1, 1, 66, 0x00\n'};
const fail={status:1,stderr:'Driver unavailable\nError opening encoder'};
function pick(argv,run=()=>assert.fail('unexpected probe'),extra={},tl=playback){
  return selectEncoder(tl,{argv,binary:'ffmpeg',run,...extra});
}
const value=(args,key)=>args[args.indexOf(key)+1];

test('preserves CPU playback and master settings without GPU probes',()=>{
  for(const argv of [['--cpu'],['--encoder=cpu'],['--encoder=auto','--cpu']]){
    const {codec,args}=pick(argv);
    assert.equal(codec,'libx264');
    assert.equal(value(args,'-crf'),'19');
    assert.equal(value(args,'-preset'),'veryfast');
    assert.equal(value(args,'-pix_fmt'),'yuv420p');
  }
  for(const delivery of [undefined,'master']){
    const {args}=pick([],undefined,{}, {...playback,delivery});
    assert.equal(value(args,'-preset'),'medium');
    assert.equal(value(args,'-crf'),'18');
    assert.ok(!args.includes('-maxrate'));
  }
  assert.equal(pick([]).codec,'libx264');
  assert.equal(pick(['--encoder=mf'],undefined,{forceCpu:true}).codec,'libx264');
});

test('hardware uses a real packet probe at target resolution and rejects an unusable driver',()=>{
  let attempts=0;
  const selected=pick(["--encoder=hardware"],(_,args)=>{
    attempts++;
    assert.match(value(args,'-i'),/1920x1080:r=60,format=rgba/);
    assert.equal(args.at(-2),'framecrc');
    return fail;
  });
  assert.ok(attempts>0);
  assert.equal(selected.codec,'libx264');
  assert.equal(selected.diagnostics.length,attempts);
  assert.match(selected.diagnostics[0],/Driver unavailable$/);
  assert.notEqual(pick(['--encoder=hardware'],()=>ok).codec,'libx264');
  if(attempts>1){
    let calls=0;
    const fallback=pick(["--encoder=hardware"],()=>++calls===1?fail:ok);
    assert.equal(calls,2);
    assert.equal(fallback.diagnostics.length,1);
    assert.notEqual(fallback.codec,'libx264');
  }
});

test('hardware encode profiles preserve playback GOP, peak and clock without resampling',()=>{
  for(const name of ['nvenc','qsv','amf','mf','videotoolbox']){
    let probe;
    const {codec,args}=pick(['--cpu','--encoder='+name],(_,a)=>{probe=a;return ok});
    assert.equal(codec,'h264_'+name);
    assert.deepEqual(probe.slice(probe.indexOf('-c:v'),-3),args);
    assert.equal(value(args,'-maxrate'),'12000k');
    assert.equal(value(args,'-bufsize'),'24000k');
    assert.equal(value(args,'-video_track_timescale'),'60000');
    assert.equal(value(args,'-movflags'),'+faststart');
    assert.equal(value(args,'-g'),'120');
    assert.ok(!args.includes('-r'));
    if(name==='mf')assert.equal(value(args,'-hw_encoding'),'1');
  }
  const small=pick(['--encoder=cpu'],undefined,{}, {...playback,w:1280,h:720,fps:30});
  assert.equal(value(small.args,'-maxrate'),'5000k');
  assert.equal(value(small.args,'-g'),'60');
});

test('rejects unknown encoders, invalid dimensions, timeout, empty packets and duplicated PTS',()=>{
  assert.throws(()=>pick(['--encoder=other']),/Expected/);
  assert.throws(()=>pick([],undefined,{}, {...playback,w:'1920'}),/width/);
  for(const bad of [fail,{status:null,error:Error('timeout')},{status:0,stdout:''},
                     {status:0,stdout:'0, 0, 0, 1\n0, 1, 0, 1\n'}]){
    assert.throws(()=>pick(['--encoder=nvenc'],()=>bad),/h264_nvenc/);
    assert.equal(pick([],()=>bad).codec,'libx264');
  }
});

test('local FFmpeg can encode a synthetic probe with the selected playback encoder',t=>{
  let binary;
  try{binary=ffmpegPath()}catch{return t.skip('FFmpeg not installed')}
  const tl={...playback,w:320,h:180};
  const selected=selectEncoder(tl,{binary,argv:['--encoder=hardware']});
  const result=spawnSync(binary,['-v','error','-f','rawvideo','-pix_fmt','rgba','-s','320x180',
    '-framerate','60','-i','-',...selected.args,'-f','framecrc','-'],
    {input:Buffer.alloc(tl.w*tl.h*4*4),encoding:'utf8',windowsHide:true,timeout:12000});
  assert.equal(result.status,0,result.error?.message||result.stderr);
  assert.match(result.stdout,/#tb 0:\s*1\/60/);
  const pts=result.stdout.split(/\r?\n/).filter(line=>/^\s*0,/.test(line))
    .map(line=>Number(line.split(',')[2])).sort((a,b)=>a-b);
  assert.deepEqual(pts,[0,1,2,3]);
});
