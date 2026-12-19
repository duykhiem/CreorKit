// Reusable scenery and story objects. Draw once, sample the same path as the gaze track.
import {brushes,group} from './paint.js';

function drawProp(c,{kind,color}){
  const ink='#703f50',pink=color??'#ff7685',gold=color??'#ffce44';
  const {oval,path,rect}=brushes(c,ink,3.7);
  switch(kind){
    case 'ball':
      oval(0,0,40,40,pink,ink);
      path([[-38,-12],[-16,-35,37,-21,40,3],[30,28,-30,35,-38,-12]],'#fff2b4',ink,2);
      path([[-37,-12],[-4,0,26,-9,39,3]],null,'#58c7c6',8);
      break;
    case 'cake':
      rect(-35,-8,70,39,'#ffbf75');
      path([[-35,-8],[-35,31],[35,31],[35,-8]],null);
      rect(-33,14,66,6,pink);
      path([[-35,-10],[0,-37,35,-10],[40,14,13,2],[4,16,-11,3],[-40,13,-35,-10]],'#fff8da');
      oval(0,-23,11,11,pink,ink);
      break;
    case 'door':
      path([[-32,43],[-32,-14],[-31,-55,31,-55,32,-14],[32,43],[]],color??'#52bdd2');
      oval(17,10,6,6,'#ffdb49',ink);
      break;
    case 'bell':
      oval(0,-30,8,11,gold,ink);
      oval(0,27,10,11,'#ff8b44',ink);
      path([[-35,25],[-14,10,-35,-25,0,-25],[35,-25,14,10,35,25],[]],gold);
      path([[-31,17],[31,17]],null,'#ff8c42',5);
      break;
    case 'star':
      path([...Array.from({length:10},(_,i)=>{
        const a=i*Math.PI/5, r=i%2?24:44;
        return [r*Math.sin(a),-r*Math.cos(a)];
      }),[]],gold);
      for(const x of [-9,9]) oval(x,0,3,5,ink);
      path([[-4,9],[0,14,4,9]]);
      break;
    case 'yarn':
      oval(0,-3,37,37,pink,ink);
      for(let i=0;i<3;i++){
        path([[-34+i*6,8+i*7],[-27,-21+i*7,16+i*6,-31+i*7]],null,ink,2.5);
        path([[4+i*9,31-i*3],[9+i*9,9,-12+i*9,-7-i*4]],null,ink,2.5);
      }
      path([[0,34],[17,43,30,24,45,40]],null,ink,4);
      break;
    case 'flower':
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;
        oval(22*Math.cos(a),22*Math.sin(a),18,14,pink,ink,a);
      }
      oval(0,0,16,16,'#ffe574',ink);
      break;
    case 'leaf':
    case 'seed':
      path([[-29,24],[-42,-16,-9,-31,32,-32],[34,8,14,37,-29,24]],color??'#9dd953');
      path([[-35,33],[15,-15]],null,'#437952');
      if(kind==='seed') oval(-16,23,21,15,'#f4bd66',ink,-.25);
      break;
    case 'kite':
      path([[0,22],[17,26,2,47,34,42]]);
      path([[0,-43],[36,-14],[0,32],[-36,-14],[]],gold);
      path([[0,-43],[0,32],[36,-14],[]],pink);
      path([[-36,-14],[36,-14]]);
      break;
    case 'note':
      path([[-15,17],[-15,-37],[28,-44],[28,8],[22,8],[22,-26],[-9,-21],[-9,17],[]],pink);
      for(const x of [-26,15]) oval(x,x<0?22:13,16,11,pink,ink,-.35);
      break;
    case 'gift':
      path([[-32,-15],[-32,34],[32,34],[32,-15],[]],pink);
      for(const x of [-12,12]) oval(x,-24,16,8,'#ffe369',ink,x/23);
      path([[-37,-19],[37,-19],[37,-5],[-37,-5],[]],pink);
      rect(-6,-17,12,49,'#ffe369');
      break;
    default: throw Error('Unknown prop '+kind);
  }
  if(['ball','yarn','bell'].includes(kind))oval(-14,-18,9,4,'#ffffffaa',null,-.66);
}

