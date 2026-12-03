'use strict';
// Preserve each rig's calibrated standing posture and animate only its upper body.
const campusResidentClips = new WeakMap();
function residentIdleClip(base) {
 if (campusResidentClips.has(base)) return campusResidentClips.get(base);
 const accents = {
  Spine:[.021,.033,.022], Spine1:[.017,.024,-.018], Neck:[.026,.053,.019], Head:[.044,.12,-.023],
  LeftArm:[.045,.022,.034], RightArm:[-.052,.025,.028], LeftForeArm:[.067,.012,.017],
  RightForeArm:[-.060,.018,-.021], LeftHand:[.030,.028,.018], RightHand:[-.028,.035,.022]
 };
 const times = Array.from({length:17},(_,i)=>i*.5);
 const tracks = base.tracks.map(track=>{
  const name = track.name.split('.')[0], amp = accents[name];
  if (!amp || !track.name.endsWith('.quaternion')) return track;
  const phase = name.length*1.43 + (name.startsWith('Left') ? 1.1 : 0);
  const q = new THREE.Quaternion().fromArray(track.values), values = [];
  for (const t of times) {
   const angle=t*Math.PI/4;
   const offset=new THREE.Euler(amp[0]*Math.sin(angle*2+phase),amp[1]*Math.sin(angle+phase),
    amp[2]*Math.sin(angle+phase*.6));
   values.push(...q.clone().multiply(new THREE.Quaternion().setFromEuler(offset)).toArray());
  }
  return new THREE.QuaternionKeyframeTrack(track.name,times,values);
 });
 const clip=new THREE.AnimationClip('CampusResidentIdle',8,tracks);
 campusResidentClips.set(base,clip); return clip;
}
function campusRoomProps() {
 const boxes=[],seen=new Set();
 for(const room of interiors) {
  if(!room.group || seen.has(room.group))continue;
  seen.add(room.group); room.group.updateWorldMatrix(true,true);
  room.group.traverse(node=>{
   if(!node.isMesh || node.isInstancedMesh || !['CylinderGeometry','BoxGeometry'].includes(node.geometry?.type))return;
   const geo=node.geometry;
   if(!geo.boundingBox)geo.computeBoundingBox();
   const box=geo.boundingBox.clone().applyMatrix4(node.matrixWorld);
   const span=box.getSize(new THREE.Vector3()),p=box.getCenter(new THREE.Vector3());
   if(span.y<.11 || span.x<.08 || span.z<.08 || Math.min(span.x,span.z)>6)return;
   boxes.push({x:p.x,z:p.z,w:span.x/2,d:span.z/2,minY:box.min.y,maxY:box.max.y});
  });
 }
 return boxes;
}
async function fitCampusResidents() {
 const placed=[], cast=actors.filter(a=>a!==heroActor && a.group.parent===scene);
 const fixed=a=>['study','tennis','basket'].includes(a.lifeSpec?.type);
 const obstacles=[...colliders,...campusRoomProps()];
 const parked=cars.filter(c=>c.parked).map(c=>carShape(c));
 function roomAt(x,z) {
  return interiors.find(r=>Math.abs(x-r.x)<r.w-.18 && Math.abs(z-r.z)<r.d-.18);
 }
 for(const a of [...cast.filter(fixed),...cast.filter(a=>!fixed(a))]) {
  if(campusBudgetExceeded())await campusYield();
  const pos=a.group.position, s=a.lifeSpec, npc=npcs.find(n=>n.actor===a);
  const x0=pos.x,z0=pos.z,level=s?.y??baseLevelGround(x0,z0),room=roomAt(x0,z0);
  if(!fixed(a)) {
   const near=obstacles.filter(c=>Math.abs(c.x-x0)<c.w+7 && Math.abs(c.z-z0)<c.d+7 &&
    (c.maxY??Infinity)>level+.16 && (c.minY??0)<level+1.7);
   function clear(x,z) {
    if(roomAt(x,z)!==room || near.some(c=>Math.hypot(Math.max(0,Math.abs(x-c.x)-c.w),Math.max(0,Math.abs(z-c.z)-c.d))<.48))return false;
    if(placed.some(p=>Math.abs(p.level-level)<1.75 && Math.hypot(x-p.x,z-p.z)<.93))return false;
    return !parked.some(c=>{
     if(level>2)return false;
     const dx=x-c.x,dz=z-c.z,co=Math.cos(c.angle),si=Math.sin(c.angle);
     return Math.abs(dx*co+dz*si)<c.w+.47 && Math.abs(-dx*si+dz*co)<c.d+.47;
    });
   }
   if(!clear(x0,z0)) {
    search: for(let ring=1;ring<=20;ring++)for(let k=0;k<24;k++){
     const angle=k*Math.PI/12+a.group.rotation.y;
     const x=x0+Math.sin(angle)*ring*.30,z=z0+Math.cos(angle)*ring*.30;
     if(!clear(x,z))continue;
     pos.x=x;pos.z=z;
     if(s){s.x=x;s.z=z;} else pos.y=baseLevelGround(x,z);
     break search;
    }
   }
  }
  if(npc){
   npc.x=pos.x; npc.z=pos.z;
   npc.marker.position.x=pos.x; npc.marker.position.z=pos.z;
  }
  placed.push({x:pos.x,z:pos.z,level});
  if(!s) {
   const base=a.actions.Idle.getClip();
   a.actions.Idle.stop();
   const action=a.mixer.clipAction(residentIdleClip(base));
   a.actions.Idle=action; action.play();
   action.time=(placed.length*3.113)%action.getClip().duration;
   a.mixer.update(0);
  }
 }
}

