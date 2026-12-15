export async function build({THREE:T,K,M,model}){
 const root=await model('assets/pear.glb',{height:.28,outline:1.3,finish:'satin'});
 if (!root.getObjectByName('Pear')?.material.uniforms.albedo) throw Error('Missing GLB texture');
 root.add(M.loft([[.279,.006,.005,-.019],[.305,.005,.005,-.014],[.345,.004,.004,-.026]],'#775239'));
 const leaf=(u,v)=>[-.021+.137*u,.327+.045*Math.sin(Math.PI*u)-.02*u-.02*Math.sin(Math.PI*u)*Math.abs(2*v-1),.049*(v-.5)*Math.sin(Math.PI*u)+.009*Math.sin(8*u)];
 root.add(M.surface(leaf,'#519447',{finish:'matte',outline:.7}));
 for(let i=0;i<5;i++){
   const t=.1+i*.13;
   for(const s of [-1,1]) root.add(M.wire([leaf(t,.5),leaf(t+.09,.5+s*.24),leaf(t+.19,.5+s*.47)],.00048,'#86b45d',{outline:0}));
 }
 root.add(M.wire(Array.from({length:20},(_,i)=>leaf(i/19,.5)),.001,'#b8ca67',{outline:0}));
 const shade=M.contactShadow(.108,.093,{r:.043,soft:.107,strength:.55});
 shade.position.set(0,.006,0);root.add(shade);
 const base=M.rbox(-3,3,-.02,.005,-3,3,.003,'#efe3d0',{finish:'matte',outline:0});
 root.add(base);
 return {root,update:()=>({}),camera:()=>({eye:[.17,.35,.75],target:[0,.18,0],fov:37}),background:'#f1e7db'}
}
