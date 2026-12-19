// Articulated cut-paper animals. Geometry is baked once by the shared painter.
// Local units follow the stage (y down, origin between the feet).
import {Vector3,MathUtils} from 'three';
import {brushes,group} from './paint.js';
import {reachHand} from './animation.js';

// body baseline, radii, head baseline, head radius, fur
const anatomy={
  duck:[106,151,88,222,111,'#ffd34a'],
  bird:[113,99,106,219,117,'#4acbdf'],
  cat:[114,92,98,214,121,'#ffa655'],
  pig:[117,114,106,233,130,'#ffb5ad'],
  mouse:[107,83,94,205,111,'#c1a6e7'],
  rooster:[129,100,83,244,78,'#f5793b'],
  bee:[106,110,104,211,124,'#ffd947'],
  dinosaur:[115,111,104,224,134,'#61c99a']
};
export const animalKinds=Object.keys(anatomy);
export const animalActions=['idle','sing','walk','run','fly','swim','paw','eat','yawn','sleep','crow','hover','roar','hop','dance','listen'];

const {sin,cos,PI}=Math;
const unit=x=>MathUtils.clamp(x,0,1);
const mix=MathUtils.lerp;
const cream='#fff5d8',rose='#ff8484',dark='#3b2639',gold='#ff9d32',teal='#147b86';

