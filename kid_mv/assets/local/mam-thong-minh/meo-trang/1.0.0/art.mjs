const {sin,cos,PI,exp}=Math, tau=PI*2
const sat=x=>Math.min(1,Math.max(0,x)), S=(a,b,t)=>{let u=sat((t-a)/(b-a));return u*u*(3-2*u)}
const win=(t,a,b,c,d)=>S(a,b,t)-S(c,d,t), bell=(t,w=.24)=>exp(-(t*t)/(w*w))
const place=(g,x,y,r=0,k=1)=>{g.position.set(x,y,0);g.rotation.z=r;g.scale.set(k,k,1);return g}
export function make({art,brushes,group,cast}){
 const TL={cast}
 const ink='#5a3443',cream='#fff7db',white='#fffdf5',coral='#f55460',sea='#136284'
 const pic=(g,z,x,y,w,h,draw,d=1.5,key=null)=>art(g,z,x,y,w,h,c=>draw(brushes(c,ink,3.6),c),d,key)
 const piece=(g,z,x,y,w,h,draw,d,key)=>{let n=group(g);pic(n,z,x,y,w,h,draw,d,key);return n}
 function star({path:p},x,y,r,f='#fff193',line=null,n=5){
    let pts=[];for(let i=0;i<2*n;++i){let a=i*PI/n,k=r*(i%2?.5:1);pts.push([x+k*sin(a),y-k*cos(a)])}p([...pts,[]],f,line,3)
 }
 function flower(b,x,y,r,f=white){
    for(let i=0;i<5;i++)b.oval(x+cos(i*tau/5)*r*.62,y+sin(i*tau/5)*r*.62,r*.47,r*.47,f)
    b.oval(x,y,r*.39,r*.39,'#ffbf38')
 }
 function critter(parent,z,type){
   let g=group(parent),bird=type==='pip',baby=type==='kit',tab=type==='orange',bunny=type==='bunny',bear=type==='bear',pup=type==='pup',mom=type==='mom'
   const look=TL.cast[type]??{}
   let fur=look.fur??(bird?'#52d8eb':tab?'#ee8653':white)
   let shade=bird?'#27add4':tab?'#fb8840':'#f2dce0',nose=look.nose??(bear?'#473344':'#ff8393')
   let collar=bird?'#ffd943':mom?'#b270df':(tab||baby)?coral:'#48bfa6'
   let tail=piece(g,z,-187,-115,203,166,({path:p,oval:o})=>{
     p([[0,2],[-70,36,-121,19,-145,-60]],null,ink,49)
     p([[0,2],[-70,36,-121,19,-145,-60]],null,fur,41)
     p([[-133,-31],[-142,-46,-145,-60]],null,(mom||baby)?fur:cream,41)
     if(tab)p([[-112,0],[-99,-17]],null,shade,14)
   })
   tail.visible=tab||mom||baby
   pic(g,z+1,-138,-224,276,244,({oval:o,path:p,gradient})=>{
     o(0,-99,90,99,gradient(-161,-6,fur,shade),ink,0,4.5)
     o(1,-83,64,76,tab?cream:white)
     for(let j of [-1,1]){
       o(j*59,-17,35,20,bird?'#ffb446':tab?cream:fur,ink,-.06*j)
       if(!bird)for(let k of [-1,1])p([[j*59+9*k,1],[j*59+8*k,-7]],null,'#ad706a',2)
     }
     p([[-66,-166],[0,-131,68,-166],[60,-128,0,-114],[-53,-125,-66,-166],[]],collar,ink)
     o(0,-115,16,16,'#ffc639',ink);o(-4,-120,5,5,'#fff7bb')
   })
   const paws=[-1,1].map(j=>{
     let n=piece(g,z+3,-44,-45,100,162,({oval:o,path:p})=>{
       if(bird){
         p([[-21,-10],[-54,14,-23,91,23,107],[37,111,31,91],[55,88,39,65],[56,66,41,39],[15,-19,-21,-10],[]],'#29b8de',ink)
         p([[-17,23],[-13,46,5,56]],null,'#97edf4',8)
       }else{
         p([[-28,-3],[-45,31,-24,89,0,91],[31,94,37,36,27,-2],[23,-29,-23,-29,-28,-3],[]],fur,ink)
         o(0,61,28,28,tab?cream:fur)
         for(let k of [-1,1])p([[k*9,85],[k*10,78]],null,'#ad706a',2.5)
       }
     });return n
   })
   if(!bird)pic(g,z+3.5,-90,-140,180,90,({path:p,oval:o})=>{
     p([[-64,-113],[0,-125,64,-113],[60,-87,0,-86],[-56,-89,-64,-113],[]],collar,ink,3)
     o(0,-75,14,14,'#ffcb3c',ink,0,3);o(-5,-80,5,4,white);o(0,-70,3,4,ink)
   })
   const head=group(g)
   pic(head,z+4,-198,-244,396,366,(b,c)=>{
     let {oval:o,path:p,gradient}=b
     for(let j of [-1,1]){
       c.save();c.scale(j,1)
       if(bunny||bear||pup){
         let x=pup?129:84,y=bunny?-127:pup?5:-77,w=bunny?39:pup?37:49,h=bunny?105:pup?97:48
         o(x,y,w,h,pup?'#bc785e':fur,ink,pup?-.16:.23,4.5)
         if(!pup)o(x,y,w*.65,h*.8,'#ffa8ae',null,.23)
       }else if(!bird){
         p([[45,-80],[62,-105,104,-153,119,-142],[136,-132,143,-50,126,-17],[]],fur,ink,4.5)
         p([[68,-81],[103,-125,112,-121],[121,-111,120,-42],[]],'#ff9182',null)
       }
       c.restore()
     }
     if(bird){
       p([[-14,-79],[-68,-126,-46,-144],[-29,-153,-7,-121],[-4,-157,19,-147],[40,-137,26,-81],[]],shade,ink)
     }
     p([[-136,6],[-136,-64,-73,-105,0,-105],[79,-105,136,-54,136,6],[136,74,78,106,0,106],[-79,106,-136,72,-136,6],[]],gradient(-55,106,fur,shade),ink,4.5)
     o(0,1,132,97,fur)
     if(mom||baby){
       // The same two little tufts on the forehead, a smaller curl on the kitten.
       p([[-33,-96],[-16,-97,-9,-110,0,-117],[4,-112,4,-105,4,-102],[15,-106,24,-106,30,-104],[28,-99,24,-95,20,-93]],fur,ink,3.9)
       o(-2,-92,23,11,fur)
     }
     if(tab)for(let j=-1;j<=1;j++)o(j*32,-77+Math.abs(j)*2,9,j?18:25,'#e67436',null,j*.23)
     if(bird){
       p([[-122,28],[-103,-76,-34,-68,0,-24],[43,-76,111,-60,124,23],[110,126,-106,117,-122,28],[]],white,null)
       p([[-92,-78],[-116,-96,-121,-117,-95,-131],[-69,-149,-28,-143,-22,-127],[-13,-115,-20,-90,-32,-80],[]],white,ink)
       p([[-99,-94],[-72,-101,-23,-107],[-18,-87],[-93,-73],[]],'#4970c2',ink)
       star(b,-62,-94,10)
     }
     for(let j of [-1,1]){
       if(tab)for(let k=0;k<2;k++)o(j*115,17+k*22,14,5,'#e67436',null,j*.1)
       if(!bird)for(let k=0;k<2;k++)p([[j*94,42+12*k],[j*150,36+25*k]],null,ink,2.9)
       o(j*83,34,21,12,'#ff8e92');o(j*88,32,6,3,'#ffceba')
     }
     if(mom||pup||bunny){
       if(pup)flower(b,84,-77,44,coral)
       else{
        for(let j of [-1,1])o(82+j*24,-82+j*8,27,22,collar,ink,j*.45)
        o(82,-81,14,14,'#ffd253',ink);o(77,-85,4,4,white)
       }
     }
     if(!bird){
       o(0,56,55,34,tab?cream:'#fff3ea')
       p([[-14,28],[-13,19,14,19,14,28],[11,39,1,41,0,41],[-5,40,-14,34,-14,28],[]],nose,ink,3.4)
       o(-4,26,5,2.4,'#ffded6')
     }
   },1.85)
   const eyes=[],brows=[]
   for(let j of [-1,1]){
      let iris=piece(head,z+5,-35,-33,70,66,({oval:o,path:p})=>{
        let blue=!!look.iris||bear||pup
        if(mom)for(let k=0;k<2;k++)p([[j*(16+k*3),-12+k*6],[j*(23+k*2),-12+k*6,j*(27+k*3),-21+k*7]],null,ink,4)
        o(0,0,22,28,'#432c40')
        o(0,4,18,22,blue?(look.iris??'#249ded'):bunny?'#b06b37':'#934562')
        o(-1,-4,15,18,blue?'#244073':'#37253b')
        o(-7,-10,9.5,9.5,'#ffffff');o(8,11,5,5,white)
        p([[-5,21],[0,23,6,20]],null,blue?'#a9fbff':'#ffada0',3)
      },2)
      let shut=piece(head,z+5,-26,-18,52,36,({path:p})=>p([[-20,4],[0,-17,20,4]],null,ink,7))
      eyes.push({iris,shut,j})
      brows.push(piece(head,z+5,-22,-13,44,26,({path:p})=>p([[-16,3],[0,-8,16,3]],null,ink,5)))
   }
   let lips={}
   for(let key of ['rest','open','wide','o','sad']){
     let speak=!['rest','sad'].includes(key),round=key==='o',wide=key==='wide'
     lips[key]=piece(head,z+6,-55,-14,110,88,({oval:o,path:p})=>{
       if(bird){
          let h=speak?wide?25:round?30:19:6,w=round?21:wide?44:37
          p([[-w,6],[0,h*2+16,w,6],[]],'#ffae37',ink)
          if(speak)o(0,10,w*.83,h*.66,'#813243',ink)
          p([[-w,5],[0,-29,w,5],[0,13,-w,5],[]],'#ffae31',ink)
       }else if(!speak)p(key==='rest'?[[-22,6],[-13,17,0,5],[13,17,22,6]]:[[-16,11],[0,-2,16,11]],null,ink,4.7)
       else if(round){o(0,19,13,16,'#7e2c42',ink);o(0,27,8,5,'#ff9290')}
       else{
         let w=wide?32:23,h=wide?32:39
         p([[-w,3],[0,10,w,3],[w-2,h+12,-w+2,h+12,-w,3],[]],'#85263e',ink,4)
         o(0,h-9,w*.55,7,'#ff8288')
       }
     },2)
   }
   return (t,x,y,k,lean,aim,up,mood,lip,gesture,phase=0)=>{
     let w=t*3.04+phase,blink=(t+phase)%3.29
     let shut=mood==='sleep'||mood==='laugh',squint=win(blink,.5,.56,.61,.68)
     place(g,x,y,lean*.25,k)
     place(head,aim*7,-213+sin(w)*3+up*3,lean+.038*sin(w),baby?1.045:mom?.965:1)
     place(tail,-50,-51,.26*sin(w+1)-.18)
     for(let [i,{j,iris,shut:lid}] of eyes.entries()){
        let d=shut||squint>.88
        iris.visible=!d;lid.visible=d
        place(iris,j*55+aim*9,5+up*7,0,baby?1.09:1);iris.scale.y*=Math.max(.15,1-squint)
        place(lid,j*55+aim*6,6+up*4);lid.scale.y=mood==='sleep'?-1:1
        place(brows[i],j*56+aim*7,(bird?-34:-40)+up*3,mood==='sad'?j*.48:-j*.12)
        let rot=bird?1.22+.86*sin(t*15+phase):gesture[i]
        place(paws[i],j*67,-112+sin(w)*2,-j*rot);paws[i].scale.x=j
     }
     for(let [name,m] of Object.entries(lips)){
        m.visible=name===(lip==='rest'&&mood==='sad'&&!bird?'sad':lip)
        place(m,aim*5,bird?39:42)
     }
   }
 }

 return critter
}
