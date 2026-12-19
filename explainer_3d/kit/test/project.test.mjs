import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {readTimeline} from '../project.mjs';

test('3D accepts model previews and rejects markers from other engines', t => {
  for (const file of ['song.json','creorkit.json','timeline.json']) {
    const dir = mkdtempSync(join(tmpdir(),'creorkit-3d-'));
    t.after(() => rmSync(dir,{recursive:true,force:true}));
    const put = (name,value) => writeFileSync(join(dir,name), JSON.stringify(value));
    put('timeline.json',{fps:30});
    assert.equal(readTimeline(dir).fps,30);
    put('creorkit.json',{engine:'explainer_3d'});
    assert.equal(readTimeline(dir).fps,30);
    put(file,{mode:'kid_mv',engine:'kid_mv'});
    assert.throws(() => readTimeline(dir),/engine conflict/);
  }
});
