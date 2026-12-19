// Hand-drawn poses in stage units. Expose a whole drawing for several frames.
// A pose owns its contour, palette and contact points. No limb IK or puppet seams.
import {Vector3,MathUtils} from 'three';
import {stepForPose,drawForepaw,forepawPose,drawStandingBody,stance as feet,standingShape} from './standing.js';
import {group,brushes} from './paint.js';
const {clamp,lerp}=MathUtils;
const cocoa='#473132',vanilla='#fff4d9',watermelon='#f27b63';
function illustrator(c,style){
  const {oval:o,path:p,gradient}=brushes(c,cocoa,2.7);
  const {blink,happy,open,down,look,face}=style;
  const stroke=(points,color=cocoa,w=3)=>p(points,null,color,w);
  const shape=(points,color,outline=null,w=2.7)=>p([...points,[]],color,outline,w);
  function eye(x,y,r=10,shut=blink||happy){
    if(shut){
      const h=happy?-r:r*.87;
      stroke([[x-r,y],[x-r*.45,y+h,x+r*.58,y+h,x+r,y]],cocoa,4);
    }else{
      x+=look*r*.38;y+=down*r*.49;
      o(x,y,r*.8,r*1.14,cocoa);
      if(style.iris){
        o(x,y+r*.13,r*.66,r*.88,style.iris);
        o(x,y-r*.12,r*.46,r*.63,cocoa);
      }
      o(x+r*.23,y-r*.51,r*.26,r*.29,'#fffbee');
    }
  }
  function blush(x,y,scale=1){
    o(x,y,18*scale,10*scale,'#fa7a6588');
    for(let i=-1;i<=1;i++)stroke([[x+(i*7-2)*scale,y+3*scale],[x+(i*7+2)*scale,y-3*scale]],'#ffdcc385',1.8*scale);
  }
  function grin(x,y,r=18,amount=open){
    if(amount){
      const h=r*(amount===2?1.75:.95);
      shape([[x-r,y],[x-r*.57,y+3,x+r*.65,y+1,x+r,y-3],[x+r*.78,y+h,x-r*.67,y+h,x-r,y]],'#773635',cocoa);
      c.save();c.clip();o(x,y+h*.8,r*.93,h*.42,'#ff9384');c.restore();
    }else stroke([[x-r,y],[x-r*.35,y+r*.66,x+r*.6,y+r*.4,x+r,y-3]],cocoa,3.3);
  }
  function spots(x,y,color){
    o(x-12,y-4,6,11,color,null,-.32);o(x,y-13,5,8,color);o(x+12,y,5,10,color,null,.46);
  }
  return {o,p,gradient,stroke,shape,eye,blush,grin,spots};
}

