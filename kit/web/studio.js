// Depth-aware contact shading in screen space. No extra scene pass or baked lights.
// Only shade nearby surfaces, rejecting far silhouettes and cancelling planar slopes.
import * as T from 'three';
export function studioPass(w,h) {
  const depth=new T.DepthTexture(w,h,T.UnsignedInt248Type);
  depth.format=T.DepthStencilFormat;
  const source=new T.WebGLRenderTarget(w,h,{samples:4,depthBuffer:true,stencilBuffer:true,depthTexture:depth});
  const screen=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const material=new T.ShaderMaterial({
    depthTest:false, depthWrite:false,
    uniforms:{rgb:{value:source.texture}, zbuf:{value:depth}, px:{value:new T.Vector2(1/w,1/h)},
              cam:{value:new T.Vector3()}},
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 v;
      uniform sampler2D rgb,zbuf; uniform vec2 px; uniform vec3 cam;
      float dist(vec2 p){
        float d=texture2D(zbuf,p).r;
        return cam.x*cam.y/(cam.y-d*(cam.y-cam.x));
      }
      float slope(vec2 offset,float z,float radius){
        float dz=(z-dist(v+offset*px))/radius;
        return clamp(dz,-1.,1.)*(1.-smoothstep(1.5,5.,abs(dz)));
      }
      void main(){
        vec4 color=texture2D(rgb,v);
        float z=dist(v), occ=0.;
        if(z<cam.y*.999){
          vec2 dir=vec2(1.,0.);
          for(int i=0;i<10;i++){
            float r=2.+float(i)*2.3;
            float rad=z*cam.z*px.y*r;
            occ+=max(0.,slope(dir*r,z,rad)+slope(-dir*r,z,rad)-.05);
            dir=mat2(.36236,.93204,-.93204,.36236)*dir;
          }
        }
        gl_FragColor=vec4(color.rgb*(1.-min(.34,occ*.044)*vec3(1.,.93,.82)),color.a);
      }`
  });
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);
  return {
    render(renderer,scene,camera,target=null){
      material.uniforms.cam.value.set(camera.near,camera.far,2*Math.tan(camera.fov*Math.PI/360));
      renderer.setRenderTarget(source);renderer.render(scene,camera);
      renderer.setRenderTarget(target);renderer.render(quad,screen);
    },
    dispose(){quad.geometry.dispose();material.dispose();source.dispose()}
  };
}
