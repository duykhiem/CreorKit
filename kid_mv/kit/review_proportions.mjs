import {Vector3} from 'three';

// Read posed sockets in the actor's own space, so zoom, camera distance,
// facing and family size cannot hide a collapsed torso or a hovering foot.
export function reviewProportions(tl,stage){
  const summary=Object.create(null),seen=new Set();
  function observe(row,warn){
    for(const [id,rig] of stage.cast){
      if(!row.actors[id])continue;
      const profile=tl.proportions?.[id];
      if(!profile)continue;
      const check=(key,extra={})=>{
        if(seen.has(id+'|'+key))return;
        seen.add(id+'|'+key);
        warn('body-'+key,{actor:id,...extra});
      };
      if(!rig.proportions){
        if(profile.posture==='upright')check('missing-profile');
        continue;
      }
      const anchors=rig.anchors;
      if(!['crown','chin','leftFoot','rightFoot'].every(key=>anchors?.[key]?.parent)){
        check('missing-anchors');continue;
      }
      const local=key=>rig.root.worldToLocal(anchors[key].getWorldPosition(new Vector3()));
      const [crown,chin,left,right]=['crown','chin','leftFoot','rightFoot'].map(local);
      const floor=Math.max(left.y,right.y);
      const head=crown.distanceTo(chin);
      const total=head+floor-chin.y;
      if(!(total>0&&Number.isFinite(total)&&head>0)){check('invalid');continue;}
      const share=head/total,stance=Math.abs(right.x-left.x)/total;
      const m=summary[id]??={frames:0,minHeadShare:1,maxHeadShare:0,grounded:0};
      m.frames++;
      m.minHeadShare=Math.min(m.minHeadShare,share);
      m.maxHeadShare=Math.max(m.maxHeadShare,share);
      if(Math.abs(share-profile.headShare)>.07||share>.62)
        check('head-share',{actual:share,expected:profile.headShare});
      if(['hop','hover','swim','fly'].includes(rig.currentAction))continue;
      m.grounded++;
      if(Math.abs(floor)>.028*total)check('foot-height',{offset:floor});
      const stepping=Math.abs(rig.stepPhase??0)>=.125;
      if(stepping&&Math.sign(right.y-left.y)!==Math.sign(rig.stepPhase))
        check('wrong-support-foot');
      if(!stepping&&!['walk','run','dance'].includes(rig.currentAction)){
        if(stance<.06||stance>.4)check('stance',{actual:stance});
        if(Math.abs(left.y-right.y)>.025*total)check('unlevel-feet');
      }
    }
  }
  return {observe,summary};
}
