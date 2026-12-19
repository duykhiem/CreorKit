import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {Group} from 'three';
import {painter} from '../web/kids/paint.js';
import {performances} from '../web/kids/director.js';
import {stageProps} from '../web/kids/props.js';

test('story state, time and trajectory control prop visibility and placement on seek',()=>{
  const tl={director:true,paths:{pass:[[0,400,500],[1,800,390],[2,1200,500]]},
    props:[{kind:'bell',path:'pass',visibleIf:{ring:true},scale:.8,start:.25,end:2,hideAfter:1.6}]};
  const root=new Group();
  const sample=stageProps(root,painter(createCanvas),tl,performances(tl));
  const node=root.children[0];
  const at=(t,ring=true)=>{sample(t,{ring});return node.visible;};
  assert.equal(at(1.6),false);
  assert.equal(at(1),true);
  assert.deepEqual(node.position.toArray(),[800,390,0]);
  assert.equal(node.scale.x,.8);
  assert.equal(at(1,false),false);
  assert.equal(at(.2),false);
  assert.equal(at(.25),true);
});

test('each built-in draws a nonempty texture, custom items are delegated to scene.js',()=>{
  const objects='ball yarn cake flower door star bell kite leaf note seed gift custom'.split(' ');
  const places='garden pond grove station house meadow custom'.split(' ');
  const tl={director:{},world:{anchors:{yard:[111,690]}},paths:{p:[[0,50,50]]},
    props:objects.map(kind=>({kind,path:'p'})),locations:places.map(kind=>({kind,anchor:'yard'}))};
  const root=new Group();
  stageProps(root,painter(createCanvas),tl,performances(tl))(0,{});
  assert.equal(root.children.length,18);
  assert.equal(root.children[0].position.x,111);
  for(const node of root.children){
    const data=node.children[0].material.map.image.data;
    assert.ok(data.some((v,i)=>i%4===3&&v===255));
  }
});
