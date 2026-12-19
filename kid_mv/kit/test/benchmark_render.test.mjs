import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyPackets,verifyOrder} from '../../tools/benchmark_render.mjs';
import {build} from './fixtures/benchmark-render/scene.js';

const timeline={w:1920,h:1080,fps:60};
const report=`#tb 0: 1/60000
#codec_id 0: h264
#dimensions 0: 1920x1080
0, -1000, 0, 1000, 10, 0x0000
0,     0, 2000, 1000, 12, 0x0000
0,  1000, 1000, 1000, 11, 0x0000`;

test('benchmark validates presentation timestamps independently of B-frame storage order',()=>{
  verifyPackets(report,timeline,3);
  assert.throws(()=>verifyPackets(report,timeline,4),/packets/);
  assert.throws(()=>verifyPackets(report.replace('1920x1080','1280x720'),timeline,3),/H.264/);
  assert.throws(()=>verifyPackets(report.replace('2000,','2010,'),timeline,3),/Timing/);
  assert.throws(()=>verifyPackets(report.replace('2000,','1000,'),timeline,3),/Timing/);
  assert.throws(()=>verifyPackets(report.replace('1/60000','1/30000'),timeline,3),/Timing/);
});

test('fixture stamps find duplicate or reordered frames even when FFmpeg timestamps are correct',()=>{
  const scene=build({Kids:{stage:()=>({overlay(){}})},TL:timeline});
  const frames=257, bytes=Buffer.alloc(frames*16);
  for(let i=0;i<frames;i++){
    const ctx={
      save(){},resetTransform(){},restore(){},
      fillRect(x){bytes[i*16+x/16]=this.fillStyle==='#fff'?226:20;}
    };
    scene.overlay(ctx,i/timeline.fps,{});
  }
  verifyOrder(bytes,frames);
  assert.throws(()=>verifyOrder(bytes.subarray(16),frames),/frame count/);
  assert.throws(()=>verifyOrder(Buffer.alloc(bytes.length),frames),/frame at 0/);
  bytes.copyWithin(16*256,16*255,16*256);
  assert.throws(()=>verifyOrder(bytes,frames),/frame at 256/);
});
