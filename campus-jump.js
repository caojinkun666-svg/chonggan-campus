'use strict';

// Drive the keyframes and the vertical trajectory from the same simulation clock.
const campusJumpPrep=.13,campusJumpSpeed=5.3,campusJumpGravity=14;
const campusTouchdown=campusJumpPrep+2*campusJumpSpeed/campusJumpGravity;
const campusJumpEnd=campusTouchdown+.23;
const jumpFrames=[
 // time, thigh pitch, shin pitch, shoulder swing, forearm pitch, torso lean, boot pitch, stride separation
 [0,0,0,0,0,0,0,0],
 [.065,37,-40,-22,0,13,0,.12],
 [campusJumpPrep,11,-12,18,48,5,-7,.20],
 [.26,31,-33,27,60,8,-13,.65],
 [.49,49,-44,15,53,11,-10,1],
 [.69,32,-32,3,37,9,-8,.76],
 [campusTouchdown,14,-12,-9,18,7,-1,.24],
 [campusTouchdown+.08,43,-44,-16,8,15,0,.12],
 [campusJumpEnd,0,0,0,0,0,0,0]
];
function prepareCampusJumps(actor){
 const {model,group}=actor, axes=group.getWorldQuaternion(new THREE.Quaternion());
 const up=new THREE.Vector3(0,1,0),front=new THREE.Vector3(0,0,-1).applyQuaternion(axes);
 const side=new THREE.Vector3(1,0,0).applyQuaternion(axes);
 const at=b=>b.getWorldPosition(new THREE.Vector3()),worldQ=b=>b.getWorldQuaternion(new THREE.Quaternion());
 const bones=Object.fromEntries(['Spine','neck',...['Left','Right'].flatMap(s=>['UpLeg','Leg','Foot','Arm','ForeArm','Hand'].map(n=>s+n))].map(n=>[n,model.getObjectByName(n)]));
 const limbs=['Left','Right'].map(s=>({
  thigh:bones[s+'UpLeg'],knee:bones[s+'Leg'],ankle:bones[s+'Foot'],
  shoulder:bones[s+'Arm'],elbow:bones[s+'ForeArm'],wrist:bones[s+'Hand'],sign:s==='Left'?-1:1
 }));
 const animated=Object.values(bones).filter(b=>b&&!b.name.endsWith('Hand'));
 const neutral=animated.map(b=>b.quaternion.clone()),level=limbs.map(l=>worldQ(l.ankle));
 function restore(){animated.forEach((b,i)=>b.quaternion.copy(neutral[i]));}
 function setWorld(b,q){b.quaternion.copy(worldQ(b.parent).invert().multiply(q));}
 function pitch(b,angle){const q=new THREE.Quaternion().setFromAxisAngle(side,angle);setWorld(b,q.multiply(worldQ(b)));}
 function aim(b,child,degrees,out){
  const target=front.clone().multiplyScalar(Math.sin(degrees*Math.PI/180))
   .addScaledVector(up,-Math.cos(degrees*Math.PI/180)).addScaledVector(side,out);
  aimJoint(b,child,target.add(at(b)));
 }
 for(const [name,lead] of [['Jump',0],['JumpLeft',-1],['JumpRight',1]]){
  const tracks=animated.map(()=>[]);
  for(const [t,thigh,shin,arm,forearm,lean,boot,spread] of jumpFrames){
   restore();
   if(t!==0&&t!==campusJumpEnd){
    pitch(bones.Spine,-lean*Math.PI/180);
    if(bones.neck)pitch(bones.neck,lean*.38*Math.PI/180);
    for(const [i,l] of limbs.entries()){
     const stride=spread*lead*l.sign;
     aim(l.thigh,l.knee,thigh+(stride>0?29:42)*stride,l.sign*.035);
     aim(l.knee,l.ankle,shin+(stride>0?14:13)*stride,l.sign*.025);
     const pitchBoot=new THREE.Quaternion().setFromAxisAngle(side,(boot+4*stride)*Math.PI/180);
     setWorld(l.ankle,pitchBoot.multiply(level[i]));
     aim(l.shoulder,l.elbow,arm-30*stride,l.sign*.15);
     aim(l.elbow,l.wrist,forearm-28*stride,l.sign*.018);
    }
   }
   animated.forEach((b,i)=>tracks[i].push(...b.quaternion.toArray()));
  }
  const times=jumpFrames.map(frame=>frame[0]);
  const poseTracks=animated.map((b,i)=>new THREE.QuaternionKeyframeTrack(b.name+'.quaternion',times,tracks[i]));
  const posed=new Set(poseTracks.map(track=>track.name));
  const restTracks=actor.actions.Idle.getClip().tracks.filter(track=>!posed.has(track.name));
  const clip=new THREE.AnimationClip(name,campusJumpEnd,[...poseTracks,...restTracks]);
  const action=actor.mixer.clipAction(clip);
  action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;actor.actions[name]=action;
 }
 restore();group.updateMatrixWorld(true);
}
function beginCampusJump(a){
 if(a.jumpMotion||sitting||liftJourney||window.campusIntro?.active)return;
 let name='Jump';
 if(moving){
  const z=s=>a.group.worldToLocal(a.model.getObjectByName(s+'Foot').getWorldPosition(new THREE.Vector3())).z;
  name=z('Left')<z('Right')?'JumpRight':'JumpLeft';
 }
 if(!a.actions[name])return;
 const previous=a.actions[a.current];
 setAction(a,name);
 previous?.fadeOut(.075);
 const action=a.actions[name];action.fadeIn(.075);action.paused=true;
 a.jumpMotion={name,age:0};jumpHeight=jumpVelocity=0;grounded=false;
}
function advanceCampusJump(a,dt){
 const motion=a.jumpMotion;if(!motion)return;
 if(a.current!==motion.name||(grounded&&motion.age<campusTouchdown)||driving||a.ragdoll||sitting||liftJourney){
  a.jumpMotion=null;grounded=true;jumpHeight=jumpVelocity=0;return;
 }
 motion.age=Math.min(campusJumpEnd,motion.age+dt);
 const flight=THREE.MathUtils.clamp(motion.age-campusJumpPrep,0,campusTouchdown-campusJumpPrep);
 grounded=motion.age>=campusTouchdown;
 jumpVelocity=grounded||motion.age<campusJumpPrep?0:campusJumpSpeed-campusJumpGravity*flight;
 jumpHeight=grounded?0:Math.max(0,flight*(campusJumpSpeed-.5*campusJumpGravity*flight));
 a.actions[motion.name].time=motion.age;
 if(motion.age===campusJumpEnd||(moving&&motion.age>=campusTouchdown+.09))a.jumpMotion=null;
}

