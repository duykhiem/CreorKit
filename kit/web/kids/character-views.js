// An angle is a drawing plus a socket layout, never a horizontal squash of a portrait.
export const views=['front','threeQuarter','profile'];
export function validateCharacter(actor,id='character'){
  for(const [field,options] of Object.entries({
    view:views,
    outfit:['plain','stripes','overalls'],
    accessory:['none','bow','glasses','cap'],
    hairstyle:actor.kind==='child'?['buns','bob','short']:[],
  })){
    if(actor[field]!==undefined&&!options.includes(actor[field])){
      throw Error(id+'.'+field+' invalid for '+actor.kind+' ('+options.join(', ')+')');
    }
  }
}

// The local positive X axis points toward the nose. Mirror the whole rig for left.
const layouts={
  front:{eyes:[-61,61],eyeScale:[1,1],nose:0,cheeks:[-92,92],ears:[-82,82],
    childEars:[-138,138],buns:[-122,122],shoulders:[-55,55],stance:37},
  threeQuarter:{eyes:[-18,101],eyeScale:[1,.78],nose:58,cheeks:[-62,119],ears:[-94,69],
    childEars:[-111,127],buns:[-138,87],shoulders:[-42,51],stance:29},
  profile:{eyes:[74,0],eyeScale:[1,0],nose:135,cheeks:[39],ears:[-75,-8],
    childEars:[-50,0],buns:[-125],shoulders:[-13,17],stance:17}
};

