// The gl package includes SwiftShader on Linux, but not on Windows/macOS.
// Keep the portable CPU path independent of a display, GPU driver and browser.
import {createCanvas,ImageData} from '@napi-rs/canvas';
import {LinearSRGBColorSpace,Matrix4,NormalBlending,RepeatWrapping} from 'three';

const nativeBackends=['auto','d3d11','metal','opengl','opengles','swiftshader'];
const software=/swiftshader|llvmpipe|softpipe|software renderer|microsoft basic render|\bwarp\b|swrast/i;

function probe(gl,width,height,backend,requireGPU){
  if(!gl)throw Error('headless-gl is unavailable');
  const glCanvas=gl.createCanvas(width,height,{backend});
  let why='';
  glCanvas.addEventListener?.('webglcontextcreationerror',e=>{why=e.statusMessage});
  const ctx3=glCanvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true,
    powerPreference:requireGPU?'high-performance':'default',failIfMajorPerformanceCaveat:requireGPU});
  if(!ctx3)throw Error(why||'WebGL 2 context creation failed');
  try {
    const ext=ctx3.getExtension('WEBGL_debug_renderer_info');
    const renderer=ctx3.getParameter(ext?.UNMASKED_RENDERER_WEBGL??ctx3.RENDERER);
    const device=backend==='swiftshader'||software.test(renderer)?'cpu':'gpu';
    if(requireGPU&&device==='cpu')throw Error('Software renderer: '+renderer);
    if(ctx3.drawingBufferWidth!==width||ctx3.drawingBufferHeight!==height)
      throw Error('Requested frame exceeds WebGL drawing buffer limits');
    // Read back an actual pixel, not just an adapter name. Running in a VM
    // or over Remote Desktop can leave a context unusable after creation.
    const pixel=new Uint8Array(4);
    ctx3.clearColor(1,0,1,1);
    ctx3.clear(ctx3.COLOR_BUFFER_BIT);
    ctx3.readPixels(0,0,1,1,ctx3.RGBA,ctx3.UNSIGNED_BYTE,pixel);
    ctx3.clearColor(0,0,0,0);
    if(ctx3.getError()!==ctx3.NO_ERROR||pixel[0]!==255||pixel[1]!==0||pixel[2]!==255)
      throw Error('WebGL pixel readback failed');
    return {glCanvas,ctx3,backend,device,renderer};
  }catch(error){
    ctx3.getExtension('STACKGL_destroy_context')?.destroy();
    throw error;
  }
}

export function openBackend({gl,width,height,argv=[],env=process.env,platform=process.platform}){
  const cpu=argv.includes('--cpu'),gpu=argv.includes('--gpu');
  const names=argv.filter(arg=>arg.startsWith('--backend=')).map(arg=>arg.slice(10));
  if(cpu&&gpu||names.length>1)throw Error('Conflicting render backend flags');
  const backend=names[0]??(cpu?'canvas2d':gpu?'auto':env.HEADLESS_GL_BACKEND||'auto');
  if(![...nativeBackends,'canvas2d'].includes(backend))throw Error('Unknown render backend: '+backend);
  if(cpu&&!['canvas2d','swiftshader','auto'].includes(backend)||gpu&&['canvas2d','swiftshader'].includes(backend))
    throw Error('Conflicting render backend flags');
  const fallback=reason=>({glCanvas:null,ctx3:null,backend:'canvas2d',device:'cpu',
    renderer:'Skia Canvas2D (@napi-rs/canvas)',reason});
  if(backend==='canvas2d'||cpu&&backend==='auto')return fallback('CPU requested');
  const auto=backend==='auto';
  // ANGLE auto skips headless Mesa EGL. Try it explicitly on GPU Linux
  // hosts without DISPLAY before falling back to software.
  const attempts=auto&&platform==='linux'&&env.LIBGL_ALWAYS_SOFTWARE!=='1'
    ? ['auto','opengles'] : [backend];
  const errors=[];
  for(const name of attempts){
    try{return probe(gl,width,height,name,gpu||auto)}
    catch(error){errors.push(name+': '+error.message)}
  }
  const why=errors.join('; ');
  if(gpu||!auto)throw Error('Cannot start requested '+(gpu?'GPU':'WebGL')+' renderer. '+why);
  // Retain the former WebGL software rasterizer on headless Linux when
  // available, including its MSAA and texture sampling for existing shows.
  if(platform==='linux'&&gl){
    try{return probe(gl,width,height,'swiftshader',false)}catch{/* portable painter below */}
  }
  return fallback(why);
}

