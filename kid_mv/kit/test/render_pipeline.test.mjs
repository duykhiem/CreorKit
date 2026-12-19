import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {overlayBands} from '../frame_overlay.mjs';
import {jobCount} from '../render_jobs.mjs';
import {frameRange} from '../video_pipe.mjs';

test('frame ranges preserve absolute frame numbers and reject invalid limits',()=>{
  const tl={fps:60,duration:2};
  assert.deepEqual(frameRange(tl,['o.mp4','7','129']),{file:'o.mp4',first:7,last:120});
  for(const pair of [[1,1],[-1,4],[1.1,2],[5,3],[1,NaN]])
    assert.throws(()=>frameRange(tl,['o.mp4',...pair]));
});

test('auto jobs observes available memory and cores and avoids tiny chunks',()=>{
  const jobs=(args,frames,cores,gb)=>jobCount(args,'cpu',{w:1920,h:1080},frames,cores,gb*2**30);
  assert.equal(jobs([],1800,12,1),1);
  assert.equal(jobs([],1800,2,8),1);
  assert.equal(jobs([],48,12,8),1);
  assert.ok(jobs([],1800,12,8)>1);
  assert.equal(jobs(['--jobs=3'],30,4,4),3);
  for(const value of [0,-1,1.5,'many',999])assert.throws(()=>jobs(['--jobs='+value],200,8,8));
});

test('WebGL bands match full-frame compositing for overlays and arbitrary canvas operations',()=>{
  const w=316,h=274,make=()=>createCanvas(w,h).getContext('2d');
  const full=make(),fast=overlayBands(make(),w,h);
  const flip=src=>{
    const dst=new Uint8Array(src.length);
    for(let y=0;y<h;y++)dst.set(src.subarray(4*w*y,4*w*(y+1)),4*w*(h-1-y));
    return dst;
  };
  const draws=[
    c=>{c.scale(1.1,1.15);c.font='27px sans-serif';c.fillText('Mầm',14,210);
        c.lineJoin='round';c.lineWidth=4;c.strokeText('Mầm',14,210);c.fillRect(0,0,24,19)},
    c=>{c.fillRect(4,128,34,-45);c.fillRect(7,165,20,15);c.rotate(.1);c.fillText('ABC',13,84)},
    c=>{c.fillRect(2,4,19,8);c.beginPath();c.arc(55,44,21,0,Math.PI*2);c.fill();
        c.putImageData(c.getImageData(1,1,15,15),0,200)},
    c=>{c.globalCompositeOperation='copy';c.fillRect(8,62,44,95)},
    c=>{c.globalAlpha=.7;c.fillRect(0,0,w,h)},
    ()=>{}
  ];
  for(const [n,draw] of draws.entries()){
    const img=full.createImageData(w,h);
    for(let i=0;i<img.data.length;i++)img.data[i]=i%4===3?255:(i+n*13)%211;
    full.putImageData(img,0,0);
    const overlay=c=>{c.save();c.fillStyle='#7289cf';draw(c);c.restore()};
    overlay(full);
    const actual=fast(flip(img.data),{overlay},n,{});
    const expected=flip(full.getImageData(0,0,w,h).data);
    assert.equal(Buffer.compare(actual,expected),0,'draw '+n);
  }
});
