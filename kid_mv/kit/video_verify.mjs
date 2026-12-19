import {execFileSync} from 'node:child_process';

export function verifyVideo(ffmpeg,file,tl,frames){
  const report=execFileSync(ffmpeg,['-nostdin','-v','error','-xerror','-copyts','-i',file,
    '-map','0:v:0','-c','copy','-f','framecrc','-'],{
      windowsHide:true,encoding:'utf8',maxBuffer:Math.max(2**20,frames*160)
    });
  verifyPackets(report,tl,frames);
}

// H.264 packets with B frames are not necessarily stored in presentation order.
export function verifyPackets(report, {w,h,fps}, frames) {
  const timeBase = report.match(/^#tb 0:\s*(\d+)\/(\d+)/m);
  const dimensions = report.match(/^#dimensions 0:\s*(\d+)x(\d+)/m);
  if (!timeBase || !/^#codec_id 0:\s*h264\s*$/m.test(report) ||
      Number(dimensions?.[1]) !== w || Number(dimensions?.[2]) !== h) {
    throw Error(`Expected H.264 at ${w}x${h} with a video time base`);
  }
  const packets = report.split(/\r?\n/).filter(line => /^0,/.test(line))
    .map(line => line.split(',').slice(2,4).map(Number)).sort((a,b) => a[0]-b[0]);
  if (packets.length !== frames) throw Error(`Expected ${frames} packets, got ${packets.length}`);
  const scale = Number(timeBase[1]) * fps, units = Number(timeBase[2]);
  for (const [i, [pts, duration]] of packets.entries()) {
    if (pts * scale !== i * units || duration * scale !== units)
      throw Error(`Timing mismatch at frame ${i} (${fps} fps)`);
  }
}
