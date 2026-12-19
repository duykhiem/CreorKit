// Whole standing silhouettes. Coordinates are in drawing units, feet at y=0.
// A single outline runs from shoulder to hip, around both paws and back up.
import {group,brushes} from './paint.js';

export function standingShape(share=.54){
  const height=400, chin=-height*(1-share);
  return {height,chin,headSize:height*share};
}

export function stepForPose(a,beat){
  const moving=a.action==='walk'||a.action==='run';
  const cycle=Math.sin(Math.PI*beat*(a.action==='run'?2:1));
  const step=a.stepPhase??(moving?cycle:0);
  if(!Number.isFinite(step))throw Error('Expected a finite stepPhase');
  return Math.sign(step)*Math.round(Math.min(1,Math.abs(step))*4)/4;
}

export function stance(step=0){
  const lift=Math.abs(step)*24;
  return [[-48+step*9,step>0?-lift:0],[48+step*9,step<0?-lift:0]];
}

// A single open line from shoulder to paw and back up to the armpit.
// The shoulder blends into the chest. No ring at the elbow or wrist.
export function drawForepaw(c,{fur,ink,shade=fur,collar=false}){
  const {path,gradient}=brushes(c,ink,3.7);
  const contour=[
    ...(collar ? [[1,-19],[18,-12,28,9,28,34]] : [[-20,-26],[7,-19,28,4,28,34]]),
    [28,49,24,58,23,68],[22,82,13,94,0,93],
    [-6,96,-14,94,-17,90],[-28,87,-30,74,-25,62],
    [-20,50,-16,41,-18,24],[-19,16,-19,2]
  ];
  path(contour,gradient(20,95,fur,shade),null);
  c.save();c.clip();
  path([[-28,58],[-19,50,-9,54,0,57],[10,60,19,57,27,56],
    [29,104,-23,105,-28,85],[]],'#fff2df70',null);
  path([[-30,73],[-19,92,13,91,24,67],[26,97,-24,106,-30,86],[]],'#cc79662c',null);
  c.restore();
  path(contour,null,ink);
  for(const [x,y] of [[-17,90],[0,93]])
    path([[x,y],[x-2,y-5,x+1,y-10]],null,'#ac6b64',2.5);
}

// Angles open out from the chest. A small counter-swing follows the step.
// The contact point is inside the pad, in the same space as the drawing.
export function forepawPose(chin,side,reach=0,tuck=0,swing=0){
  const fold=Math.max(0,Math.min(1,tuck));
  const extend=side===1?Math.max(0,Math.min(1,reach)):0;
  const angle=Math.max(-.52,Math.min(1.57,1.55*extend-.52*fold*(1-extend)-side*swing));
  const follow=7*extend*extend;
  const x=side*(61+4*fold+follow*.5),y=chin+19-8*fold+follow;
  const cos=Math.cos(angle),sin=Math.sin(angle);
  return {x,y,rotation:-side*angle,contact:[x+side*(73*sin-3*cos),y+73*cos+3*sin]};
}

export function drawStandingBody(c,style,step=0){
  const {fur,ink='#5a3443',belly='#fff4dc',share=.54}=style;
  const {oval:o,path:p,gradient}=brushes(c,ink,4);
  const [[x,l],[y,r]]=stance(step);
  const {chin}=standingShape(share);
  const top=chin-32;
  const contour=[
    [-31,top],[-57,chin+4,-84,-131,-84,-99],
    [-84,-70,x-23,-58,x-25,l-36],
    [x-44,l-22,x-42,l-2,x-10,l-2],
    [x+13,l-2,x+25,l-2,x+27,l-19],
    [x+29,l-35,-16,-56,0,-56],
    [16,-56,y-29,r-35,y-27,r-19],
    [y-25,r-2,y-13,r-2,y+10,r-2],
    [y+42,r-2,y+44,r-22,y+25,r-36],
    [y+23,-58,84,-70,84,-99],
    [84,-131,57,chin+4,31,top],[]];
  p(contour,gradient(chin,-8,fur,style.shade??fur),ink);
  c.save();c.clip();
  o(0,-102,54,49,belly);
  for(const [s,cx,h] of [[-1,x,l],[1,y,r]]){
    o(cx+s*4,h-16,32,17,fur);
    for(const offset of [0,14])p([[cx+s*offset,h-4],[cx+s*(offset+1),h-10,cx+s*(offset-2),h-13]],null,'#b67f75',2.5);
  }
  c.restore();
  p(contour,null,ink);
}

