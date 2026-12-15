// Visual study, generic front loader. One unit = 1 m. Origin is the drum axis.
export function build({THREE:T,K,M,TL}){
  const root=new T.Group(),pi=Math.PI,tau=2*pi;
  const put=(p,m,x=0,y=0,z=0)=>{p.add(m);m.position.set(x,y,z);return m};
  const group=(p,...pos)=>put(p,new T.Group(),...pos);
  const shell=group(root),tub=group(root),rotor=group(root),cover=group(root);
  const white='#f1f2ed',steel='#b0c3ce',ink='#222f40',gasket='#394658',amber='#e9853c';
  const metal={finish:'metal',outline:.56}, soft={finish:'rubber',outline:.75}, gloss={finish:'enamel',outline:.92};
  function box(p,x,y,z,w,h,d,r,color,opts=gloss){
    const m=M.rbox(-w/2,w/2,-h/2,h/2,-d/2,d/2,r,color,opts);
    return put(p,m,x,y,z)
  }
  function arc(p,a,b,z,d,c,o=metal){return put(p,M.shellArc(a,b,d,c,o),0,0,z)}
  function disk(p,x,y,z,r,d,c,o=metal){return put(p,K.part(new T.CylinderGeometry(r,r,d,96).rotateX(pi/2),c,o),x,y,z)}
  function bead(p,r,z,rad,c,o=metal){return put(p,K.part(new T.TorusGeometry(r,rad,12,128),c,o),0,0,z)}
  // Seamless studio cove, contact and feet.
  root.add(M.surface((u,v)=>{
    const a=Math.min(1,v*3)*pi/2;
    return [(u-.5)*9,-.414+.72*(1-Math.cos(a))+Math.max(0,v-1/3)*5,-.45-.72*Math.sin(a)]
  },'#a4bbc0',{finish:'matte',rows:42}));
  box(root,0,-.427,1.275,8,.026,3.45,.001,'#c3d2cf',{outline:0,finish:'matte'});
  put(root,M.contactShadow(.62,.57,{strength:.59,soft:.18,r:.06}),0,-.412,0);
  for(const x of [-.244,.244])for(const z of [-.225,.225]){
    root.add(M.span([x,-.414,z],[x,-.364,z],.032,ink,soft));
    put(root,M.contactShadow(.077,.077,{r:.035,soft:.045}),x,-.411,z);
  }
  box(root,0,-.365,0,.598,.036,.559,.009,'#8594a4');
  box(root,0,.015,-.271,.591,.747,.014,.004,'#a7bac5');
  box(root,0,.402,0,.612,.03,.583,.008,white);
  for(const s of [-1,1]){
    box(shell,s*.293,.014,0,.014,.743,.543,.004,white);
    for(let j=-1;j<2;j++)
      box(shell,s*.300,.014,j*.127,.004,.578,.076,.002,'#d7dee0',{outline:.34});
    box(root,s*.283,.355,0,.027,.057,.537,.004,steel,metal);
    for(const z of [-.184,.152]){
      const a=[s*.263,.341,z], b=[s*.187,.179,z];
      box(root,s*.264,.338,z,.046,.028,.053,.004,ink);
      box(root,s*.187,.178,z,.043,.035,.046,.008,gasket);
      const spring=M.helix(a,b,.013,10);
      root.add(M.wire([a,...spring,b],.0031,steel,{finish:'metal',outline:.44}));
      const f=[s*.24,-.345,z],g=[s*.166,-.185,z],h=[s*.202,-.263,z];
      root.add(M.span(f,h,.018,ink,soft),M.span(h,g,.009,steel,metal));
      for(const p of [f,g])disk(root,...p,.021,.043,gasket,soft);
    }
  }
  // Real opening in the front panel, profiled seal and layered glass door.
  const front=M.rrect(.599,.633,.012),hole=new T.Path();
  hole.absarc(0,.037,.218,0,tau,true);front.holes.push(hole);
  put(shell,M.extrude(front,.016,white,gloss,.002),0,-.037,.271);
  box(shell,0,-.326,.289,.575,.002,.001,.0003,'#9ba8b3',{outline:0});
  disk(shell,.198,-.267,.291,.041,.004,'#c1ccd3');
  disk(shell,.198,-.267,.294,.039,.004,white,gloss);
  arc(shell,.232,.179,.283,.028,ink,soft);bead(shell,.224,.31,.009,steel);
  arc(shell,.217,.168,.308,.022,'#233340',gloss);bead(shell,.173,.329,.007,'#899eaa');
  const glass=disk(shell,0,0,.324,.17,.005,'#9dbdce',{alpha:.14,finish:'glass',outline:0});
  box(shell,.206,0,.331,.023,.088,.011,.005,'#536372',metal);
  // Fascia, drawer, printed cycles, knurled selector, lit LCD.
  box(root,0,.334,.264,.60,.104,.062,.008,white);
  box(root,-.19,.334,.296,.202,.084,.009,.004,'#84909c');
  box(root,-.19,.334,.3,.2,.081,.008,.003,white);
  box(root,-.19,.319,.306,.134,.012,.006,.003,ink,soft);
  if(TL.channel)put(root,K.nameplate(TL.channel,.16,{ink:'#273344',alpha:.95,maxHeight:.025}),-.19,.351,.305);
  disk(root,-.011,.334,.296,.042,.012,ink,soft);
  disk(root,-.011,.334,.307,.037,.021,steel);
  disk(root,-.011,.334,.32,.033,.005,'#394958',gloss);
  box(root,-.011,.358,.324,.003,.012,.002,.0005,'#67e3e3');
  for(let j=-5;j<=5;j++){
    const a=j*.416;
    const dash=box(root,-.011+Math.sin(a)*.047,.334+Math.cos(a)*.047,.296,.0016,.005,.001,.0002,ink,{outline:0});
    dash.rotation.z=-a
  }
  box(root,.169,.334,.296,.241,.083,.01,.004,'#18232f',soft);
  put(root,M.sticker(.226,3.3,(c,w,h)=>{
    c.fillStyle='#99e9f3';c.font='600 126px "Be Vietnam Pro"';c.fillText('0:38',328,151);
    c.font='600 46px "Be Vietnam Pro"';c.fillText('40°',12,107);c.fillText('800',173,107);
    for(let i=0;i<6;i++){c.fillStyle=i<3?'#86eddf':'#6b8291';c.fillRect(12+i*123,222,106,7)}
    c.strokeStyle='#94e2e2';c.lineWidth=8;c.beginPath();c.arc(910,139,54,0,tau);c.stroke();
    c.fillStyle='#cdeaea';c.beginPath();c.moveTo(895,114);c.lineTo(895,163);c.lineTo(935,139);c.fill();
  },1024),.169,.334,.302);
  // Stationary outer tub. Upper/right sector lifts away, leaving actual end faces.
  const start=pi*.55,sweep=pi*1.17;
  arc(tub,.251,.236,-.205,.411,'#a6bac7',{...gloss,start,sweep});
  arc(cover,.251,.236,-.205,.411,'#a6bac7',{...gloss,start:start+sweep,sweep:tau-sweep});
  disk(tub,0,0,-.216,.25,.022,gasket);
  for(let j=0;j<7;j++)arc(tub,.259,.25,-.204+.066*j,.008,'#c8d3dc',{...gloss,start,sweep});
  arc(tub,.235,.179,.208,.028,gasket,soft);bead(tub,.216,.236,.013,ink,soft);
  bead(tub,.193,.238,.009,'#718193',soft);bead(tub,.18,.238,.006,gasket,soft);
  for(let j=0;j<14;j++){
    const u=start+.08+j*(sweep-.16)/13;
    put(tub,M.screw(.006),.244*Math.cos(u),.244*Math.sin(u),.206)
  }
  // Steel basket with actual apertures and pressed ribs. Y local cylinder turned onto Z.
  const wall=K.part(new T.CylinderGeometry(.218,.218,.37,128,1,true),steel,
    {finish:'metal',holes:[92,.015,.188]});wall.rotation.x=pi/2;rotor.add(wall);
  for(let j=0;j<5;j++)bead(rotor,.218,-.18+.09*j,.003,'#d4e2e7');
  disk(rotor,0,0,-.185,.218,.009,'#859aa6');
  for(let j=0;j<3;j++){
    const b=group(rotor);b.rotation.z=tau*j/3;
    box(b,0,.2,0,.054,.029,.312,.014,'#e2e8e8',gloss);
    box(b,0,.099,-.176,.037,.166,.016,.008,steel,metal);
    for(let i=-5;i<=5;i++)box(b,0,.185,.024*i,.023,.002,.004,.001,ink,{outline:0});
  }
  disk(rotor,0,0,-.163,.046,.024,steel);bead(rotor,.072,-.175,.003,steel);
  arc(rotor,.219,.179,.185,.013,steel);bead(rotor,.18,.198,.005,steel);
  // Folded cloth sheets with rolled hems, gathered edges and contrasting stitching.
  function cloth(x,y,z,w,h,angle,tone,seed){
    const roll=group(rotor,x,y,z);roll.rotation.z=angle;
    function point(u,v){
      const a=5*pi*u+1.4*Math.sin(4*v+seed)+seed;
      return [(u-.5)*w*(.92+.1*Math.cos(8*v+seed)),(v-.5)*h+.012*Math.cos(7*u+seed)+.005*Math.sin(16*u-4*v),
        .019*Math.sin(a)+.012*Math.cos(9*v-4*u)+.005*Math.sin(27*u+9*v)+.012*Math.sin(pi*v)]
    }
    roll.add(M.surface(point,tone,{finish:'fabric',rows:34,cols:64}));
    for(const v of [0,1,.91]){
      const pts=Array.from({length:48},(_,i)=>point(i/47,v));
      roll.add(M.wire(pts,v===.91?.0012:.0025,v===.91?'#faead6':tone,{outline:0,finish:'fabric'}))
    }
  }
  cloth(-.062,-.057,.033,.157,.135,.9,'#ed8046',3);
  cloth(.05,-.064,.052,.17,.127,-.46,'#4077b6',1);
  cloth(-.062,-.134,.094,.131,.096,-.46,'#f4c86b',5);
  cloth(.049,-.14,.119,.138,.098,.31,'#e6e5da',2);
  // Sump, service cap and outlet, all unions meet their fittings.
  root.add(M.pipe([[0,-.244,0],[0,-.307,0],[.169,-.307,0],[.169,-.307,.137]],.021,ink,soft,.034));
  root.add(M.pipe([[.194,-.307,.123],[.264,-.307,.123],[.264,-.307,-.249],[.264,.352,-.249]],.012,'#7995a3',soft,.033));
  disk(root,.169,-.305,.142,.041,.122,'#377b87',gloss);
  disk(root,.169,-.305,.214,.036,.031,ink,soft);
  box(root,.169,-.305,.235,.048,.014,.015,.004,steel);
  for(let j=0;j<8;j++)disk(root,.169,-.305,.093+.013*j,.042,.003,'#5e9da1');
  for(let j=0;j<6;j++)root.add(M.span([.03+j*.015,-.307,0],[.034+j*.015,-.307,0],.023,'#778499',metal));
  for(let i=0;i<2;i++)root.add(M.wire([[.22,.316,.238],[.252,.292,.12],[.273,.266,-.163],[.274,.198,-.224],[.274,-.24,-.22],[.25,-.287,-.13],[.169,-.295,.082]].map(([x,y,z])=>[x+.007*i,y,z]),.003,i?amber:'#25699b',{outline:.32}));
  const open=M.explode([[cover,[.17,.14,0]],[shell,[.038,0,.12]]]);
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  function update(t){
    const cut=ease((t-2)/1.4)*(1-ease((t-12)/1.4));
    open(cut);M.fade(shell,1-cut);M.fade(cover,1-cut);
    K.setAlpha(glass,.14*(1-cut));
    rotor.rotation.z=.22*Math.sin(t*1.6);
    return {cut}
  }
  function camera(t){
    if(t>=8 && t<12)return {eye:[.23,.11,.965],target:[0,-.03,.055],fov:39};
    if(t>=3.4 && t<8)return {eye:[1.29,.53,1.43],target:[0,.00,0],fov:49};
    return {eye:[.79,.44,1.82],target:[0,.01,0],fov:47};
  }
  return {root,camera,update,background:'#a4bbc0'}
}
