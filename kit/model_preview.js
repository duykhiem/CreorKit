// A neutral four-view proof for comparison, independent of project branding.
export async function build({THREE:T,model,M}) {
  const root=new T.Group();
  const obj=await model('assets/object.glb',{mode:'pbr'});
  const bounds=new T.Box3().setFromObject(obj,true);
  const size=bounds.getSize(new T.Vector3()), center=bounds.getCenter(new T.Vector3());
  const scale=1/Math.max(...size.toArray());
  if(!Number.isFinite(scale)) throw Error('Empty model');
  const pivot=new T.Group();
  pivot.add(obj);pivot.scale.setScalar(scale);
  pivot.position.copy(center).multiplyScalar(-scale);
  root.add(pivot);
  size.multiplyScalar(scale);
  root.updateMatrixWorld(true);
  // For collections frame a substantial, detailed piece rather than zooming into empty space.
  const pieces=[];
  obj.traverse(m=>{
    if(!m.isMesh) return;
    const box=new T.Box3().setFromObject(m,true), extent=box.getSize(new T.Vector3());
    const weight=(m.geometry.index || m.geometry.attributes.position).count;
    pieces.push({box,extent,weight});
  });
  const focus=pieces.sort((a,b)=>b.weight-a.weight).find(p=>p.extent.length()>.19);
  const isolate=focus && focus.extent.length()<.65*size.length();
  if(size.y>=.3 && size.y<3*size.x){
    const shadow=M.contactShadow(size.x*.9,size.z*.83,{soft:.15,r:Math.min(size.x,size.z)*.38,strength:.37});
    shadow.position.y=-size.y*.5-.001;root.add(shadow);
  }
  const views=[[.01,.08,1],[.77,.28,1],[-.68,.24,-1],[-.32,.15,1]];
  function camera(t){
    const i=Math.min(3,Math.floor(t)),v=new T.Vector3(...views[i]).normalize();
    const part=i===3 && isolate;
    const target=part?focus.box.getCenter(new T.Vector3()):new T.Vector3(0,i===3?size.y*.1:0,0);
    const dir=new T.Vector3().crossVectors(new T.Vector3(0,1,0),v).normalize();
    const up=new T.Vector3().crossVectors(v,dir);
    let distance=0;
    for(const x of [-.5,.5]) for(const y of [-.5,.5]) for(const z of [-.5,.5]){
      const p=new T.Vector3(x,y,z).multiply(part?focus.extent:size);
      distance=Math.max(distance,v.dot(p)+3.65*Math.max(Math.abs(p.dot(dir))*11/9,Math.abs(p.dot(up))));
    }
    return {eye:target.clone().addScaledVector(v,distance*(i===3?(part?.88:.60):1)).toArray(),target:target.toArray(),fov:36};
  }
  return {root,camera,update:()=>({}),background:'#d4dee3'};
}
