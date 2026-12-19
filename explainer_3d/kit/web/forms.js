// Surface tools: metres, Y up. Functions return editable Three objects, not baked pictures.
import * as T from 'three';
import {part,OL} from './toon.js';
const TAU=2*Math.PI;
const V=p=>new T.Vector3(...p);

/** Deferred world-space label attachment. Resolve after animation, including nested pivots. */
export function anchor(node, local = [0,0,0]) {
  const offset=V(local), point=new T.Vector3();
  return () => node.localToWorld(point.copy(offset)).toArray();
}

/** Sample a curved sheet, blade, leaf, cloth or liquid surface. u,v range from 0 to 1.
 * Call mesh.userData.reshape(fn) with an absolute-time function to animate without accumulating drift. */
export function surface(fn,color,{cols=48,rows=28,outline=0,...opts}={}){
  if(![cols,rows].every(n=>Number.isInteger(n)&&n>0)) throw Error('Invalid surface grid');
  const g=new T.PlaneGeometry(1,1,cols,rows),p=g.attributes.position;
  function reshape(f){
    for(let j=0,i=0;j<=rows;j++)for(let k=0;k<=cols;k++){
      const xyz=f(k/cols,j/rows);
      if(xyz.length!==3 || !xyz.every(Number.isFinite)) throw Error('Expected a finite xyz point');
      p.setXYZ(i++,...xyz);
    }
    p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
    if(g.attributes.onrm) g.attributes.onrm.copyArray(g.attributes.normal.array).needsUpdate=true;
  }
  reshape(fn);
  const mesh=part(g,color,{outline,...opts});
  mesh.userData.reshape=reshape;
  return mesh;
}

/** Join elliptical sections [y, radiusX, radiusZ, centerX=0, centerZ=0, twist=0].
 * Nonlinear silhouettes for vessels, grips, fruit, stems and organic bodies. */
export function loft(sections,color,{segments=64,cap=true,...opts}={}){
  if(sections.length<2 || !Number.isInteger(segments)||segments<3) throw Error('Need two sections and >=3 segments');
  const pos=[],idx=[];
  for(const [i,[y,a,b,x=0,z=0,twist=0]] of sections.entries()){
    if(!(a>0 && b>0) || (i && y<=sections[i-1][0])) throw Error('Use positive radii and ascending y');
    for(let j=0;j<segments;j++){
      const u=j*TAU/segments, dx=a*Math.cos(u), dz=b*Math.sin(u), cs=Math.cos(twist),sn=Math.sin(twist);
      pos.push(x+dx*cs-dz*sn,y,z+dx*sn+dz*cs);
      const l=i*segments+j,k=i*segments+(j+1)%segments;
      if(i)idx.push(l-segments,l,k,k,k-segments,l-segments);
    }
  }
  if(cap){
    const top=(sections.length-1)*segments;
    for(let i=1;i<segments-1;i++)idx.push(0,i,i+1,top,top+i+1,top+i);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  return part(g,color,opts);
}

/** True annular cut with opaque end faces. Axis +Z, back at z=0. Angles from +X. */
export function shellArc(outer,inner,depth,color,{start=0,sweep=TAU,...opts}={}){
  if(!(outer>inner && inner>0 && depth>0 && sweep>0 && sweep<=TAU)) throw Error('Invalid annular section');
  const shape=new T.Shape();
  shape.absarc(0,0,outer,start,start+sweep,false);
  if(sweep===TAU){
    const hole=new T.Path();hole.absarc(0,0,inner,0,TAU,true);shape.holes.push(hole);
  } else {shape.absarc(0,0,inner,start+sweep,start,true);shape.closePath()}
  const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:64});
  return part(g,color,{outline:OL.fine,...opts});
}

/** Rigid link or fitting defined by its actual mounting points. */
export function span(a,b,r,color,{endRadius=r,...opts}={}){
  const delta=V(b).sub(V(a)),len=delta.length();
  if(!(len>0 && r>0 && endRadius>0)) throw Error('Degenerate span');
  const m=part(new T.CylinderGeometry(endRadius,r,len,36),color,{outline:OL.fine,...opts});
  m.position.lerpVectors(V(a),V(b),.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
  return m;
}

/** Reversible exploded view. Capture the assembled position once, then seek in any order. */
export function explode(entries){
  const parts=entries.map(([node,offset])=>[node,node.position.clone(),V(offset)]);
  return t=>{
    const s=Math.min(1,Math.max(0,t));
    for(const [node,base,offset] of parts)node.position.copy(base).addScaledVector(offset,s);
  };
}
