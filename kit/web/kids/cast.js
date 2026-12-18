import {group,brushes} from './paint.js';

export const actions=['idle','sing','walk','hop','wave','clap','dance','point','listen'];
export const moods=['smile','joy','surprise','worried','sleep'];
export const mouths=['smile','open','o','wide','rest','frown'];

// Local origin at the floor. Positive rotation is clockwise in stage space.
export function character(parent,art,order,actor) {
  const bunny=actor.kind==='rabbit', kid=actor.kind==='child';
  const fur=actor.skin || actor.fur || (kid?'#ffcdab':bunny?'#fff1d5':'#ef8846');
  const coat=actor.shirt || (kid?'#447cac':bunny?'#d95654':'#238d88');
  const hair=actor.hair || '#49303b';
  const ink=actor.ink || '#513039', cream='#fff5db', dark='#382733';
  const root=group(parent), body=group(root,0,-93), head=group(body,0,-206);
  const paint=(node,z,x,y,w,h,fn)=>art(node,order+z,x,y,w,h,c=>fn(brushes(c,ink,3.6),c));
  const shadow=paint(root,-1,-120,-19,240,38,({oval})=>oval(0,0,116,17,'#633d352f'));
  const tail=group(body,-52,-19);
  if(!kid) paint(tail,0,-154,-154,187,198,({oval,path})=>{
    if (bunny) return oval(-24,-14,38,39,cream,ink);
    path([[0,10],[-48,34,-139,14,-123,-75],[-117,-104,-129,-130,-132,-139],
      [-48,-129,-38,-75,-40,-52],[-38,-23,-20,-14,5,-12],[]],fur,ink);
    path([[-130,-136],[-103,-131,-57,-119,-47,-79],[-68,-89],[-69,-70],[-94,-83],[-100,-64],[-121,-72],[-115,-107,-130,-136]],cream,null);
  });
  const legs=[],arms=[],eyes=[],lids=[],ears=[],brows=[];
  for(const s of [-1,1]){
    const leg=group(root,s*37,-102);
    paint(leg,1,-39,-20,85,129,({oval,path})=>{
      path([[-21,0],[-19,82],[22,82],[20,0]],fur,ink);
      if(kid) path([[-21,48],[-22,78],[23,78],[21,48],[]],cream,ink);
      oval(4*s,81,33,20,kid?'#ea7752':cream,ink);
      for(const i of [1,2]) path([[s*i*9,98],[s*i*10,90]],null,ink,2);
    });
    legs.push(leg);
    const arm=group(body,55*s,-95), elbow=group(arm,0,53);
    paint(arm,5,-31,-26,62,105,({path})=>{
      path([[-19,0],[-19,53],[-19,79,19,79,19,53],[19,0],[]],fur,ink);
      path([[-22,33],[-34,-39,30,-41,24,33],[]],coat,ink);
      path([[-22,25],[2,29,23,25]],null,'#fff0c4',4);
    });
    paint(elbow,18,-30,-23,60,100,({oval,path})=>{
      path([[-17,-3],[-26,43],[-24,82,24,82,26,43],[17,-3]],fur,ink);
      if(kid) {
        path([[-14,50],[-12,62]],null,ink,2);
        path([[0,52],[1,64]],null,ink,2);
      } else oval(0,42,17,20,cream);
    });
    arms.push({arm,elbow});
    const ear=group(head,s*(kid?138:82),kid?16:-74);
    if(kid) {
      paint(ear,6,-31,-41,62,82,({oval,path})=>{
        oval(0,0,25,32,fur,ink);
        path([[-s*5,-9],[s*20,-16,s*10,11]],null,'#c47e6b');
      });
      paint(head,2,s*122-65,-178,130,130,({oval,path})=>{
        oval(s*122,-111,58,56,hair,ink);
        oval(s*117,-78,44,14,'#ef825f',ink,s*.65);
        path([[s*134,-148],[s*156,-140,s*155,-120]],null,'#885256',6);
      });
    } else paint(ear,6,-56,-166,112,216,({oval,path})=>{
      if(bunny) {
        oval(0,-54,39,106,fur,ink);
        oval(0,-68,21,74,'#f6a48c');
      } else {
        path([[-47,-4],[-34,-63,-19,-108,0,-110],[16,-111,41,-57,46,7],[2,38,-47,-4]],fur,ink);
        path([[-27,-22],[0,-132,26,-16]],'#ffbf9b',null);
        path([[-20,-86],[-8,-109,0,-108],[8,-107,20,-85],[8,-91],[0,-81],[-9,-93]],dark,null);
      }
    });
    ears.push(ear);
  }
  paint(body,3,-91,-182,182,209,({path,oval})=>{
    path([[-71,-8],[-70,-97,-50,-165,0,-165],[57,-165,64,-84,74,-8],[33,13,-40,12,-71,-8]],coat,ink);
    path([[-67,-24],[-26,-10,33,-10,70,-24]],null,'#ffe5a8',5);
    path([[-58,-116],[10,-80,56,-115],[28,-100,3,-78],[-28,-88,-58,-116]],'#ffcb4f',ink,2);
    oval(0,-85,8,8,'#fbe8a1',ink,2,2);
  });
  paint(head,7,-157,-154,314,270,({oval,path,gradient})=>{
    path([[-139,-17],[-134,-89,-81,-124,1,-124],[84,-124,136,-73,139,-15],
      [173,68,86,98,0,98],[-88,98,-169,57,-139,-17],[]],gradient(-120,91,fur,kid?fur:bunny?'#ffdfbb':'#ffb460'),ink);
    if(kid) {
      path([[-139,7],[-173,-193,172,-195,141,8],[109,-5,104,-62],
        [45,-63,18,-100],[18,-85,31,-73],[-36,-75,-59,-95],
        [-66,-68,-110,-56],[-112,-12,-139,7]],hair,ink);
      path([[-87,-104],[-55,-127,-21,-125]],null,'#ffffff35',10);
      for(let j=0;j<2;j++) path([[76+j*16,-101],[93+j*13,-85]],null,'#ffcf61',8);
    } else if(!bunny) {
      path([[-141,0],[-70,-24,-42,30,0,30],[45,30,62,-19,140,1],
        [159,66,75,95,0,95],[-76,95,-156,57,-141,0]],cream,null);
      for(const x of [-20,0,20]) oval(x,-95,5,11,cream,null,x*.024);
    } else {
      path([[-38,-109],[-32,-141,5,-139,10,-118],[29,-135,46,-114,37,-100]],fur,ink);
    }
    for(const s of [-1,1]) {
      oval(s*92,37,27,14,'#fa8b7eaa',null,-s*.15);
      for(let j=-1;j<=1;j++) oval(s*94+j*8,37,2.2,2.4,'#fff4d3');
    }
    if(kid) path([[-6,21],[1,14,7,21]],null,'#b76754',3);
    else oval(0,23,11,7,bunny?'#c7656e':dark);
  });
  for(const s of [-1,1]){
    const eye=group(head,61*s,1);
    paint(eye,9,-24,-34,48,68,({oval})=>{
      oval(0,0,19,27,dark,ink);
      oval(1,14,12,8,'#895140');
      oval(-6,-11,7,8,'#fff');
      oval(6,5,3,3,cream);
    });
    const lid=paint(head,10,61*s-28,-22,56,49,({path})=>path([[61*s-19,5],[61*s,-17,61*s+19,5]],null,ink,6));
    const brow=group(head,63*s,-43);
    paint(brow,10,-21,-13,42,26,({path})=>path([[-14,1],[0,-8,14,1]],null,ink,5));
    eyes.push(eye); lids.push(lid); brows.push(brow);
  }
  const shapes=mouths.map((form,i)=>paint(head,11+i,-43,28,86,59,({oval,path})=>{
    if(form==='smile') path([[-19,38],[0,60,19,38]],null,ink,4);
    else if(form==='rest') path([[-9,42],[9,42]],null,ink,4);
    else if(form==='frown') path([[-14,51],[0,38,14,51]],null,ink,4);
    else if(form==='o') oval(0,51,12,15,'#833946',ink);
    else {
      const w=form==='wide'?33:22;
      path([[-w,37],[0,41,w,37],[w-1,84,1-w,84,-w,37]],'#812f43',ink);
      oval(0,61,w*.53,7,'#ff9385');
    }
  }));
  return {root,body,head,arms,legs,ears,eyes,tail,pose(a,t,beat,progress,lip,stride=0) {
    const phase=beat*Math.PI, pulse=(1+Math.cos(2*phase))*.5, swing=Math.sin(phase);
    const action=a.action||'idle', mood=a.mood||'smile';
    const walking=action==='walk', dancing=action==='dance', hopping=action==='hop';
    const lift=hopping ? 92*Math.max(0,-Math.cos(phase*2)) : 0;
    const x=a.x+( (a.toX??a.x)-a.x )*progress;
    const y=a.y+( (a.toY??a.y)-a.y )*progress;
    const scale=a.scale??1, flip=a.flip?-1:1;
    root.position.set(x,y,0); root.scale.set(scale*flip,scale,1);
    shadow.scale.x=240-lift*.85;
    body.position.y=-93-lift+(dancing||hopping?14:walking?8:4)*pulse;
    body.rotation.z=(dancing?.16:walking?.07:.024)*swing;
    tail.rotation.z=.24*Math.sin(phase-.4);
    head.rotation.z=(a.tilt??0)+(action==='listen'?.23:.05)*Math.sin(phase-.28);
    head.position.y=-206+(action==='sing'?6:2)*pulse;
    const closed=mood==='joy'||mood==='sleep'||(t+(actor.delay??0))%3.7>3.56;
    for(let i=0;i<2;i++){
      const s=i*2-1;
      const stepping=walking && (Math.floor(beat)%2===0 ? s===1 : s===-1);
      const up=stepping?Math.abs(swing):0;
      legs[i].position.y=-102-lift-27*up;
      // In stance the foot moves back by one stride while the root moves forward.
      const fraction=beat-Math.floor(beat);
      const foot=stepping ? fraction*fraction*(3-2*fraction)-.5 : .5-fraction;
      legs[i].position.x=37*s+(walking?foot*stride/(scale*flip):0);
      legs[i].rotation.z=up*.22;
      ears[i].rotation.z=kid?0:s*(bunny?.25:.42)+.12*Math.sin(phase-.75);
      let angle=s*(.43+.07*swing);
      if(walking) angle=s*.45*Math.cos(phase);
      let bend=0;
      if(action==='wave'&&s>0) { angle=1.59; bend=1.1+.38*Math.sin(phase*2); }
      if(action==='point'&&s>0) angle=1.59+.08*pulse;
      if(action==='clap') { angle=s*(1.1-1.12*pulse); bend=-s*.71*pulse; }
      if(dancing) angle=s*1.36+.89*swing;
      if(hopping) angle=s*(.62+lift*.015);
      if(action==='listen'&&s<0) { angle=-1.65; bend=-1.35; }
      arms[i].arm.rotation.z=a[i?'rightArm':'leftArm']??-angle;
      arms[i].elbow.rotation.z=a[i?'rightElbow':'leftElbow']??-bend;
      eyes[i].visible=!closed; lids[i].visible=closed;
      eyes[i].position.set(s*61+12*flip*(a.lookX??0),1+11*(a.lookY??0),0);
      eyes[i].scale.y=mood==='surprise'?1.21:1;
      brows[i].rotation.z=mood==='worried'?s*.48:0;
      brows[i].position.y=mood==='surprise'?-60:-43;
    }
    const form=lip||a.mouth||({sleep:'rest',worried:'frown',surprise:'o',joy:'wide'}[mood])
      ||(action==='sing'?(pulse>.7?'wide':pulse>.25?'open':'rest'):'smile');
    shapes.forEach((shape,i)=>{shape.visible=mouths[i]===form;});
  }};
}
