import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewMouth} from '../review_mouth.mjs';

test('a sung syllable must match its own confirmed performer and word',()=>{
  const entry={line:2,word:3,source:'character_song',emitter:'cat',origin:'mouth',
               visible:true,status:'confirmed'};
  const tl={lipSyncReport:{policy:'sources'},voiceEvents:[entry],
            vocalEvents:[{actor:'cat',source:entry.source,line:2,word:3,start:1,end:2,voiceIndex:0}]};
  const stage={cast:new Map([['cat',{root:{visible:true},lip:'o'}]]),lipAt:()=> 'o'};
  const issues=[];
  const check=()=>reviewMouth(tl,stage,1.5,code=>issues.push(code));
  check();
  assert.deepEqual(issues,[]);
  for(const change of [{word:2},{source:'song'},{emitter:'bird'},{visible:false},{status:'pending'}]){
    tl.voiceEvents=[{...entry,...change}];
    check();
    assert.deepEqual(issues.splice(0),['mouth-without-source']);
  }
});

test('a visible call can coexist with a song but never gives listeners the same mouth',()=>{
  const source={source:'animal_call',emitter:'duck',origin:'mouth',status:'confirmed',
                visible:true,start:.2,end:.6};
  const tl={lipSyncReport:{policy:'sources'},direction:{voiceEvents:[source]},
            vocalEvents:[{actor:'duck',source:'animal_call',start:.2,end:.6,voiceIndex:0}]};
  const role=lip=>({root:{visible:true},lip});
  const stage={cast:new Map([['duck',role('o')],['pup',role('rest')]]),
               lipAt:id=>id==='duck'?'o':'rest'};
  function check(t) {
    const issues=[];
    reviewMouth(tl,stage,t,(issue,{actor})=>issues.push([issue,actor]));
    return issues;
  }
  assert.deepEqual(check(.2),[]);
  assert.deepEqual(check(.6),[['mouth-without-source','duck']]);
  stage.cast.get('pup').lip='wide';
  assert.deepEqual(check(.27),[['mouth-without-source','pup']]);
  stage.cast.get('pup').lip='rest';
  for(const change of [{source:'song'},{emitter:'pup'},{origin:'wings'},{visible:false},{status:'pending'}]){
    tl.direction.voiceEvents=[{...source,...change}];
    assert.deepEqual(check(.4),[['mouth-without-source','duck']]);
  }
  tl.direction.voiceEvents=[source];
  stage.cast.get('duck').lip='wide';
  assert.deepEqual(check(.3),[['mouth-source-mismatch','duck']]);
  tl.lipSyncReport.policy='legacy';
  assert.deepEqual(check(.3),[]);
});
