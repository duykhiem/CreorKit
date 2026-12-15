// Offline interchange for self-contained GLB 2.0. The same material conversion
// runs in Node and Chromium; texture bytes never go through a network loader.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { part } from './toon.js';

// The kit composites cel colours in display space. Convert only the PBR pixels
// after lighting, before they share the colour buffer with outlines and labels.
function displayPBR(shader) {
  shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',`
    vec3 creorLight=max(gl_FragColor.rgb,vec3(0.0));
    vec3 rolled=creorLight/(1.0+0.40*creorLight);
    gl_FragColor=sRGBTransferOETF(vec4(rolled,gl_FragColor.a));
  `);
}

export function lightModels(world,scene,renderer) {
  let needed=false;
  world.root.traverse(obj=>{if(obj.userData.creorPBR) needed=true});
  if(!needed) return;
  const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
  const env=pmrem.fromScene(room,.025);
  scene.environment=env.texture;
  scene.environmentIntensity=world.environmentIntensity ?? .72;
  const key=new T.DirectionalLight(0xfff1df,world.keyIntensity ?? 1.65);
  key.position.set(-3,5,4);
  const rim=new T.DirectionalLight(0xc2dfff,.82);
  rim.position.set(4,3,-3);
  scene.add(key,rim);
  room.dispose();pmrem.dispose();
  return env;
}

export function modelLoader(read,decode) {
  return async function model(file,{height,outline=0,finish,style=()=>({}),mode='toon',clip,repairGlass=true}={}) {
    if (!['toon','pbr'].includes(mode)) throw Error('Expected toon or pbr');
    if (clip!=null && mode!=='pbr') throw Error('Animation needs mode pbr');
    if (!/^assets\/(?:[\w-]+\/)*[\w.-]+\.glb$/i.test(file)) throw Error('Use assets/name.glb');
    const data=await read(file);
    const header=new DataView(data);
    if (header.getUint32(0,true)!==0x46546c67 || header.getUint32(4,true)!==2)
      throw Error('Expected a binary glTF 2.0 model');
    const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,header.getUint32(12,true))));
    if (meta.buffers?.some(b=>b.uri) || meta.images?.some(i=>i.uri))
      throw Error('Embed all images and buffers in the GLB before export');
    if (mode==='toon' && (meta.skins?.length || meta.meshes?.some(m=>m.primitives.some(p=>p.targets || p.mode!=null && p.mode!==4))))
      throw Error('Use mode pbr for skin, morphs or non-triangle geometry');
    const manager=new T.LoadingManager();
    manager.setURLModifier(()=>{throw Error('External resources are not supported')});
    const loader=new GLTFLoader(manager);
    loader.register(parser=>({
      name:'CreorEmbeddedImages',
      async loadTexture(index){
        const def=meta.textures[index], img=meta.images[def.source];
        if(!img || !['image/png','image/jpeg'].includes(img.mimeType)) throw Error('Embed PNG or JPEG textures');
        const bytes=await parser.getDependency('bufferView',img.bufferView);
        const tex=await decode(bytes,img.mimeType);
        tex.userData.rgbOnly=img.mimeType==='image/jpeg' || new Uint8Array(bytes)[25]===2;
        const sampler=meta.samplers?.[def.sampler];
        const wrap=n=>n===33071?T.ClampToEdgeWrapping:n===33648?T.MirroredRepeatWrapping:T.RepeatWrapping;
        tex.wrapS=wrap(sampler?.wrapS);tex.wrapT=wrap(sampler?.wrapT);
        tex.flipY=false;tex.needsUpdate=true;
        return tex;
      }
    }));
    const {scene,animations}=await loader.parseAsync(data,'');
    const meshes=[];scene.traverse(m=>{if(m.isMesh)meshes.push(m)});
    if(!meshes.length) throw Error('GLB has no visible mesh');
    if(mode==='pbr'){
      for(const mesh of meshes){
        mesh.userData.creorPBR=true;
        mesh.userData.finish='pbr';
        for(const mat of [mesh.material].flat()){
          mat.onBeforeCompile=displayPBR;
          // Some glTF exports mark glass BLEND but provide no texture alpha or transmission.
          if(repairGlass && /glass/i.test(mat.name) && mat.transparent && mat.opacity===1 &&
             !mat.transmission && !mat.alphaMap && mat.map?.userData.rgbOnly){
            mat.opacity=.12;
            mat.metalness=0;
            mat.depthWrite=false;
            mat.side=T.FrontSide;
            console.warn('Inferred glass opacity for '+mat.name+' (repairGlass:false to disable)');
          }
        }
      }
      scene.animations=animations;
      if(clip!=null){
        const action=typeof clip==='number'?animations[clip]:T.AnimationClip.findByName(animations,clip);
        if(!action) throw Error('Animation not found: '+clip);
        const mixer=new T.AnimationMixer(scene);
        mixer.clipAction(action).play();
        scene.userData.seek=seconds=>mixer.setTime(seconds);
      }
    } else for(const m of meshes){
      const mat=m.material;
      if (m.isInstancedMesh || Array.isArray(mat)) throw Error('Export separate mesh primitives');
      const palette=style(m.name,mat.name)||{};
      const color='#'+mat.color.clone().convertLinearToSRGB().getHexString(T.LinearSRGBColorSpace);
      const map=mat.map;
      if(map && !m.geometry.attributes.uv)throw Error('Missing UVs for '+m.name);
      if(map) map.colorSpace=T.NoColorSpace;
      const opts={map,outline,alpha:mat.opacity,finish:finish ?? (mat.metalness>.55?'metal':mat.roughness<.32?'enamel':'satin'),...palette};
      // Retain node names, offsets, nested pivots and all transforms for scene.js.
      const replacement=part(m.geometry,palette.color||color,opts);
      replacement.name=m.name;
      replacement.position.copy(m.position);replacement.quaternion.copy(m.quaternion);replacement.scale.copy(m.scale);
      for (const child of m.children.slice()) replacement.add(child);
      m.parent.add(replacement);m.removeFromParent();
    }
    if(height!==undefined){
      const h=new T.Box3().setFromObject(scene).getSize(new T.Vector3()).y;
      if(!(height>0 && h>0)) throw Error('Invalid model height');
      scene.scale.multiplyScalar(height/h);
    }
    return scene;
  };
}
