// Draw original vector art once into local textures. Stage coordinates are y-down.
import * as T from 'three';

export function random(seed) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
}

export function group(parent, x=0, y=0) {
  const node = new T.Group();
  node.position.set(x,y,0);
  parent.add(node);
  return node;
}

// All planes use explicit painter order. No per-frame rasterization or asynchronous assets.
export function painter(canvas) {
  const geometry = new T.PlaneGeometry(1,1);
  const maps = new Map();
  function art(parent, layer, x,y,w,h, draw, density=2, key=null) {
    let map = maps.get(key);
    if (!map) {
      const c = canvas(Math.ceil(w*density),Math.ceil(h*density));
      const ctx = c.getContext('2d');
      ctx.scale(c.width/w,c.height/h);
      ctx.translate(-x,-y);
      ctx.lineJoin = ctx.lineCap = 'round';
      draw(ctx);
      const pixels = ctx.getImageData(0,0,c.width,c.height).data;
      map = new T.DataTexture(new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength),c.width,c.height);
      map.minFilter = T.LinearMipmapLinearFilter;
      map.magFilter = T.LinearFilter;
      map.generateMipmaps = true;
      map.needsUpdate = true;
      if (key !== null) maps.set(key,map);
    }
    const material = new T.MeshBasicMaterial({map, transparent:true, depthWrite:false, depthTest:false, side:T.DoubleSide});
    material.forceSinglePass = true;
    const mesh = new T.Mesh(geometry,material);
    mesh.position.set(x+w/2,y+h/2,0);
    mesh.scale.set(w,h,1);
    mesh.renderOrder = layer;
    parent.add(mesh);
    return mesh;
  }
  return art;
}

export function brushes(c, ink='#553438', width=3) {
  function finish(fill, stroke, weight) {
    if (fill) { c.fillStyle=fill; c.fill(); }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=weight; c.stroke(); }
  }
  function oval(x,y,rx,ry,fill,stroke=null,r=0,weight=width) {
    c.beginPath(); c.ellipse(x,y,rx,ry,r,0,Math.PI*2); finish(fill,stroke,weight);
  }
  function path(points,fill=null,stroke=ink,weight=width) {
    c.beginPath();
    for (const p of points) {
      if (!p.length) c.closePath();
      else if (p.length===6) c.bezierCurveTo(...p);
      else if (p.length===4) c.quadraticCurveTo(...p);
      else if (p===points[0]) c.moveTo(...p);
      else c.lineTo(...p);
    }
    finish(fill,stroke,weight);
  }
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  function gradient(top,bottom,a,b) {
    const g=c.createLinearGradient(0,top,0,bottom);
    g.addColorStop(0,a); g.addColorStop(1,b); return g;
  }
  return {oval,path,rect,gradient};
}