// Adaptor for a layered front view. The socket metadata locates the actual
// torso, paws and entire face, independently of the role name or render order.
export function standingParts(layers,topology){
  const at=key=>layers[topology[key]?.[0]];
  const torso=at('leftFoot'),head=at('head'),paw=at('paw');
  if(!torso||torso!==at('rightFoot')||!head||!paw||head!==at('crown')||
     torso.geometry?.type!=='PlaneGeometry')return null;
  const base=torso.parent,face=head.parent;
  if(face===base||face.parent!==base||paw.parent.parent!==base)return null;
  const paws=layers.filter(m=>m.renderOrder===paw.renderOrder&&m.parent.parent===base);
  const collars=layers.filter(m=>m.parent===base&&m.renderOrder>paw.renderOrder&&m.renderOrder<head.renderOrder);
  const tails=layers.filter(m=>m.parent.parent===base&&m.renderOrder<torso.renderOrder);
  if(paws.length!==2||paws[0].parent===paws[1].parent||collars.length!==1||tails.length!==1)return null;
  if(paws[0]===paw)paws.reverse();
  return {torso,base,face,paws,scarf:collars[0],tail:tails[0].parent};
}

export function standingLayers({parts,anchors,art,character,profile}){
  const {torso,base,face,paws,scarf,tail}=parts;
  const share=profile.headShare;
  const {height,chin,headSize}=standingShape(share);
  torso.visible=false;
  // Preserve the original accessory, including its colours and linework.
  scarf.position.y+=chin+111;
  const standing=group(base);
  const poses=new Map();
  const ink='#5a3443',fur=character.cast.fur??'#fffdf5';
  const style={fur,ink,share,collar:true,belly:'#fff7e9',shade:fur==='#fffdf5'?'#f8e5e1':fur};
  // Replace only the drawing on the standing instance. Keep the asset's
  // paw groups and their sockets so contacts and mirrored poses still work.
  for(const mesh of paws){
    mesh.visible=false;
    const arm=art(mesh.parent,mesh.renderOrder,-36,-27,74,126,c=>drawForepaw(c,style),3);
    // Straight-alpha mipmaps otherwise sample transparent black along the
    // open shoulder. Extend the fur colour without changing the silhouette.
    const rgba=arm.material.map.image.data;
    const rgb=parseInt(fur.slice(1),16);
    for(let i=0;i<rgba.length;i+=4)if(!rgba[i+3]){
      rgba[i]=rgb>>16;rgba[i+1]=rgb>>8;rgba[i+2]=rgb;
    }
  }
  anchors.paw.position.set(-3,73,0);
  const left=anchors.leftFoot,right=anchors.rightFoot;
  const crown=anchors.crown, jaw=anchors.chin=group(face,0,104);
  crown.position.set(0,-144,0);
  let active;
  function expose(step){
    if(!poses.has(step)){
      const mesh=art(standing,torso.renderOrder,-104,-268,208,280,c=>drawStandingBody(c,style,step),2);
      poses.set(step,mesh);
    }
    if(active)active.visible=false;
    active=poses.get(step);active.visible=true;
    const [a,b]=stance(step);
    left.position.set(...a,0);right.position.set(...b,0);
  }
  return {height:height*character.scale,update(a,beat,reach){
    // The artist's factory has already set expression, blink, gaze, arm swing
    // and lip shape. Reposition whole groups, including their contact anchors.
    const step=stepForPose(a,beat);
    expose(step);
    base.rotation.z=0;
    const headScale=headSize/(jaw.position.y-crown.position.y);
    face.scale.set(headScale,headScale,1);
    face.position.y=chin-104*headScale+(face.position.y+213)*.68+3*Math.abs(step);
    tail.position.set(-58,-70,0);
    tail.scale.set(.86,.86,1);
    const swing=a.stepPhase!=null ? .19*a.stepPhase :
      ['walk','run','dance'].includes(a.action) ? .24*Math.sin(beat*Math.PI) : 0;
    for(const [i,mesh] of paws.entries()){
      const side=i===0?-1:1;
      const paw=mesh.parent;
      const pose=forepawPose(chin,side,reach,a.tuck,swing);
      paw.position.set(pose.x,pose.y,0);
      paw.rotation.z=pose.rotation;
      paw.scale.set(side,1,1);
    }
  }};
}
