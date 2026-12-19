// WebGL returns bottom-up RGBA. Keep that layout until FFmpeg's vflip.
// Only transfer bands that Canvas actually needs for captions or a watermark.
// Unsupported operations can still access every original pixel of the frame.
export function overlayBands(ctx,w,h) {
  const rows=64, stride=w*4;
  const loaded=new Uint8Array(Math.ceil(h/rows));
  const band=ctx.createImageData(w,rows);
  let pixels;
  function load(start=0,end=h) {
    const lo=Math.max(0,Math.floor(start/rows)), hi=Math.min(loaded.length,Math.ceil(end/rows));
    for(let i=lo;i<hi;i++) {
      if(loaded[i])continue;
      const y=i*rows,n=Math.min(rows,h-y);
      for(let j=0;j<n;j++){
        const off=(h-y-j-1)*stride;
        band.data.set(pixels.subarray(off,off+stride),j*stride);
      }
      ctx.putImageData(band,0,y);
      loaded[i]=1;
    }
  }
  const noPaint=new Set(['save','restore','translate','scale','rotate','transform','setTransform',
    'resetTransform','getTransform','measureText','createPattern','createImageData','createLinearGradient',
    'createRadialGradient','createConicGradient','getLineDash','setLineDash','beginPath','moveTo','lineTo',
    'arc','arcTo','rect','roundRect','ellipse','quadraticCurveTo','bezierCurveTo','closePath','clip']);
  function prepare(key,args) {
    if(noPaint.has(key))return;
    const text=key==='fillText'||key==='strokeText';
    if(!text&&key!=='fillRect')return load();
    const m=ctx.getTransform();
    if(m.b!==0||ctx.globalCompositeOperation!=='source-over'||ctx.shadowBlur||
       ctx.shadowOffsetX||ctx.shadowOffsetY||ctx.filter!=='none')return load();
    let y=args[1],height=args[3];
    if(text){
      const metrics=ctx.measureText(args[0]);
      const pad=key==='strokeText'?ctx.lineWidth*(ctx.lineJoin==='miter'?ctx.miterLimit:1):0;
      y=args[2]-metrics.actualBoundingBoxAscent-pad;
      height=metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent+2*pad;
    }
    const a=y*m.d+m.f,b=a+height*m.d;
    if(!Number.isFinite(a+b))return load();
    load(Math.min(a,b)-4,Math.max(a,b)+4);
  }
  const methods=new Map();
  const overlay=new Proxy(ctx,{
    set(target,key,value){return Reflect.set(target,key,value,target)},
    get(target,key){
      if(key==='canvas')load();
      const value=target[key];
      if(typeof value!=='function')return value;
      if(!methods.has(key))methods.set(key,(...args)=>{
        prepare(key,args);
        return value.apply(target,args);
      });
      return methods.get(key);
    }
  });
  return (rgba,world,t,state)=>{
    pixels=rgba;
    loaded.fill(0);
    world.overlay(overlay,t,state);
    for(let i=0;i<loaded.length;i++) {
      if(!loaded[i])continue;
      let end=i+1;
      while(loaded[end])end++;
      const start=i*rows,n=Math.min(h,end*rows)-start;
      const data=ctx.getImageData(0,start,w,n).data;
      for(let y=0;y<n;y++)rgba.set(data.subarray(y*stride,(y+1)*stride),(h-1-start-y)*stride);
      i=end-1;
    }
    return rgba;
  };
}
