'use strict';

// Keep the inactive character out of the simulation, while preserving its own mixer and calibrated soles.
const campusCastActors=new Map(), campusCastDrivers=new Map();
function campusHeroAsset() { return heroActor?.avatarId==='mentor' ? civilianAsset : personAsset; }
window.campusAvatarAvailable=function(id) {
 return id==='explorer' || (id==='mentor' && !!civilianAsset && civilianAsset!==personAsset);
};
window.applyCampusAvatar=function(id) {
 if (!ready || !campusAvatarAvailable(id)) return false;
 const current=heroActor,oldId=current.avatarId||'explorer';
 if (id===oldId) return true;
 if (driving||sitting||!grounded||liftJourney||current.ragdoll) return false;
 const index=actors.indexOf(current),record=modelHitboxes.find(item=>item.actor===current);
 if(index<0||!record||!current.hitbox) return false;
 campusStrike.rebind();
 current.avatarId=oldId;
 campusCastActors.set(oldId,current);
 let next=campusCastActors.get(id);
 if(!next){
  next=makeActor(id==='mentor'?civilianAsset:personAsset);
  actors.pop(); // It replaces the previous hero in the existing simulation slot.
  next.avatarId=id;
  next.group.updateMatrixWorld(true);
  fitCampusHeroStance(next);
  if (!next.actions.Run) {
   // The mentor has a separate, shorter stride cycle for sprinting.
   const stride=next.actions.Walk.getClip().clone();stride.name='CampusFastStride';
   const run=next.mixer.clipAction(stride);run.timeScale=1.65;next.actions.Run=run;
  }
  const joints=new Map();
  next.model.traverse(b=>{if(b.isBone)joints.set(b.name,b);});
  const original=current.hitbox;
  next.hitbox={...original,bones:original.bones.map(b=>joints.get(b.name)),
    segments:original.segments.map(s=>({...s,a:joints.get(s.a.name),b:joints.get(s.b.name)}))};
  campusCastActors.set(id,next);
 }
 if(driverActor){
  campusCastDrivers.set(oldId,driverActor);
  driverActor.group.removeFromParent();
  const slot=actors.indexOf(driverActor);if(slot>=0)actors.splice(slot,1);
 }
 driverActor=campusCastDrivers.get(id)||null;
 if(driverActor)actors.push(driverActor);
 const origin=current.group;
 next.group.position.copy(origin.position);next.group.quaternion.copy(origin.quaternion);
 origin.removeFromParent();actors[index]=next;record.actor=next;
 heroActor=next;hero=next.group;hero.visible=next.model.visible=true;
 next.mixer.stopAllAction();next.actions.Idle.reset().setEffectiveWeight(1).play();next.current='Idle';
 next.mixer.update(0);scene.add(hero);groundHeroSoles(next);
 return true;
};

// Render the prologue with a separate lens. Cutscenes never move the player or mutate their saved camera angle.
let campusStoryLens, campusStoryLabels=null, campusStoryHandoff=true, campusStoryLast=-Infinity, campusGuideHeading=0;
const campusStoryTarget=new THREE.Vector3(),campusStoryObserver={x:-30,z:-36};
function leaveCampusOverture() {
 if(!campusStoryLabels)return;
 for(const [object,visible] of campusStoryLabels)object.visible=visible;
 npcs[0].mesh.rotation.y=campusGuideHeading;
 campusStoryLabels=null;campusStoryLast=-Infinity;campusStoryHandoff=true;
 if(typeof updateCampusCourts==='function')updateCampusCourts(time,groundAt(playerPos.x,playerPos.z));
}
function drawCampusOverture() {
 const now=performance.now();if(now-campusStoryLast<33)return;campusStoryLast=now;
 if(!campusStoryLens)campusStoryLens=camera.clone();
 if(!campusStoryLabels){
  campusStoryLabels=[];
  campusGuideHeading=npcs[0].mesh.rotation.y;
  const signs=new Set(hotspots.map(h=>h.mark));
  for(const n of npcs){signs.add(n.label);signs.add(n.marker);}
  for(const object of signs)if(object){campusStoryLabels.push([object,object.visible]);object.visible=false;}
 }
 const t=window.campusIntro.storyTime(),shot=Math.min(2,Math.floor(t/4));
 const v=matchMedia('(prefers-reduced-motion: reduce)').matches?.55:THREE.MathUtils.smoothstep((t%4)/4,0,1);
 const u=t>=12?1:v;
 const lens=campusStoryLens,aim=campusStoryTarget;
 if(shot===0){
  lens.position.set(10+3*u,6.3-.7*u,15-5*u); aim.set(14,7.6,-26);
 }else if(shot===1){
  lens.position.set(-18.3-2*u,9.5-3.5*u,-37+4*u);aim.set(-30,.9,-32+5*u);
  if(typeof updateCampusCourts==='function')updateCampusCourts(t,.24,campusStoryObserver);
 }else{
  const guide=npcs[0]; lens.position.set(guide.x+4.5-1.5*u,3.2-u,guide.z+7-2.8*u);
  aim.set(guide.x,1.45,guide.z);
  guide.mesh.rotation.y=Math.atan2(guide.x-lens.position.x,guide.z-lens.position.z);
  guide.marker.visible=true;
 }
 if(lens.aspect!==camera.aspect||lens.fov!==46){lens.aspect=camera.aspect;lens.fov=46;lens.updateProjectionMatrix();}
 lens.lookAt(aim);renderer.render(scene,lens);
}
window.campusIntroCameraReady=true;
