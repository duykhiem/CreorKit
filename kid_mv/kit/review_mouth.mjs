// The positive QA check asks whether designated speakers open their mouths.
// Check the inverse too, independently of scene overrides and stale cues.
const open=new Set(['wide','open','o']);
const oral=new Set(['character_song','dialogue','animal_call','vocal_effort']);

export function reviewMouth(tl,stage,t,warn) {
  if(tl.lipSyncReport?.policy!=='sources') return;
  for(const [actor,rig] of stage.cast) {
    const actual=rig.root.visible ? rig.lip : undefined;
    const expected=stage.lipAt?.(actor,t);
    if(!open.has(actual)&&!open.has(expected)) continue;
    const note=tl.vocalEvents.find(n=>n.actor===actor&&n.start<=t&&t<n.end);
    const sources=[...(tl.voiceEvents??[]),...(tl.direction?.voiceEvents??[])];
    const entry=sources[note?.voiceIndex];
    const matches=entry && entry.emitter===actor && entry.status==='confirmed' &&
      entry.visible===true && entry.origin==='mouth' && oral.has(entry.source) &&
      entry.source===note.source && (entry.line!=null
        ? entry.line===note.line && (entry.word==null || entry.word===note.word)
        : entry.start<=t && t<entry.end);
    if(!matches) warn('mouth-without-source',{actor,actual,expected});
    else if(rig.root.visible && actual!==expected)
      warn('mouth-source-mismatch',{actor,actual,expected});
  }
}
