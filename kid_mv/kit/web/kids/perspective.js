// All actors share one projection. Camera zoom is applied later, exactly once.
export function groundAt(keys,t) {
  const j=keys.findIndex(([at])=>at>t);
  if(j===0)return keys[0][1];
  if(j<0)return keys.at(-1)[1];
  const [start,a]=keys[j-1], [end,b]=keys[j];
  const u=(t-start)/(end-start);
  return a+(b-a)*u*u*(3-2*u);
}

export function depthFactor(plan,groundY){
  const k=(groundY-plan.horizonY)/(plan.nearY-plan.horizonY);
  if(!Number.isFinite(k)||k<=0)throw Error('Invalid ground position below horizon');
  return k;
}

export function projectPose(plan,id,t,pose,nativeHeight){
  const spec=plan?.actors?.[id];
  if(!spec)return pose;
  const ground=spec.ground?groundAt(spec.ground,t):plan.nearY;
  const k=depthFactor(plan,ground);
  const scale=k*spec.height/(spec.drawingHeight??nativeHeight);
  if(!Number.isFinite(scale)||scale<=0)throw Error('Invalid drawing height for '+id);
  const shift=(spec.footOffset??0)*scale+(pose.lift??0)*k;
  const y=(spec.ground?ground:pose.y)-shift;
  return {...pose,scale,y,toY:spec.ground?y:(pose.toY??pose.y)-shift};
}
