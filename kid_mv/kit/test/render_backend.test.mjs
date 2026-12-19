import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {Color,Group,OrthographicCamera,RepeatWrapping,Scene} from 'three';
import {painter} from '../web/kids/paint.js';
import {createCpuRenderer,openBackend} from '../render_backend.mjs';

const target={width:80,height:40,platform:'win32',env:{}};
function mockGL({renderer='ANGLE NVIDIA Direct3D11',badRead=false}={}){
  const attempts=[];
  return {attempts,createCanvas(w,h,{backend}){
    return {getContext(name,options){
      attempts.push({backend,name,options});
      return {
        drawingBufferWidth:w,drawingBufferHeight:h,NO_ERROR:0,
        getExtension:()=>null,getParameter:()=>renderer,
        clearColor(){},clear(){},getError:()=>0,
        readPixels(x,y,w,h,format,type,pixel){if(!badRead)pixel.set([255,0,255,255])}
      };
    }};
  }};
}

test('auto selects a working GPU, explicit CPU does not create a context',()=>{
  const gl=mockGL();
  const gpu=openBackend({...target,gl});
  assert.equal(gpu.device,'gpu');
  assert.equal(gl.attempts[0].name,'webgl2');
  assert.equal(gl.attempts[0].options.failIfMajorPerformanceCaveat,true);
  assert.equal(gl.attempts[0].options.powerPreference,'high-performance');
  const cpu=openBackend({...target,gl,argv:['--cpu'],env:{HEADLESS_GL_BACKEND:'d3d11'}});
  assert.equal(cpu.backend,'canvas2d');
  assert.equal(cpu.ctx3,null);
  assert.equal(gl.attempts.length,1);
});

test('GPU unavailable, emulated or broken: only automatic selection falls back',()=>{
  for(const gl of [null,mockGL({badRead:true}),mockGL({renderer:'Microsoft Basic Render Driver'}),
    mockGL({renderer:'ANGLE llvmpipe'}),mockGL({renderer:'SwiftShader Device'})]){
    const result=openBackend({...target,gl});
    assert.equal(result.device,'cpu');
    assert.ok(result.reason);
    assert.throws(()=>openBackend({...target,gl,argv:['--gpu']}),/requested GPU/);
  }
  assert.throws(()=>openBackend({...target,argv:['--backend=metal']}),/requested WebGL/);
  assert.throws(()=>openBackend({...target,argv:['--cpu','--gpu']}),/Conflicting/);
  assert.throws(()=>openBackend({...target,argv:['--backend=unrecognized']}),/Unknown/);
});

test('Linux tries headless Mesa EGL if ANGLE auto cannot access the GPU',()=>{
  const gl=mockGL(),create=gl.createCanvas;
  gl.createCanvas=(w,h,o)=>o.backend==='auto'?{getContext:()=>null}:create(w,h,o);
  assert.equal(openBackend({...target,gl,platform:'linux'}).backend,'opengles');
  assert.equal(openBackend({...target,gl,platform:'linux',env:{LIBGL_ALWAYS_SOFTWARE:'1'}}).device,'cpu');
});

function sample(){
  const root=new Group(),scene=new Scene(),cam=new OrthographicCamera(0,80,0,-40,.1,100);
  cam.position.z=50;
  root.scale.y=-1;scene.add(root);
  scene.background=new Color(0,0,1);
  const canvas=createCanvas(80,40),ctx=canvas.getContext('2d'),draw=createCpuRenderer(canvas);
  const art=painter(createCanvas);
  const panel=art(root,3,0,0,40,40,c=>{
    c.fillStyle='#f00';c.fillRect(0,0,20,20);
    c.fillStyle='#0f0';c.fillRect(20,20,20,20);
  },1);
  return {root,scene,cam,draw:()=>draw(scene,cam),panel,art,ctx,
    rgb:(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data).slice(0,3)};
}
const red=[255,0,0],green=[0,255,0],blue=[0,0,255];
test('CPU matches stage coordinates, transparent order, camera, flipping and visibility',()=>{
  const {draw,root,art,panel,cam,ctx,rgb}=sample();
  const layer=art(root,2,0,0,40,40,c=>{c.fillStyle='#fff';c.fillRect(0,0,40,40)},1);
  draw();
  assert.deepEqual(rgb(8,8),red);
  assert.deepEqual(rgb(32,32),green);
  assert.deepEqual(rgb(32,8),[255,255,255]);
  assert.deepEqual(rgb(68,8),blue);
  assert.equal(ctx.getTransform().a,1);
  layer.visible=false;
  panel.scale.x*=-1;
  cam.position.x=-20;
  draw();
  assert.deepEqual(rgb(52,8),red);
  assert.deepEqual(rgb(28,32),green);
  assert.deepEqual(rgb(8,8),blue);
  root.visible=false;
  draw();
  assert.deepEqual(rgb(52,8),blue);
});

test('CPU scrolls repeated rain tiles and updates cached textures on version changes',()=>{
  const {draw,panel,rgb}=sample();
  const map=panel.material.map;
  map.wrapS=map.wrapT=RepeatWrapping;
  map.offset.set(-.5,1.5);
  draw();
  assert.deepEqual(rgb(8,8),green);
  assert.deepEqual(rgb(32,32),red);
  assert.deepEqual(rgb(48,8),blue);
  map.image.data.fill(0);map.needsUpdate=true;
  draw();
  assert.deepEqual(rgb(8,8),blue);
});

test('trimming transparent rows preserves the location of large scenery layers',()=>{
  const {root,art,draw,rgb}=sample();
  art(root,10,0,0,80,40,c=>{c.fillStyle='#f00';c.fillRect(0,30,80,10)},16);
  draw();
  assert.deepEqual(rgb(60,28),blue);
  assert.deepEqual(rgb(60,32),red);
});