export function animal(parent,art,order,actor,{lipSync=false}={}){
  const k=actor.kind;
  if(!animalKinds.includes(k)) throw Error('Unknown animal kind '+k);
  const [ground,rx,ry,high,r,color]=anatomy[k];
  const duck=k==='duck',bird=k==='bird',cat=k==='cat',pig=k==='pig',mouse=k==='mouse';
  const rooster=k==='rooster',bee=k==='bee',dino=k==='dinosaur';
  const beak=duck||bird||rooster,winged=beak||bee;
  const fur=actor.fur??color,ink=actor.ink??'#56313b',accent=actor.accent??(rooster?'#e73d45':'#ff704c');
  const root=group(parent),body=group(root,0,-ground),head=group(body,0,ground-high);
  const arms=[],legs=[],shins=[],eyes=[],lids=[],ears=[],brows=[],anchors={};
  function draw(node,z,x,y,w,h,fn){
    return art(node,order+z,x,y,w,h,c=>{
      const {oval:o,path:p,gradient:g}=brushes(c,ink,3.6);
      fn(o,p,g,c);
    },1.6);
  }
  const shadow=draw(root,-1,-144,-22,288,44,(o)=>o(0,0,138,18,'#52302a31'));
  const tail=group(body,-rx*.72,6);
  if(!bee)draw(tail,0,-216,-170,258,229,(o,p)=>{
    if(rooster){
      for(let i=0;i<3;i++){
        const y=i*43;
        p([[19,17],[-48,-158+y,-180,-201+y,-204,-34+y*.61],
          [-145,-101+y,-85,36,19,17]],['#15647c','#16a293','#2a8291'][i],ink);
        p([[-31,3],[-94,-99+y,-147,-98+y,-173,-61+y*.71]],null,'#8de2c6',3);
      }
    }else if(pig||mouse){
      const a=pig?[[0,0],[-95,22,-86,-68,-51,-41],[-24,-19,-70,7,-114,-37]]:
        [[0,6],[-89,50,-235,40,-173,-40],[-143,-78,-110,-36,-134,-29]];
      p(a,null,ink,16);p(a,null,'#ff958d',9);
    }else if(cat){
      const a=[[0,2],[-97,46,-125,-15,-103,-66],[-79,-121,-136,-147,-155,-95]];
      p(a,null,ink,54);p(a,null,fur,47);
      p([[-109,-56],[-92,-50]],null,'#e87035',23);
      p([[-121,-118],[-145,-128,-155,-95]],null,cream,46);
    }else if(dino){
      p([[-37,-8],[-66,-48],[-82,-28],[-96,-59],[-118,-44],[-150,-69],[-139,-14]],gold,ink);
      p([[24,-49],[-62,5,-124,-41,-178,-96],[-154,7,-103,58,21,28]],fur,ink);
      o(-83,-4,12,10,'#199580');
    }else{
      p([[20,-22],[-56,-33,-85,-63,-118,-81],[-113,-12,-78,25,0,24]],fur,ink);
      if(bird)p([[0,-6],[-61,18,-119,3,-143,-36],[-93,-35,-46,-32,-7,-22]],teal,ink);
    }
  });
  const neck=group(body,0,-20);
  if(rooster)draw(neck,2,-70,-123,140,168,(o,p,g)=>{
    p([[-49,-108],[-43,-47,-63,2],[-30,-8],[-23,22],[0,-2],[26,28],[37,1],[57,8],[47,-53,47,-108]],g(-60,30,fur,'#ffc038'),ink);
    for(const i of [-1,0,1])p([[i*25,-46],[i*25+1,-34,i*25-4,-24]],null,'#ffdf73',5);
  });
  draw(body,2,-rx-4,-ry-4,rx*2+8,ry*2+8,(o,p,g,c)=>{
    const coat=rooster?'#0c9590':fur;
    o(0,0,rx,ry,g(-ry,ry,coat,rooster?'#137187':coat),ink);
    c.save();c.clip();
    o(0,ry*.87,rx*1.3,ry*.28,'#8d38341c');
    if(bee){
      for(const y of [-40,24,86])p([[-128,y-19],[0,y+29,128,y-19]],null,'#603641',30);
    }else if(!rooster){
      o(10,ry*.51,rx*.7,ry*.61,cream);
      if(pig)o(0,ry*.68,5,4,'#ef9578');
      if(cat||mouse||dino){
        p([[-82,-40],[80,-45],[4,17],[]],mouse?'#ed6483':teal,ink);
        o(4,3,15,15,'#ffbe33',ink);o(0,-1,5,5,cream);
      }
    }
    c.restore();
  });
  for(const s of [-1,1]){
    const side=s<0?'left':'right';
    const leg=group(root,s*40,0);
    legs.push(leg);
    anchors[side+'Foot']=group(leg);
    const shin=group(leg,0,-14);
    shins.push(shin);
    draw(shin,1,-33,-120,66,136,(o,p)=>{
      if(beak){
        const w=rooster?13:17;
        p([[0,-103],[0,0]],null,ink,w+7);p([[0,-103],[0,0]],null,gold,w);
      }else p([[-19,-97],[-23,0],[19,0],[20,-97]],fur,ink);
    });
    draw(leg,1,-38,-40,88,44,(o,p)=>{
      if(beak){
        if(rooster){
          for(const x of [-24,16,36]){
            p([[0,-17],[x,-7]],null,ink,15);p([[0,-17],[x,-7]],null,gold,8);
          }
        }else o(5,-14,34,12,gold,ink);
      }else{
        o(4,-18,31,16,pig?'#884255':cream,ink);
        for(const x of [-3,10])p([[x,-11],[x,-4]],null,ink,2.5);
      }
    });
    const arm=group(body,s*rx*.73,-24),elbow=group(arm,0,65),hand=group(elbow,0,58);
    arms.push({arm,elbow,hand});anchors[side+'Hand']=hand;
    if(winged){
      draw(arm,bee?0:4,-61,-35,130,206,(o,p,g)=>{
        if(bee){
          o(0,47,52,86,'#bfecffdf',ink,.1*s);
          o(-12,41,20,53,'#f6fffdd4');
          p([[0,-19],[20,6,20,47]],null,'#86c8dc',4);
        }else{
          const main=rooster?'#19768a':duck?'#ffbc35':'#218fb7';
          p([[-39,3],[-44,-49,39,-39,44,9],[55,58,6,135,0,142],[-22,101,-47,40,-39,3]],g(-15,124,main,rooster?'#104a6e':fur),ink);
          for(const x of [-21,1,23])p([[x,36],[x+6,54,x-3,78]],null,rooster?'#40baa3':cream,6);
        }
      });
    }else{
      draw(arm,4,-30,-30,60,125,(o,p)=>{
        p([[0,0],[0,65]],null,ink,51);p([[0,0],[0,65]],null,fur,44);
      });
      draw(elbow,5,-31,-26,62,115,(o,p)=>{
        p([[0,0],[0,58]],null,ink,47);p([[0,-2],[0,58]],null,fur,40);
        o(0,55,26,27,pig?'#884255':cream,ink);
        for(const x of [-7,6])p([[x,72],[x,79]],null,ink,2.5);
      });
    }
  }
  anchors.paw=anchors.rightHand;
  anchors.head=head;
  anchors.crown=group(head,0,high-360);
  // Separate silhouettes and sockets let a profile hide the far eye and ear.
  for(const s of [-1,1]){
    const ear=group(head,s*r*.72,-r*.57);ears.push(ear);
    if(cat||mouse||pig)draw(ear,6,-72,-92,144,163,(o,p)=>{
      if(mouse){o(0,0,61,61,fur,ink);o(0,0,42,43,'#ff9eaf');o(-20,-31,11,6,'#ffd3c1',null,-.5)}
      else if(cat){
        p([[-56*s,8],[-50*s,-22,s*17,-84,s*30,-77],[s*47,-64,58*s,15,45*s,48],[-44*s,34],[]],fur,ink);
        p([[-35*s,6],[s*26,-61,s*25,-55],[s*41,-20,29*s,18],[]],'#ff8870',null);
      }else{
        p([[-53,23],[-63,-57,-10,-87,49,-26],[56,8,34,41],[]],fur,ink);
        p([[-33,18],[-44,-48,-9,-54,34,-18],[32,24],[]],'#fa8990',null);
      }
    });
    if(bee)draw(ear,6,-59,-91,118,109,(o,p)=>{
      p([[0,9],[0,-32,38*s,-64]],null,ink,7);o(s*38,-64,12,13,dark);
    });
  }
  if(dino||rooster||bird||duck)draw(head,6,-175,-160,300,207,(o,p)=>{
    if(rooster){
      for(const [x,y,angle] of [[-48,-68,-.55],[-5,-81,-.1],[33,-70,.43]])o(x,y,24,38,accent,ink,angle);
    }else if(dino){
      for(const [x,y] of [[-71,-80],[-106,-35],[-107,11],[-83,60]]){
        p([[x+23,y-12],[x-54,y-42],[x-13,y+22],[]],gold,ink);
      }
    }else{
      p([[-26,-88],[-89,-150,-52,-155,4,-112],[6,-154,46,-137,36,-91]],bird?'#148aab':fur,ink);
    }
  });
  const faces=['front','threeQuarter','profile'].map((view,i)=>{
    const turn=[0,.47,.82][i];
    return draw(head,7,-r-6,-r-6,2*r+23,2*r+20,(o,p,g,c)=>{
      o(turn*5,0,r,r*.845,fur,ink);
      c.save();c.clip();
      o(-r*.04,-r*.07,r,r*.845,'#fff9ce24');
      if(bird)o(turn*r*.7,r*.45,r*.79,r*.56,cream);
      if(cat){
        for(const j of [-1,0,1])o(turn*44+j*29,-r*.76,8,j?25:36,'#dc602a',null,j*.12);
        for(const s of [-1,1]) for(const y of [6,30])o(s*r,y,22,7,'#e57837',null,s*.25);
      }
      if(dino)for(const [x,y,q] of [[-68,-68,13],[-36,-87,10],[-90,-44,8]])o(x+turn*54,y,q,q,'#249483');
      if(bird||duck)o(-r*.38,-r*.6,18,8,'#ffffff77',null,-.38);
      c.restore();
    });
  });
  for(const s of [-1,1]){
    const socket=group(head),eye=group(socket),lid=group(socket),brow=group(socket);
    eyes.push(eye);lids.push(lid);brows.push(brow);
    draw(socket,8,-45,-4,90,54,(o)=>{
      o(17*s,29,19,10,'#f77d7bba');o(11*s,27,4,3,'#ffd6be');
    });
    draw(eye,10,-26,-32,52,64,(o)=>{
      o(0,0,19,25,dark,ink);o(0,11,15,11,'#8b4762');
      o(-5,-9,8,8,'white');o(7,9,4,4,cream);
    });
    draw(lid,10,-30,-24,60,48,(o,p)=>p([[-20,5],[0,-18,20,5]],null,dark,7));
    draw(brow,10,-28,-17,56,34,(o,p)=>p([[-16,2],[0,-7,16,1]],null,ink,4.5));
  }
  const muzzle=group(head),jaw=group(muzzle),smile=group(muzzle),frown=group(muzzle);
  anchors.mouth=group(muzzle);
  if(beak){
    const w=duck?53:39;
    draw(smile,11,-57,-9,114,31,(o,p)=>{
      p([[-w+4,0],[w-4,0],[w*.47,22,-w*.47,22,-w+4,0]],gold,ink);
    });
    draw(jaw,11,-62,-17,124,92,(o,p)=>{
      p([[-w,0],[0,-8,w,0],[w*.58,83,-w*.65,83,-w,0]],'#7c2e41',ink);
      o(0,44,w*.47,11,rose);
      p([[-w+4,33],[0,63,w-4,33],[w*.5,79,-w*.6,79,-w+4,33]],gold,ink);
    });
    draw(muzzle,12,-62,-41,124,76,(o,p)=>{
      if(duck){
        p([[-52,0],[-69,-27,-27,-18,-12,-27],[6,-37,21,-22,38,-21],[76,-13,47,14,-52,0]],gold,ink);
        for(const s of [-1,1])o(11*s,-18,3,2,ink);
      }else p([[-37,-2],[-7,-53,31,-18,39,-3],[26,12,-20,9,-37,-2]],gold,ink);
    });
  }else{
    draw(muzzle,11,-96,-59,192,129,(o,p)=>{
      if(cat||mouse){
        for(const s of [-1,1]){
          o(s*20,-6,28,26,cream);
          for(const y of [0,13])p([[s*43,y],[s*85,y*1.7-6]],null,ink,2.7);
        }
        o(0,-20,14,10,mouse?rose:ink,ink);o(-4,-23,5,3,'#ffffffab');
      }
      if(pig){
          o(0,-25,40,25,'#ff8481',ink);for(const s of [-1,1])o(s*15,-25,6,10,ink);
      }
      if(dino){
        o(0,-3,73,46,'#abe4a1',ink);
        for(const s of [-1,1])o(18*s,-24,5,7,'#307a69');
      }
    });
    draw(jaw,12,-52,-14,104,95,(o,p)=>{
      p([[-42,0],[-20,-10,20,-10,42,0],[49,91,-49,91,-42,0]],'#852541',ink);
      o(0,49,26,13,rose);
      if(dino)for(const x of [-27,-8,9,27])p([[x-7,0],[x,15],[x+7,0]],cream,null);
      if(mouse)p([[-14,0],[-12,18],[13,18],[14,0]],cream,ink,2);
    });
    for(const node of [smile,frown])draw(node,12,-39,-19,78,48,(o,p)=>p([[-26,0],[0,26,26,0]],null,ink,5));
    frown.scale.y=-1;
  }

  const rig={root,body,head,arms,legs,eyes,lids,brows,ears,anchors,shadow,tail,kind:k,height:360,pose,point};
  function point(name){
    if(!Object.hasOwn(anchors,name))throw Error('Unknown animal anchor '+name);
    const {x,y}=parent.worldToLocal(anchors[name].getWorldPosition(new Vector3()));
    return {x,y};
  }
  function pose(a,t,beat,u=0,lip,stride=0){
    const action=a.action??'idle',mood=a.mood??'smile',view=a.view??actor.view??'front';
    const profile=view==='profile',turn=profile?1:view==='threeQuarter'?.55:0;
    const dir=a.flip||a.facing===-1?-1:1,scale=a.scale??1;
    const x=mix(a.x,a.toX??a.x,u),y=mix(a.y,a.toY??a.y,u);
    root.position.set(x,y,0);root.scale.set(dir*scale,scale,1);
    const running=action==='run',moving=running||action==='walk';
    const flying=action==='fly'||action==='hover',swim=action==='swim';
    const sing=action==='sing',dance=action==='dance',listen=action==='listen';
    const wave=sin(beat*PI),pulse=(1-cos(beat*PI*2))/2;
    const effort=unit(a.effort??(action==='sleep'?1:pulse));
    const strength=name=>action===name?effort:0;
    const eat=strength('eat'),sleep=strength('sleep'),paw=strength('paw');
    const crow=strength('crow'),roar=strength('roar'),yawn=strength('yawn');
    const call=Math.max(crow,roar,yawn);
    const vocal=unit(a.vocal??(sing?pulse:0));
    const breathing=sin(2.8*t+(actor.delay??0));
    const step=beat*(running?2:1);
    const lift=action==='hop'?74*pulse:flying?10*sin(t*5):moving?(running?16:8)*Math.abs(sin(step*PI)):0;
    shadow.visible=a.shadow??!(flying||swim||bee);
    shadow.scale.x=288-lift*.95;
    body.position.set(0,-ground-lift+2*breathing+(swim?24+5*wave:0),0);
    body.rotation.z=dance?.15*wave:moving?.08*sin(step*PI):flying?.07*wave:sleep*.08+eat*.13-.09*call;
    tail.rotation.z=cat?.22*sin(t*3-.38):swim?.13*wave:.06*breathing;
    const hx=turn*(duck?69:rooster?55:35)+40*eat+27*paw+54*sleep;
    const hy=ground-high+eat*88+paw*28+sleep*118-call*(rooster?56:29);
    head.position.set(hx,hy,0);
    head.rotation.z=(a.tilt??0)+.44*eat+.25*paw+.43*sleep-call*(turn*.42+.08)
      +(listen?.22:0)+(a.lookY??0)*.07*turn+.022*breathing;
    neck.rotation.z=Math.atan2(hx,-hy-20);
    neck.scale.y=Math.hypot(hx,hy+20)/102;
    const sleeping=sleep>.45||mood==='sleep';
    const blink=(t+(actor.delay??0))%3.67>3.51;
    const facingIndex=profile?2:turn?1:0;
    faces.forEach((f,i)=>f.visible=i===facingIndex);
    const size=r/120;
    for(let i=0;i<2;i++){
      const s=i*2-1,leg=legs[i],shin=shins[i],{arm,elbow}=arms[i];
      leg.visible=!(bee||swim||flying||sleep>.75);
      const swing=(Math.floor(step)%2===0)===(i===1), fraction=step-Math.floor(step);
      const back=swing?MathUtils.smoothstep(fraction,0,1)-.5:.5-fraction;
      const strideWidth=stride?MathUtils.clamp(stride/(dir*scale*(running?2:1)),-145,145):running?97:61;
      const footLift=moving?(swing?31*Math.abs(sin(step*PI)):0):Math.max(0,lift);
      const dx=moving?back*strideWidth:0;
      leg.position.set(s*(rooster?30:40)+dx,-footLift,0);
      shin.rotation.z=-Math.atan2(dx,96);
      shin.scale.y=Math.hypot(dx,96)/96;
      arm.position.x=s*rx*(.73-.21*turn)+(i===1?19*paw:0);
      arm.rotation.z=-s*(.45+(dance?.16*wave:0)+.78*(call+vocal*.32));
      elbow.rotation.z=s*.19;
      if(winged){
        const flutter=bee?sin(t*49):sin(t*17);
        arm.scale.y=flying||swim||turn?1:.84;
        if(bee||flying)arm.rotation.z=-s*(2.05+.69*flutter);
        else if(swim||turn>0){
          arm.rotation.z=1.48+.16*wave-.63*call;
          arm.position.x=14;
        }
        arm.visible=bee||flying||!turn||i===0;
      }else{
        arm.rotation.z+=moving?.52*cos(step*PI):dance?-s*.8:0;
        arm.rotation.z+=eat*(-1.26-s*.28)-sleep*.66;
      }

      ears[i].visible=bee||!(profile&&i===1);
      ears[i].position.x=bee?(s*.48-turn*.1)*r:(s*.69-turn*.24)*r;
      ears[i].rotation.z=s*.07+.07*sin(3.3*t+i)+sleep*.12;
      const socket=eyes[i].parent;
      const far=i===1&&turn>0;
      socket.visible=!(profile&&far);
      socket.position.set((s*(.42-.09*turn)+turn*.61)*r,-r*(dino||pig||beak?.145:.09),0);
      socket.scale.set(size*(far?.8:1),size,1);
      const closed=sleeping||blink||mood==='joy'||(mood==='wink'&&!i)||yawn>.8;
      eyes[i].visible=!closed;lids[i].visible=closed;
      lids[i].scale.y=sleeping?-1:1;
      const gazeX=a.lookX??(dir*turn*.68),gazeY=a.lookY??Math.max(paw,eat);
      eyes[i].position.set(10*dir*MathUtils.clamp(gazeX,-1,1),10*MathUtils.clamp(gazeY,-1,1),0);
      eyes[i].scale.y=mood==='surprise'?1.17:mood==='determined'?.79:1-.44*sleep;
      brows[i].visible=!sleeping;
      brows[i].position.y=mood==='surprise'||(!i&&mood==='curious')?-51:-39;
      brows[i].rotation.z=mood==='worried'?s*.47:mood==='determined'?-s*.45:0;
    }
    if(paw>0&&!winged){
      const target=a.target??[x+155*scale*dir,y-65*scale];
      const xy=Array.isArray(target)?target:[target.x,target.y];
      if(xy.length!==2||!xy.every(Number.isFinite))throw Error('paw target expects [x,y] or {x,y}');
      reachHand(rig,'right',xy,{weight:paw,bend:-1});
    }
    const mx=r*(beak?1:.78)*turn,my=r*(beak?.23:pig?.39:dino?.34:bee?.19:.25);
    muzzle.position.set(mx,my,0);
    muzzle.scale.set((profile?.79:1)*(rooster?.9:1),rooster?.9:1,1);
    const shape=lip??a.mouth??(lipSync?'rest':({surprise:'o',worried:'frown',joy:'wide',curious:'o',sleep:'rest'})[mood]);
    const opening=({o:.56,wide:.89,open:.67,rest:0,smile:0,frown:0})[shape];
    const open=lipSync ? opening : sleeping?0:Math.max(call,eat*.56,opening??vocal*.84);
    jaw.visible=open>.05;
    jaw.scale.set(beak?1:shape==='o'?.49:.64+open*.43,beak?.24+.76*open:Math.max(.05,open),1);
    smile.visible=!jaw.visible&&(beak||shape!=='frown'&&(lipSync||shape!=='rest'&&!sleeping));
    frown.visible=!jaw.visible&&shape==='frown';
    anchors.mouth.position.y=open*30;
  }
  return rig;
}
