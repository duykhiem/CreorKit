import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {Group} from 'three';
import {animalKinds,celAnimal,painter,performances,storyAt,trajectory,stage} from '../web/kids/index.js';

test('three face angles and open-mouth exposures preserve the drawing when seeking',()=>{
  for(const kind of animalKinds){
    const a=celAnimal(new Group(),painter(createCanvas),10,{kind});
    const draw=(view,mouth,facing=1)=>{
      a.pose({x:400,y:600,view,mouth,facing},.4,2);
      const cards=a.body.children.filter(n=>n.isMesh&&n.visible);
      assert.equal(cards.length,1);
      return cards[0].material.map;
    };
    const poses=new Set();
    for(const view of ['front','threeQuarter','profile']){
      const neutral=draw(view,'rest'),point=a.point('head');
      poses.add(neutral);
      assert.notEqual(draw(view,'wide'),neutral);
      assert.deepEqual(a.point('head'),point);
      assert.equal(draw(view,'rest',-1),neutral);
      assert.equal(a.point('head').x,800-point.x);
    }
    assert.equal(poses.size,3);
  }
});

test('family colours reach open eyes and noses, including when cels share a painter',()=>{
  const art=painter(createCanvas);
  for(const kind of ['cat','mouse']){
    const draw=colors=>{
      const a=celAnimal(new Group(),art,10,{kind,...colors});
      a.pose({x:0,y:0,view:'front',mouth:'rest'},.4,2);
      return a.body.children.find(n=>n.isMesh&&n.visible).material.map;
    };
    const base=draw({});
    const palette={iris:'#1166cc',nose:'#ff5588'};
    const image=draw(palette);
    assert.ok(!Buffer.from(base.image.data).equals(Buffer.from(image.image.data)));
    assert.ok(Buffer.from(image.image.data).equals(Buffer.from(draw(palette).image.data)));
    const pixels=image.image.data;
    for(const rgb of [[17,102,204],[255,85,136]]){
      assert.ok(pixels.some((v,i)=>i%4===0&&v===rgb[0]&&pixels[i+1]===rgb[1]&&pixels[i+2]===rgb[2]),
                kind+' should render '+rgb);
    }
  }
});

test('motion interpolates between exposures at the full project frame rate',()=>{
  const a=trajectory([[0,10,400,.5],[1,310,450,.6],[2,590,470,.6]]);
  const x=t=>a(t)[0];
  assert.equal(new Set(Array.from({length:120},(_,i)=>x(i/60))).size,120);
  assert.ok(Math.abs(x(1.001)-2*x(1)+x(.999))<.001);
  assert.deepEqual(a(3),[590,470,.6]);
  assert.throws(()=>trajectory([[1,2,3],[1,2,4]]));
  assert.throws(()=>trajectory([[0,2,3],[1,2,4,.6]]));
});
test('song cues persist across cuts, changes in state survive reverse seek',()=>{
  const TL={w:1600,h:900,duration:4,beats:[0,1,2,3],cast:{p:{kind:'cat'},q:{kind:'bee'}},
    shots:[{start:0,actors:{}},{start:2,actors:{}}],
    story:{events:[{id:'tap',actor:'p',action:'paw',start:1,end:2,enter:0,exit:3,contact:1.8}],
           states:[{at:0,values:{count:0}},{at:1.8,values:{count:1}}]},
    paths:{toy:[[0,510,600],[3,990,600]]},
    performances:[{event:'tap',path:[[0,400,650,.8]],aim:'toy'},
                  {actor:'q',start:1.5,path:[[0,0,300],[4,1340,420]],pose:{action:'hover'}}]};
  const a=stage({TL,canvas:createCanvas});
  assert.equal(a.update(1.8).live.get('p').a.effort,1);
  assert.equal(a.update(2.1).live.size,2);
  assert.equal(a.update(3).story.values.count,1);
  assert.equal(a.update(1).story.values.count,0);
  assert.equal(storyAt(TL.story,1.85).primary[0].actor,'p');
  assert.throws(()=>performances({...TL,performances:TL.performances.concat(TL.performances)}),/Overlapping/);
  assert.throws(()=>performances({...TL,performances:[{event:'other'}]}),/Unknown/);
});
