import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {checkProject} from '../preflight.mjs';

test('kid_mv refuses conflicting project markers before preview or render',t=>{
  for(const file of ['script.json','creorkit.json']){
    const {tl,dir}=fixture(t);
    writeFileSync(join(dir,file),JSON.stringify({engine:'explainer_3d'}));
    for(const mode of ['still','video'])
      assert.throws(()=>checkProject(tl,dir,mode),/engine conflict/);
  }
});

function fixture(t, director=true){
  const dir=mkdtempSync(join(tmpdir(),'creorkit-review-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const song={music:{lipSync:true},director,safetyReview:director};
  const tl={mode:'kid_mv',safetyReview:director,reviewInputs:{},lipSyncReport:{policy:'sources'}};
  const put=(file,data)=>{
    const bytes=JSON.stringify(data);
    writeFileSync(join(dir,file),bytes);
    tl.reviewInputs[file]=createHash('sha256').update(bytes).digest('hex');
  };
  put('song.json',song);
  if(director){
    tl.direction={draft:false};
    tl.directorReview=[];
    put('direction.json',tl.direction);
  }
  return {tl,dir};
}

test('still previews allow drafts, video blocks drafts and unresolved vetoes',t=>{
  const {tl,dir}=fixture(t);
  checkProject(tl,dir,'video');
  tl.direction.draft=true;
  checkProject(tl,dir,'still');
  assert.throws(()=>checkProject(tl,dir,'video'),/draft/);
  tl.direction.draft=false;
  tl.directorReview.push({severity:'error',code:'safety-veto'});
  assert.throws(()=>checkProject(tl,dir,'video'),/director-review/);
});
for(const name of ['song.json','direction.json']){
  test('block previously reviewed video after editing '+name,t=>{
    const {tl,dir}=fixture(t);
    writeFileSync(join(dir,name),'{}');
    assert.throws(()=>checkProject(tl,dir,'video'),/Rebuild/);
  });
}
test('source-based track checks song even without Director',t=>{
  const {tl,dir}=fixture(t,false);
  checkProject(tl,dir,'video');
  writeFileSync(join(dir,'song.json'),'{}');
  assert.throws(()=>checkProject(tl,dir,'video'),/Rebuild/);
});
test('pre-upgrade kids_mv timeline remains readable, 3D rejected',t=>{
  const {dir}=fixture(t,false);
  writeFileSync(join(dir,'song.json'),'{}');
  checkProject({mode:'kids_mv'},dir,'video');
  assert.throws(()=>checkProject({mode:'explainer_3d'},dir,'video'),/kid_mv/);
});