function drawCel(c,s,lipSync){
 const {o,gradient,stroke,shape,eye,blush,grin,spots}=illustrator(c,s);
 const {kind:k,open,eff,wing,step,sleep,face,happy}=s;
 const high=eff/3,front=face===0,side=face===2;
 const base={head:[0,-235],paw:[120,-55],mouth:[90,-210],crown:[0,-352],leftFoot:[-50,0],rightFoot:[50,0]};
 function head(x,y,mx,my){base.head=[x,y];base.mouth=[x+mx,y+my];}
 function standing(fur,ink,eyeY,top,bottom,mouthX,mouthY){
   const share=s.share,{chin,headSize}=standingShape(share),scale=headSize/(bottom-top);
   const [left,right]=feet(step);
   drawStandingBody(c,{fur,ink,share},step);
   base.leftFoot=left;base.rightFoot=right;
   base.chin=[0,chin];base.crown=[0,-400];
   for(const d of [-1,1]){
     const {x,y,rotation,contact}=forepawPose(chin,d,high,s.tuck,.19*step);
     c.save();c.translate(x,y);c.rotate(rotation);c.scale(d,1);
     drawForepaw(c,{fur,ink});
     c.restore();
     if(d===1)base.paw=contact;
   }
   // Tilt the face around the collar without tipping the supporting foot.
   const angle=s.nod,cos=Math.cos(angle),sin=Math.sin(angle);
   const socket=(x,y)=>[scale*(cos*x-sin*(y-bottom)),chin+scale*(sin*x+cos*(y-bottom))];
   base.head=socket(0,eyeY);base.mouth=socket(mouthX,mouthY);base.crown=socket(0,top);
   c.translate(0,chin);c.rotate(angle);c.scale(scale,scale);c.translate(0,-bottom);
 }
 const leg=(x,y,h,dx,col,foot)=>{
    stroke([[x,y],[x+dx*.25,y+h*.5],[x+dx,y+h]],col,8);
    for(let a of [-1,0,1])stroke([[x+dx,y+h],[x+dx+17+a*7,y+h+4+a*5]],foot,5);
 };
 if(k==='duck'){
   const far='#d17c29',sun=s.fur??'#ffc646',b='#bf7029';
   if(!s.swim)for(let i of [-1,1]){
     const x=i*50+step*i*27;
     leg(i*46,-70,56,step*i*27,'#de752e','#e87b2e');
     o(x+7,-12,32,10,'#f18d33',null,-.14);
   }
   const y=s.swim?20:-13;
   c.translate(0,y);
   // Neck, back, cheek and breast share one continuous silhouette.
   shape([[-193,-183],[-168,-177,-111,-149,-52,-176],[-97,-272,-55,-339,42,-338],[39,-352,19,-354,16,-357],[47,-362,68,-352,74,-335],[81,-346,95,-349,104,-346],[98,-343,97,-337,97,-329],[175,-302,175,-207,123,-168],[155,-151,163,-129,152,-86],[139,-24,48,-10,-47,-25],[-137,-38,-143,-93,-193,-125],[-174,-127,-158,-125,-143,-122],[-166,-140,-183,-163,-193,-183]],sun,b);
   shape([[-51,-166],[22,-134,54,-124,123,-167],[172,-120,151,-51,76,-34],[9,-18,-104,-51,-51,-166]],'#fff1bc');
   const x=front?82:side?117:108;
   const bill=front?24:side?121:61;
   head(45,-240+y,bill+30-45,40);
   if(!side)eye(x-74,-249,10);
   eye(x,-249,10);blush(side?x-22:x-86,-223,.81);if(front)blush(x+10,-223,.81);
   c.save();c.translate(bill-x,0);
   if(open)shape([[x-11,-210],[x+56,-221],[x+62,-165,x+1,-174,x-11,-210]],'#903939',b);
   shape([[x-18,-219],[x+7,-249,x+20,-220,x+58,-224],[x+88,-211,x+22,-184,x-18,-211]],'#ff913b',b);
   o(x+16,-221,3,2,b);
   stroke([[x-18,-210],[x+13,-199,x+51,-212]],'#934530',3);
   c.restore();
   shape([[-124,-146],[-65,-141,-7,-203,21,-135],[34,-99,-75,-64,-130,-112],[-114,-111,-109,-115,-106,-119],[-119,-126,-128,-135,-124,-146]],'#f2a639',far);
   for(let j=0;j<3;j++)stroke([[-88+j*25,-124-j*6],[-74+j*25,-122-j*6,-67+j*25,-132-j*6]],'#ffe095',5);
 }else if(k==='bird'){
   const a=s.fur??'#43aaba',deep='#366879',cap='#256985';
   if(!s.fly)for(let i of [-1,1])leg(i*40,-77,62,i*step*20,'#c27135','#a25d37');
   const y=s.fly?27:0;
   c.translate(0,y);
   const flap=wing*86;
   if(s.fly)shape([[15,-197],[87,-195,140,-214-flap,173,-235-flap],[192,-146-flap,103,-95,58,-94]],deep,cap);
   shape([[-94,-183],[-196,-207],[-177,-167],[-211,-155],[-107,-109]],deep,cap);
   shape([[-124,-144],[-125,-176,-73,-192,-65,-217],[-59,-260,-25,-303,32,-309],[6,-326,18,-327,42,-325],[74,-322,83,-307,93,-294],[155,-262,153,-141,92,-84],[34,-26,-107,-39,-124,-144]],a,deep);
   shape([[-87,-94],[-51,-160,0,-126,25,-181],[65,-242,117,-213,130,-192],[141,-55,-15,-16,-87,-94]],vanilla);
   const ex=side?99:front?70:89,x=side?113:front?20:48;
   head(36,-224+y,x+15-36,24);
   eye(ex,-237,11);if(!side)eye(ex-69,-237,11);
   blush(side?73:ex-78,-213,.72);if(front)blush(ex+7,-213,.72);
   shape([[x-6,-209],[x+28,-210],[x+14,-192+10*open]],open?'#963632':'#ffb13e','#b75e36');
   shape([[x-9,-211],[x+7,-234,x+31,-218,x+41,-208],[x,-205]],'#ffb347','#b75e36');
   c.save();c.translate(-48,-156);c.rotate(s.fly?.82*wing:-.42);
   shape([[27,3],[6,-67,-85,-45,-143,-72],[-134,-39,-124,-21,-112,-11],[-114,1,-83,30,-60,33],[-20,47,22,31,27,3]],a,deep,3.5);
   stroke([[-101,-31],[-72,-6,-56,-8]],vanilla,6);stroke([[-81,1],[-56,19,-39,13]],vanilla,5);c.restore();
 }else if(k==='cat'){
   const fur=s.fur??'#e88745',orange='#b65434',pale='#ffdf9c',brown='#904332';
   const crouch=high*28,stretch=high*61;
   const hx=36+high*39,hy=-218+crouch;
   head(hx,hy,side?88:35,49);base.paw=[103+stretch,-42-14*high];
   // The mitten, shoulder and back are a single drawing in the reach pose.
   const tail=[[s.share?-52:-100,-60],[-189,-50,-202,-126,-183,-185],[-167,-237,-198,-256,-219,-229]];
   stroke(tail,brown,48);stroke(tail,fur,43);stroke([[-188,-147],[-186,-171,-179,-189]],orange,43);
   stroke([[-190,-239],[-201,-250,-219,-229]],vanilla,42);
   if(s.share)standing(fur,brown,0,-135,94,front?0:side?75:36,42);
   else{
     o(-89,-16,41,15,vanilla,brown);o(42+step*17,-15,30,15,vanilla,brown);
     shape([[-129,-30],[-153,-69,-119,-163,-49,-186],[25,-206,87,-185,85,-120],[93,-64,80,-47,45,-30],[6,-17,-96,-9,-129,-30]],fur,brown);
     o(-69,-65,55,47,fur);o(-11,-76,43,48,pale);
     for(let i=0;i<2;i++)stroke([[-111+18*i,-111-i*12],[-99+18*i,-100-i*12,-85+18*i,-101-i*12]],orange,8);
     const foot=step*27;
     const stance=[[-35,-87],[-40,-54,-40+foot,-48,-38+foot,-16],[-27+foot,5,27+foot,3,13+foot,-19],[4+foot,-37,6+foot,-53,10,-75]];
     shape(stance,fur);stroke(stance,brown,2.6);o(-12,-82,19,11,fur,null,.21);
     o(-13+foot,-16,20,11,vanilla);
     const reach=[[63,-127],[91,-119,85+stretch,-80,105+stretch,-61],[120+stretch,-33,89+stretch,-18,66+stretch,-37],[46+stretch*.42,-54,36,-69,28,-81]];
     shape(reach,fur);stroke(reach,brown,2.6);
     o(87+stretch,-48,19,14,vanilla,null,.42);
     c.translate(hx,hy);c.rotate(.04+high*.14);
   }
   shape([[-119,-25],[-128,-89,-110,-139,-98,-135],[-74,-128,-58,-115,-40,-93],[4,-104,27,-98,53,-92],[89,-129,116,-142,120,-125],[133,-91,127,-53,123,-23],[148,58,66,97,-8,94],[-87,93,-149,49,-119,-25]],fur,brown);
   shape([[-108,-49],[-112,-116,-99,-111],[-84,-108,-65,-83]],'#ffb59c');
   shape([[78,-78],[106,-119,110,-109],[116,-93,111,-56]],'#ffb59c');
   for(let i=-1;i<=1;i++)shape([[i*29-10,-94+Math.abs(i)*4],[i*29-5,-28+Math.abs(i)*-16,i*29+10,-94+Math.abs(i)*4]],orange);
   const m=front?0:side?75:36;
   shape([[m-64,72],[m-55,36,m-14,37,m-9,6],[m+3,-18,m+14,20,m+31,28],[Math.min(123,m+77),56,Math.min(m+52,106),68,m+15,82],[m-19,95,m-66,91,m-64,72]],vanilla);
   if(!side)eye(m-46,1,13);eye(side?52:m+45,1,13);
   blush(m-69,27,.94);if(!side)blush(m+59,26,.83);
   shape([[m-12,28],[m,24,m+13,28],[m+2,47,m-12,28]],s.nose??'#743738',s.nose?cocoa:null,1.6);
   if(open)grin(m,42,13);
   else stroke([[m-21,43],[m-11,54,m,38],[m+10,53,m+22,42]],cocoa,3.1);
   for(let d of [-1,1])for(let j=0;j<2;j++){
     if(side&&d>0)continue;const u=d<0?(side?-19:-81):97;
     stroke([[u,23+j*12],[u+d*48,13+j*26]],brown,2.6);
   }
 }else if(k==='pig'){
   const pink=s.fur??'#ffb5aa',deep='#c56665',rouge='#f28283';
   const sit=sleep||s.eat,dx=s.eat?high*54:0;
   const x=sleep?45:12+dx,y=sleep?-117:-200+(s.eat?high*101:-high*18);
   head(x,y,front?0:44,66);
   stroke([[-92,-77],[-195,-39,-195,-146,-156,-119],[-138,-103,-181,-88,-194,-111],[-208,-124,-193,-139]],deep,6);
   o(-31,-98,128,90,pink,deep);
   if(!sleep){
     o(-70,-41,44,29,pink);
     o(-62,-16,23,15,'#aa5553');
     o(20,-16,23,15,'#aa5553');
   }
   c.translate(x,y);c.rotate(sleep?-.19:s.eat?high*.17:-high*.07);
   for(let i of [-1,1]){
     c.save();c.scale(i,1);
     shape([[71,-80],[89,-125,140,-129,157,-80],[143,-84,128,-60,122,-51]],rouge,deep);
     c.restore()
   }
   shape([[-145,12],[-148,-66,-88,-109,-11,-112],[67,-119,134,-73,145,5],[163,85,90,112,0,113],[-100,113,-145,82,-145,12]],pink,deep);
   const m=front?0:side?65:32;
   for(let i of [-1,1]){
     const xx=m+i*66;
     if(side&&i===1)continue;
     if(sleep||s.yawn&&high>.45)stroke([[xx-17,-11],[xx,-1,xx+17,-11]],cocoa,4);
     else eye(xx,-14,10);
     blush(m+i*83,18,1.03)
   }
   o(m,9,48,30,rouge,deep);for(let i of [-1,1])o(m+17*i,9,7,11,'#a0444d');
   // The pose still controls the snout, head and eyes. Only the jaw follows
   // the vocal track, including a manually assigned phrase during sleep.
   if(lipSync&&(!sleep||open))grin(m,58,20,open);
   else if(!lipSync&&s.yawn&&high>.12)o(m,68,14+high*9,30*high,'#773432');
   else if(!sleep)grin(m,58,20,s.eat?0:open);
   else stroke([[m-5,63],[m+4,66,m+12,61]],cocoa);
   spots(-31,-90,'#ffdac6');
 }else if(k==='mouse'){
   const fur=s.fur??'#e4d8cd',lining='#98675e',ear='#ffb0a5';
   const running=s.run;
   head(27,-189,side?108:65,33);
   const curl=-81+step*9;
   stroke([[-58,-62],[-131,21,-244,-51,-206,curl],[-171,curl-39,-144,curl+17,-178,curl+11]],lining,10);
   stroke([[-58,-62],[-131,21,-244,-51,-206,curl],[-171,curl-39,-144,curl+17,-178,curl+11]],ear,6);
   if(s.share)standing(fur,lining,-196,-335,-108,side?106:front?7:38,-151);
   else{
     for(let j of [-1,1])o(j*(36+step*23),-12,29,12,ear,lining,null,2);
     o(-22,-87,84,81,fur,lining);o(4,-76,44,51,vanilla);
   }
   const h=running?12:0;
   for(let i of [-1,1]){
     const x=side?(i===1?4:-91):i*90;
     o(x,-267+h,68,68,fur,lining);o(x,-267+h,53,53,ear);
   }
   const nose=side?137:front?7:44;
   shape([[-98,-183+h],[-92,-263,16,-295,74,-240],[91,-223,109,-207,side?150:113,-182],[side?149:113,-143,87,-108,14,-108],[-55,-109,-100,-136,-98,-183+h]],fur,lining);
   const x=nose;
   if(!side)eye(x-(front?44:49),-196,11);
   eye(side?62:x+(front?44:36),-196,11);
   blush(side?35:x-63,-164,.80);
   if(!side)blush(x+(front?63:44),-164,.72);
   o(x,-176,12,9,s.nose??cocoa,s.nose?cocoa:null,0,1.6);grin(x-(side?31:front?0:6),-151,14);
   for(let j of [-1,1]){
     stroke([[-52,-160+j*6],[-137,-159+j*21]],lining,2.6);
     if(!side)stroke([[78,-160+j*6],[149,-168+j*19]],lining,2.6);
   }
   if(!s.share){
     o(-12+step*14,-77,14,23,fur,lining,.8);o(49-step*13,-81,13,22,fur,lining,-.48);
   }
 }else if(k==='rooster'){
   const gold=s.fur??'#f5a43d',rim='#9b4826';
   for(let i of [-1,1])leg(i*33,-92,79,i*step*22,'#d97625','#b4592c');
   for(let j=0;j<3;j++){
     c.save();c.translate(-63,-138);c.scale(.81,.86);c.rotate(j*-.39);
     shape([[0,22],[-74,8,-8,-204,-141,-153],[-179,-132,-176,-74,-148,-59],[-153,-123,-96,-112,-88,-54],[-72,24,-10,24,0,22]],['#175667','#218677','#3aa58f'][j],'#205662');
     stroke([[-31,-20],[-47,-34,-32,-132,-119,-130]],'#8bd0a1',4);c.restore();
   }
   o(-6,-147,123,86,'#267979','#255352',-.13);
   const x=72-high*20,y=-260-high*54;
   head(x,y,front?0:side?81:43,-2);
   shape([[x-66,y-16],[x-78,y+69,-43,-203,-50,-166],[-32,-180,-27,-173,-18,-185],[10,-146,45,-153,92,-113],[98,-127,106,-130,112,-147],[120,-180,x+61,y+56,x+58,y+10]],gold,rim);
   shape([[-124,-159],[-62,-162,-43,-255,10,-203],[51,-159,6,-105,-54,-103],[-67,-119,-91,-105,-124,-159]],'#2da692','#196668');
   for(let j=0;j<3;j++)stroke([[-72+20*j,-148],[-57+22*j,-145,-45+20*j,-157]],'#a6d580',4);
   c.translate(x,y);c.rotate(-high*.34);
   shape([[-57,-33],[-108,-86,-74,-111,-49,-90],[-51,-141,4,-137,5,-96],[49,-133,68,-82,37,-47]],'#ed5450','#a13737');
   o(39,47,24,34,'#e24940','#ae3436',.29);
   o(0,0,69,69,gold,rim);
   const gape=lipSync?open/2:Math.max(high,open/2);
   const bx=front?0:32,shut=s.blink||high>.42||happy;
   if(side){
     shape([[42,7],[99,6],[83,14+28*gape],[43,14]],'#f28723',rim);
     if(gape)shape([[45,7],[95,6],[81,12+24*gape]],'#863236');
     shape([[40,9],[57,-20,91,-14,114,6],[69,5,40,9]],'#ffce56',rim);
     eye(18,-18,10,shut);blush(-9,7,.83);
   }else{
     eye(bx-31,-16,8,shut);eye(bx+(front?31:21),-16,8,shut);
     blush(bx-42,9,.61);if(front)blush(bx+42,9,.61);
     shape([[bx-19,16],[bx+21,16],[bx,28+19*gape]],gape?'#88313a':'#ed912f',rim);
     shape([[bx-21,16],[bx-6,-3,bx+8,-5,bx+25,15]],'#ffce56',rim);
   }
   for(let i=0;i<3;i++)stroke([[-38+i*16,66],[-37+i*15,87]],'#ffe38e',5);
 }else if(k==='bee'){
   const gold=s.fur??'#ffbd32',rim='#824325';
   head(58,-178,58,29);
   c.save();c.translate(-21,-156);c.rotate(wing*.35);
   o(10,-93,41,86,'#bcf2ee','#6498a0',.35);o(-56,-83,48,102,'#e1faff','#6498a0',-.71);
   stroke([[-14,-54],[-91,-150]],'#fff',6);c.restore();
   shape([[-147,-129],[-213,-103],[-150,-88]],cocoa);
   o(-61,-133,115,83,gold,rim,-.23);
   c.save();c.clip();
   for(let j=0;j<2;j++){
     const x=-122+j*72;
     stroke([[x,-233],[x-32,-162,x+11,-56,x+73,-15]],'#623f31',35)
   }
   c.restore();
   for(let j of [-1,1]){
     stroke([[57,-242],[58+j*37,-316,71+j*57,-286]],cocoa,5);
     o(71+j*57,-286,9,9,cocoa);
   }
   o(58,-177,104,99,'#ffdc5f',rim);
   const x=side?128:front?60:85;
   if(!side)eye(x-43,-189,11);
   eye(side?108:x+41,-189,11);blush(x-55,-155,.92);if(!side)blush(x+48,-155,.80);grin(x,-146,15);
   for(let j of [-1,1])o(32+26*j,-73,11,23,cocoa,null,.23+j*.21);
 }else if(k==='dinosaur'){
   const green=s.fur??'#60bea4',rim='#357669';
   const x=35-high*9,y=-230-high*19;head(x,y,89,26);
   for(let i of [-1,1])o(i*(60+step*23),-21,43,20,green,rim);
   for(let j=0;j<6;j++){
     const [a,b,r]=[[-142,-81,19],[-108,-137,24],[-90,-191,29],[-81,-257,34],[-48,-311,31],[10,-333,26]][j];
     o(a,b,r,r,'#ffb048','#d57842')
   }
   shape([[-233,-116],[-142,-69,-127,-135,-92,-175],[-79,-206,-64,-223,5,-227],[80,-217,144,-39,65,-22],[-9,-3,-184,-10,-233,-116]],green,rim);
   shape([[9,-151],[69,-152,107,-46,68,-28],[2,-9,-32,-46,9,-151]],'#ffeca8');
   o(-66,-124,12,16,'#419b82');o(-91,-97,9,9,'#419b82');o(-51,-103,5,6,'#419b82');
   shape([[-41,-139],[-7,-86,27,-166,35,-133],[56,-89,-48,-58,-41,-139]],green,rim);
   c.translate(x,y);c.rotate(-.25*high);
   const nose=front?112:side?173:149;
   shape([[-110,20],[-127,-87,-64,-117,15,-112],[105,-108,88,-39,nose-28,-28],[nose+11,-16,nose+9,62,nose-47,78],[41,94,-99,115,-110,20]],green,rim);
   const m=front?1:side?103:45,wide=lipSync?open/2:Math.max(open/2,high);
   if(!side)eye(m-(front?44:59),-34,11,s.blink||happy||high>.7);
   eye(side?35:m+(front?44:35),-34,11,s.blink||happy||high>.7);blush(side?-4:m-(front?64:72),2,.96);
   if(!side)blush(m+(front?64:54),2,.82);
   o(m+(side?16:front?-12:-4),-3,4,5,rim);o(m+(side?37:front?12:18),-6,4,5,rim);
   if(wide>.1){
     const h=19+54*wide;
     shape([[m-58,16],[m-31,19,m+20,20,m+48,10],[m+33,13+h,m-37,18+h,m-58,16]],'#893b37',cocoa);
     c.save();c.clip();o(m,16+h*.75,52,h*.38,'#ff9485');
     for(let j of [-1,1])shape([[m+j*27-8,15],[m+j*27,31],[m+j*27+8,15]],vanilla);
     c.restore()
   }else grin(m,23,28);
   spots(-14,-82,'#a9e7b5')
 }
 return base;
}