// The kid_mv painter stores straight RGBA in Three DataTexture objects.
// Convert each active drawing once and reuse it through every camera move.
function bitmap(map,cache){
  let entry=cache.get(map);
  const tile=map.wrapS===RepeatWrapping&&map.wrapT===RepeatWrapping;
  if(entry?.version===map.version&&entry.tile===tile)return entry;
  const {width,height,data}=map.image;
  if(!(data instanceof Uint8Array)||data.length!==width*height*4)
    throw Error('Canvas2D expects RGBA8 drawings from Kids.painter');
  // Large scenery planes such as foreground flowers occupy just a band.
  // Trim transparent rows once, preserving a filtering margin and UV scale.
  const stride=width*4;
  let top=0,bottom=height;
  if(!tile&&width*height>500000){
    let first=3,last=data.length-1;
    while(first<last&&!data[first])first+=4;
    while(last>first&&!data[last])last-=4;
    top=Math.max(0,Math.floor(first/stride)-2);
    bottom=Math.min(height,Math.floor(last/stride)+3);
  }
  const rows=bottom-top,image=createCanvas(width,rows);
  const pixels=new Uint8ClampedArray(data.buffer,data.byteOffset+top*stride,rows*stride);
  image.getContext('2d').putImageData(new ImageData(pixels,width,rows),0,0);
  entry={version:map.version,image,tile,y:top/height-.5,h:rows/height};
  cache.set(map,entry);
  return entry;
}

// The rain layer scrolls a RepeatWrapping texture in both directions.
function paintTile(ctx,image,map){
  const x=map.offset.x-Math.floor(map.offset.x),y=map.offset.y-Math.floor(map.offset.y);
  ctx.save();
  ctx.beginPath();ctx.rect(-.5,-.5,1,1);ctx.clip();
  for(let i=0;i<=(x?1:0);i++)for(let j=0;j<=(y?1:0);j++)
    ctx.drawImage(image,i-.5-x,j-.5-y,1,1);
  ctx.restore();
}

export function createCpuRenderer(canvas){
  const ctx=canvas.getContext('2d'),cache=new WeakMap();
  const w=canvas.width,h=canvas.height;
  const viewport=new Matrix4().set(w/2,0,0,w/2, 0,-h/2,0,h/2, 0,0,1,0, 0,0,0,1);
  const view=new Matrix4(),screen=new Matrix4(),drawings=[];
  function collect(node,cam,order){
    if(!node.visible)return;
    if(node.layers.test(cam.layers)){
      if(node.isGroup)order=node.renderOrder;
      if(node.isMesh){
        const m=node.material;
        if(node.geometry.type!=='PlaneGeometry'||!m.isMeshBasicMaterial||m.blending!==NormalBlending||
            (m.map&&(!m.map.isDataTexture||!m.transparent||m.color.getHex(LinearSRGBColorSpace)!==0xffffff)))
          throw Error('Canvas2D supports kid_mv painter planes only. Use a WebGL backend for custom geometry.');
        if(m.visible&&m.opacity>0){
          const z=screen.multiplyMatrices(view,node.matrixWorld).elements[14];
          if(z>=-1&&z<=1)drawings.push({node,order,z});
        }
      }else if(node.isLine||node.isSprite||node.isPoints){
        throw Error('Canvas2D needs kid_mv painter planes. Use a WebGL backend for '+node.type);
      }
    }
    for(const child of node.children)collect(child,cam,order);
  }
  return function draw(scene,cam){
    if(!cam.isOrthographicCamera)throw Error('Canvas2D requires an orthographic kid_mv camera');
    scene.updateMatrixWorld();
    if(!cam.parent)cam.updateMatrixWorld();
    view.multiplyMatrices(viewport,cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    drawings.length=0;
    collect(scene,cam,0);
    // Match Three.WebGLRenderLists' transparent reverse painter ordering.
    drawings.sort((a,b)=>a.order-b.order||a.node.renderOrder-b.node.renderOrder||b.z-a.z||a.node.id-b.node.id);
    ctx.save();
    ctx.resetTransform();
    ctx.fillStyle='#'+(scene.background?.getHexString(LinearSRGBColorSpace)??'000000');
    ctx.fillRect(0,0,w,h);
    for(const {node} of drawings){
      const {map,opacity}=node.material;
      const p=screen.multiplyMatrices(view,node.matrixWorld).elements;
      const {width,height}=node.geometry.parameters;
      const a=p[0]*width,b=p[1]*width,c=p[4]*height,d=p[5]*height,x=p[12],y=p[13];
      const rx=(Math.abs(a)+Math.abs(c))/2,ry=(Math.abs(b)+Math.abs(d))/2;
      if(x+rx<=0||x-rx>=w||y+ry<=0||y-ry>=h||a*d===b*c)continue;
      ctx.setTransform(a,b,c,d,x,y);
      ctx.globalAlpha=Math.min(opacity,1);
      if(!map){
        ctx.fillStyle='#'+node.material.color.getHexString(LinearSRGBColorSpace);
        ctx.fillRect(-.5,-.5,1,1);
        continue;
      }
      const sprite=bitmap(map,cache);
      if(sprite.tile)paintTile(ctx,sprite.image,map);
      else ctx.drawImage(sprite.image,-.5,sprite.y,1,sprite.h);
    }
    ctx.restore();
  };
}