export function drawViews(head,paint,actor,{fur,ink,hair,cream,dark,coat}){
  const kid=actor.kind==='child', bunny=actor.kind==='rabbit', fox=actor.kind==='fox';
  const style=actor.hairstyle??'buns', accent=actor.accent??'#ef825f';
  const variants={};
  for(const view of views){
    const profile=view==='profile', front=view==='front', socket=layouts[view];
    const nose=profile&&!kid?153:socket.nose;
    const layers=[];
    // The back of the hair sits behind the ear, with the fringe on the face.
    if(kid&&style!=='short') layers.push(paint(head,2,-211,-188,422,300,({oval,path})=>{
      if(style==='bob'){
        path([[-151,74],[-119,14,-179,-108,-28,-133],[109,-142,132,-65,137,13],
          [137,54,151,74],[89,111,-116,109,-151,74]],hair,ink);
      }else for(const x of socket.buns){
        oval(x,-111,58,56,hair,ink);
        oval(x*.95,-78,44,14,accent,ink,Math.sign(x)*.65);
        path([[x+12,-148],[x+34,-140,x+33,-120]],null,'#885256',6);
      }
    }));
    layers.push(paint(head,7,-179,-163,366,280,({oval,path,gradient})=>{
      const color=gradient(-120,91,fur,kid?fur:bunny?'#ffdfbb':'#ffb460');
      if(front){
        path([[-139,-17],[-134,-89,-81,-124,1,-124],[84,-124,136,-73,139,-15],
          [173,68,86,98,0,98],[-88,98,-169,57,-139,-17],[]],color,ink);
      }else if(profile){
        path([[-140,-19],[-137,-169,110,-168,128,-12],
          kid?[130,1,165,20,133,27]:[130,4,139,13,154,18],
          [kid?133:164,70,110,99,47,97],[-85,94,-146,79,-140,-19],[]],color,ink);
      }else{
        path([[-143,-12],[-136,-92,-78,-133,18,-125],[106,-121,135,-61,134,-3],
          [167,49,109,101,37,98],[-73,101,-150,80,-143,-12]],color,ink);
      }
      if(kid){
        if(profile){
          path([[-130,43],[-191,-150,29,-208,115,-83],[87,-85,62,-111],
            [70,-93,82,-82],[37,-85,16,-111],[9,-47,-34,-30],
            [-47,13,-91,48],[-110,21,-117,6],[]],hair,ink);
        }else if(style==='short'){
          path([[-138,2],[-161,-110,-74,-143,-4,-130],[21,-152,57,-148,59,-136],
            [55,-130],[139,-103,139,9],[103,-22,94,-76],
            [78,-70,48,-74],[60,-86],[24,-63,-18,-69],[-10,-83],
            [-53,-57,-97,-72],[-103,-35,-138,2]],hair,ink);
        }else{
          path([[-139,7],[-173,-193,172,-195,141,8],[113,-5,113,-64],
            [68,-63,front?18:59,-100],[front?18:58,-85,front?31:69,-73],
            [-5,-75,-45,-95],[-66,-68,-110,-56],[-112,-12,-139,7]],hair,ink);
        }
        path([[-87,-104],[-55,-127,-21,-125]],null,'#ffffff35',10);
        if(style==='buns'&&!profile) for(let j=0;j<2;j++) path([[76+j*16,-101],[93+j*13,-85]],null,'#ffcf61',8);
      }else if(fox){
        if(profile) path([[-130,26],[-18,-20,42,52,150,20],[165,66,107,95,47,94],[-38,94,-101,78,-130,26]],cream,null);
        else if(front) path([[-141,0],[-70,-24,-42,30,0,30],[45,30,62,-19,140,1],
          [159,66,75,95,0,95],[-76,95,-156,57,-141,0]],cream,null);
        else path([[-137,5],[-32,-11,13,30,58,30],[98,17,118,3,132,1],
          [161,51,104,96,37,95],[-73,98,-128,63,-137,5]],cream,null);
        for(const x of [-20,0,20]) oval(x+socket.nose*.46,-90,5,11,cream,null,x*.024);
      }else{
        const x=socket.nose*.42;
        path([[x-38,-109],[x-32,-141,x+5,-139,x+10,-118],[x+29,-135,x+46,-114,x+37,-100]],fur,ink);
      }
      for(const x of socket.cheeks) {
        oval(x,37,x>108?14:27,14,'#fa8b7eaa',null,-Math.sign(x)*.15);
        for(let j=-1;j<=1;j++) oval(x+j*8,37,2.2,2.4,'#fff4d3');
      }
      if(kid&&!profile) path([[nose-6,21],[nose+1,14,nose+7,21]],null,'#b76754',3);
      if(!kid) oval(nose,23,11,7,bunny?'#c7656e':dark);
    }));
    if(actor.accessory==='glasses') layers.push(paint(head,17,-150,-55,310,113,({oval,path})=>{
      const [a,b]=socket.eyes;
      for(const [i,x] of socket.eyes.entries()){
        const w=socket.eyeScale[i];
        if(w) oval(x,0,41*w,40,'#91e4ff15',ink,0,5);
      }
      path([[a-41,-7],[profile?-48:-133,-14]],null,ink,6);
      if(!profile) path([[a+41,-4],[socket.nose,-18,b-41*socket.eyeScale[1],-4]],null,ink,5);
    }));
    if(actor.accessory==='bow') layers.push(paint(head,17,-154,-172,155,97,({oval,path})=>{
      path([[-86,-117],[-163,-183,-165,-59,-86,-117]],accent,ink);
      path([[-86,-117],[-22,-208,4,-86,-86,-117]],accent,ink);
      oval(-86,-117,14,15,'#ffd36e',ink);
    }));
    if(actor.accessory==='cap') layers.push(paint(head,17,-168,-194,380,155,({oval,path})=>{
      path([[-139,-71],[-123,-200,99,-218,132,-79],[-9,-90,-139,-71]],coat,ink);
      const x=socket.nose*.53;
      path([[-14,-169],[x+8,-161,x+9,-81]],null,'#ffffff88',4);
      oval(-13,-171,12,8,accent,ink);
      oval(x,-79,125,15,accent,ink,-.03);
    }));
    // Leave room for the widest vowel inside the taper of the cheek.
    variants[view]={layers,socket,mouthX:profile?(kid?96:113):nose};
  }
  return function select(view) {
    if(!views.includes(view)) throw Error('Invalid view: '+view);
    for(const key of views) for(const layer of variants[key].layers) layer.visible=key===view;
    return variants[view];
  };
}