// Fixed-size cache keys avoid a new texture for every sampled second.
export function celAnimal(parent,art,order,actor,{lipSync=false}={}){
 const root=group(parent), body=group(root),poses=new Map();
 const anchors=Object.fromEntries(['head','mouth','paw','crown','leftFoot','rightFoot'].map(k=>[k,group(body)]));
 const shadow=art(root,order-1,-180,-25,360,50,c=>brushes(c).oval(0,0,146,18,'#6335252b'),1);
 const profile=actor.proportions?.posture==='upright'?actor.proportions:null;
 if(profile)anchors.chin=group(body);
 let active;
 function pose(a,t,beat,u=0,lip){
   const action=a.action??'idle',mood=a.mood??'smile',moving=['walk','run'].includes(action);
   const fly=action==='fly'||action==='hover',swim=action==='swim';
   const phase=beat*Math.PI,call=['crow','yawn','roar','eat','paw'].includes(action);
   const cadence=Math.floor((t+(actor.delay??0))*10);
   const dir=a.flip||a.facing===-1?-1:1,scale=a.scale??1;
   root.position.set(lerp(a.x,a.toX??a.x,u),lerp(a.y,a.toY??a.y,u),0);
   root.scale.set(dir*scale,scale,1);
   const step=profile?stepForPose(a,beat):moving?[0,1,0,-1][(cadence%4+4)%4]:0;
   shadow.visible=a.shadow??!(fly||swim||actor.kind==='bee');
   body.position.y=action==='hop'?-68*Math.abs(Math.sin(phase)):moving?-4*(1-Math.cos((t+(actor.delay??0))*Math.PI*10)):
     swim||fly?Math.sin(phase)*6:action==='dance'?-15*Math.abs(Math.sin(phase)):0;
   body.rotation.z=(a.tilt??0)+(action==='dance'?.105*Math.sin(phase):0);
   let nod;
   if(profile){
     if(moving||action==='dance')body.position.y=0;
     nod=0;
     if(!fly&&!swim&&action!=='hop'){
       nod=Math.round(clamp(body.rotation.z,-.24,.24)*16)/16;
       body.rotation.z=0;
     }
   }
   const shape=lip??a.mouth??(lipSync?'rest':undefined);
   const vocal=({smile:0,rest:0,frown:0,o:.5,open:.53,wide:1})[shape]??
     a.vocal??(action==='sing'&&beat%1<.41?1:0);
   const s={
     nod,tuck:profile?Math.round(6*clamp(a.tuck??0,0,1))/6:undefined,
     share:profile?.headShare,kind:actor.kind,fur:actor.fur,iris:actor.iris,nose:actor.nose,
     face:['front','threeQuarter','profile'].indexOf(a.view??actor.view??'threeQuarter'),
     swim,fly,sleep:action==='sleep'||mood==='sleep',eat:action==='eat',yawn:action==='yawn',
     look:Math.round(clamp(dir*(a.lookX??0),-1,1)),down:Math.round(clamp(a.lookY??0,-1,1)),
     blink:((t+(actor.delay??0))%4.55)>4.39||mood==='sleep'||action==='sleep',
     happy:mood==='joy',open:Math.round(clamp(vocal,0,1)*2),
     eff:call?Math.round(3*clamp(a.effort??Math.abs(Math.sin(phase)),0,1)):0,
     wing:fly?[1,0,-1,0][(cadence%4+4)%4]:0,step
   };
   const key=JSON.stringify(s);
   if(!poses.has(key)){
     let points;
     const mesh=art(body,order,-265,-465,530,497,c=>{points=drawCel(c,s,lipSync)},1.4);
     poses.set(key,{mesh,points});
   }
   if(active)active.visible=false;
   const {mesh,points}=poses.get(key);active=mesh;mesh.visible=true;
   for(const [name,[x,y]] of Object.entries(points))anchors[name].position.set(x,y,0);
 }
 function point(name){
   if(!Object.hasOwn(anchors,name))throw Error('Unknown cel anchor '+name);
   const {x,y}=parent.worldToLocal(anchors[name].getWorldPosition(new Vector3()));
   return {x,y};
 }
 return {root,body,head:anchors.head,anchors,shadow,kind:actor.kind,height:profile?400:360,proportions:profile,pose,point};
}