function landmark(c,{kind,color}){
  const {oval,path,rect}=brushes(c,'#93665b',4);
  if(kind==='pond'){
    oval(0,-10,470,94,'#c5edd5');
    oval(0,-9,445,80,color??'#74d4e7','#f0ffff');
    for(const x of [-340,-263,309]){
      oval(x,3,44,12,'#62b592');
      oval(x,-4,16,9,'#ffb6c5');
    }
    for(let i=0;i<5;i++)oval(i*100-236,42-8*(i%3),34,3,'#c2f5fa');
  }else if(kind==='house'||kind==='station'){
    c.translate(-284,-74);
    rect(-118,-160,236,160,'#fff0bd');
    path([[-160,-150],[0,-277],[160,-150],[]],color??'#f68b77');
    for(const x of [-82,82]){
      rect(x-22,-103,44,56,'#97ddec');
      rect(x-26,-52,52,9,'#db8a62');
    }
    path([[-33,0],[-33,-75],[-33,-124,33,-124,33,-75],[33,0],[]],'#69bbb9');
    if(kind==='station'){
      oval(0,-185,38,38,'#fff7e0','#895358');
      path([[0,-210],[0,-185],[21,-175]],null,'#895358',6);
    }else oval(19,-33,5,5,'#ffe185');
  }else if(kind==='grove'){
    for(const x of [-337,290,375]){
      rect(x-16,-297,32,217,'#cd905e');
      oval(x,-284,104,125,x===290?'#63b791':color??'#99d778');
      for(const y of [-335,-245])oval(x+34,y,18,20,'#ff9873');
    }
  }else if(kind==='garden'||kind==='meadow'){
    for(const x of [-386,-335,-294,252,326,374]){
      const y=-3-Math.abs(x)%23;
      path([[x,y],[x-7,y-28,x+8,y-57]],null,'#63b167',6);
      oval(x-9,y-26,16,8,'#66b86e',null,.48);
      c.save(); c.translate(x+8,y-57);
      const size=kind==='garden' ? .58 : .37;
      c.scale(size,size);
      drawProp(c,{kind:'flower',color:color??(x%2?'#ffa6b4':'#fff5ca')});
      c.restore();
    }
  }else throw Error('Unknown landmark '+kind);
}

export function stageProps(root,art,tl,director){
  if(tl.director==null||tl.director===false)return ()=>{};
  const tracks=[];
  function mount(row,back){
    if(row.kind==='custom')return;
    const node=group(root), anchor=back?tl.world.anchors[row.anchor]:null;
    const sample=back?()=>anchor:director.paths.get(row.path);
    if(!sample||(back&&!anchor))throw Error('Missing placement for '+row.id);
    const key=JSON.stringify(['director',back,row.kind,row.color]);
    if(back)art(node,-40,-485,-485,970,590,c=>landmark(c,row),1,key);
    else art(node,600,-52,-52,104,104,c=>drawProp(c,row),3,key);
    tracks.push({node,row,sample,conditions:Object.entries(row.visibleIf??{})});
  }
  for(const row of tl.locations??[])mount(row,true);
  for(const row of tl.props??[])mount(row,false);
  return (t,values)=>{
    for(const {node,row,sample,conditions} of tracks){
      node.visible=t>=(row.start??0)&&t<(row.end??Infinity)&&t<(row.hideAfter??Infinity)
        &&conditions.every(([k,v])=>values[k]===v);
      if(!node.visible)continue;
      const [x,y,scale=1]=sample(t);
      node.position.set(x,y,0);
      node.scale.setScalar((row.scale??1)*scale);
    }
  };
}
