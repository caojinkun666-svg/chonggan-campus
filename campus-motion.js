'use strict';

// Bake the player's standing pose independently of the shared walk/run and NPC clips.
function fitCampusHeroStance(a) {
 const clip=a.actions.Idle.getClip().clone(), corrected=new Map(), up=new THREE.Vector3(0,1,0);
 const at=b=>b.getWorldPosition(new THREE.Vector3()), heading=a.group.getWorldQuaternion(new THREE.Quaternion());
 const lateral=new THREE.Vector3(1,0,0).applyQuaternion(heading);
 const dy=a.model.getObjectByName('RightFoot').getWorldPosition(new THREE.Vector3()).y-
          a.model.getObjectByName('LeftFoot').getWorldPosition(new THREE.Vector3()).y;
 for(const [side,sign] of [['Left',-1],['Right',1]]){
  const hip=a.model.getObjectByName(side+'UpLeg'),knee=a.model.getObjectByName(side+'Leg'),foot=a.model.getObjectByName(side+'Foot');
  const hipPos=at(hip),kneePos=at(knee),ankle=at(foot),level=foot.getWorldQuaternion(new THREE.Quaternion());
  const thigh=hipPos.distanceTo(kneePos),shin=kneePos.distanceTo(ankle);
  ankle.addScaledVector(lateral,sign*.017);
  if(side==='Right')ankle.y-=dy;
  const axis=ankle.clone().sub(hipPos),length=Math.min(axis.length(),thigh+shin-.005);
  axis.normalize();ankle.copy(hipPos).addScaledVector(axis,length);
  const forward=new THREE.Vector3(sign*.40,0,-1).applyQuaternion(heading);
  forward.addScaledVector(axis,-forward.dot(axis)).normalize();
  const along=(thigh*thigh-shin*shin+length*length)/(2*length);
  const bend=Math.sqrt(Math.max(0,thigh*thigh-along*along));
  aimJoint(hip,knee,hipPos.clone().addScaledVector(axis,along).addScaledVector(forward,bend));
  aimJoint(knee,foot,ankle);
  // The two visible boot soles have different offsets from their toe bones.
  const turn=new THREE.Quaternion().setFromAxisAngle(up,-sign*THREE.MathUtils.degToRad(side==='Left'?4.5:3));
  foot.quaternion.copy(foot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(turn).multiply(level));
  for(const b of [hip,knee,foot])corrected.set(b.name+'.quaternion',b.quaternion.clone());
 }
 for(const track of clip.tracks){
  const value=corrected.get(track.name);
  if(value)for(let k=0;k<track.values.length;k+=4)value.toArray(track.values,k);
 }
 clip.name='CampusPlayerIdle';
 a.actions.Idle.stop();a.actions.Idle=a.mixer.clipAction(clip).play();a.mixer.update(0);
 prepareCampusJumps(a);
}

// The player mesh has one joint per hand. Curl its fingertips in bind space, on this mesh only.
function prepareCampusFists(actor) {
 const hands=[];
 actor.model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const original=mesh.geometry,position=original.attributes.position,skin=original.attributes.skinIndex,weights=original.attributes.skinWeight;
  const delta=new Float32Array(position.count*3),toMesh=mesh.bindMatrix.clone().invert();
  const bindPoint=id=>new THREE.Vector3().setFromMatrixPosition(toMesh.clone().multiply(mesh.skeleton.boneInverses[id].clone().invert()));
  const boneId=name=>mesh.skeleton.bones.findIndex(b=>b.name===name);
  const hips=bindPoint(boneId('Hips')),v=new THREE.Vector3(),d=new THREE.Vector3();
  const joints=new THREE.Vector4(),influences=new THREE.Vector4();
  for(const side of ['Right','Left']){
   const hand=boneId(side+'Hand'),elbow=boneId(side+'ForeArm');if(hand<0||elbow<0)continue;
   const wrist=bindPoint(hand),axis=wrist.clone().sub(bindPoint(elbow)).normalize(),palm=hips.clone().sub(wrist);
   palm.addScaledVector(axis,-palm.dot(axis)).normalize();
   let length=0;const vertices=[];
   for(let i=0;i<position.count;i++){
    let weight=0;
    joints.fromBufferAttribute(skin,i);influences.fromBufferAttribute(weights,i);
    for(let k=0;k<4;k++)if(joints.getComponent(k)===hand)weight+=influences.getComponent(k);
    if(weight<.1)continue;
    const along=v.fromBufferAttribute(position,i).sub(wrist).dot(axis);
    if(along>0){length=Math.max(length,along);vertices.push([i,along,weight]);}
   }
   if(!length)continue;
   for(const [i,along,weight] of vertices){
    const reach=along-length*.39;if(reach<=0)continue;
    const across=v.fromBufferAttribute(position,i).sub(wrist).dot(palm);
    const radius=length*.155,angle=Math.min(reach/radius,2.45),tail=reach-angle*radius;
    const sin=Math.sin(angle),cos=Math.cos(angle);
    d.copy(axis).multiplyScalar(radius*sin+tail*cos-across*sin-reach)
      .addScaledVector(palm,radius*(1-cos)+tail*sin+across*(cos-1)).multiplyScalar(weight);
    d.toArray(delta,i*3);
   }
  }
  const g=new THREE.BufferGeometry();g.setIndex(original.index);
  for(const [name,attribute] of Object.entries(original.attributes))g.setAttribute(name,attribute);
  for(const group of original.groups)g.addGroup(group.start,group.count,group.materialIndex);
  g.morphTargetsRelative=true;const shape=new THREE.BufferAttribute(delta,3);shape.name='CampusFist';
  g.morphAttributes.position=[shape];mesh.geometry=g;mesh.updateMorphTargets();hands.push(mesh);
 });
 return hands;
}

function makeCampusStrikeEffects() {
 const group=new THREE.Group();group.name='击打接触';scene.add(group);group.visible=false;
 const n=11,coords=new Float32Array(n*3),velocity=new Float32Array(n*3),rays=new Float32Array(36),dirs=new Float32Array(18);
 function geometry(data){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(data,3).setUsage(THREE.DynamicDrawUsage));return g;}
 const stamp=document.createElement('canvas');stamp.width=stamp.height=24;
 const ctx=stamp.getContext('2d'),glow=ctx.createRadialGradient(12,12,0,12,12,12);
 glow.addColorStop(0,'#fff');glow.addColorStop(.35,'#fff');glow.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,24,24);
 const dust=new THREE.Points(geometry(coords),new THREE.PointsMaterial({map:new THREE.CanvasTexture(stamp),size:.046,color:0xf1dec1,transparent:true,depthWrite:false}));
 const sparks=new THREE.LineSegments(geometry(rays),new THREE.LineBasicMaterial({color:0xffdfa8,transparent:true,depthWrite:false}));
 dust.frustumCulled=sparks.frustumCulled=false;group.add(dust,sparks);
 const trailPoints=new Float32Array(18),trail=new THREE.Line(geometry(trailPoints),new THREE.LineBasicMaterial({color:0xa3eee4,transparent:true,depthWrite:false,opacity:.56}));
 trail.name='拳锋轨迹';trail.visible=false;trail.frustumCulled=false;scene.add(trail);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let age=1,points=0;
 return {
  contact(p,forward){
   age=0;group.position.copy(p);group.visible=true;coords.fill(0);rays.fill(0);
   const phase=Math.random()*Math.PI;
   for(let i=0;i<n;i++){
    const ang=phase+i*2.39996,l=.16+.38*Math.random(),sx=forward.z*Math.cos(ang)*l,sz=-forward.x*Math.cos(ang)*l;
    velocity.set([sx-forward.x*.19,Math.sin(ang)*l+.15,sz-forward.z*.19],i*3);
    if(i<6)dirs.set([sx*1.5,Math.sin(ang)*l*1.5,sz*1.5],i*3);
   }
   dust.material.opacity=.9;sparks.material.opacity=.95;dust.geometry.attributes.position.needsUpdate=sparks.geometry.attributes.position.needsUpdate=true;
  },
  trace(p,on){
   if(!on||reduced.matches){points=0;trail.visible=false;return;}
   trailPoints.copyWithin(3,0,15);p.toArray(trailPoints);points=Math.min(6,points+1);
   trail.geometry.setDrawRange(0,points);trail.geometry.attributes.position.needsUpdate=true;trail.visible=points>1;
  },
  tick(dt){
   if(!group.visible)return;
   age+=dt*(reduced.matches?2:1);if(age>=.28){group.visible=false;return;}
   for(let i=0;i<n;i++){
    for(let k=0;k<3;k++)coords[i*3+k]=velocity[i*3+k]*age-(k===1?.95*age*age:0);
    if(i<6)for(let k=0;k<3;k++){const dir=dirs[i*3+k];rays[6*i+k]=dir*age;rays[6*i+3+k]=dir*(age+.085*(1-age/.28));}
   }
   dust.material.opacity=1-age/.28;sparks.material.opacity=(1-age/.28)**2;
   dust.geometry.attributes.position.needsUpdate=sparks.geometry.attributes.position.needsUpdate=true;
  },
  clear(){group.visible=trail.visible=false;points=0;}
 };
}

const campusStrike=(()=>{
 let data=campusPunchClips;
 const duration=data.duration, ray=new THREE.Ray(), box=new THREE.Box3(), sphere=new THREE.Sphere();
 const worldPoint=new THREE.Vector3(),direction=new THREE.Vector3(),previous=new THREE.Vector3(),fist=new THREE.Vector3(),elbow=new THREE.Vector3();
 const sample=new THREE.Quaternion(),end=new THREE.Quaternion();
 const up=new THREE.Vector3(0,1,0),reactionAxis=new THREE.Vector3(),reactionBase=new THREE.Quaternion();
 const recoil=new THREE.Quaternion(),parentRotation=new THREE.Quaternion();
 const surface=new THREE.Vector3(),normal=new THREE.Vector3(),shoulder=new THREE.Vector3(),wrist=new THREE.Vector3(),pole=new THREE.Vector3(),axis=new THREE.Vector3();
 let bones,hands,fx,side='Right',time=0,active=false,queued=false,hit=false,applied=false,hasPrevious=false;
 let reacting=null,reactionAge=0,reactionApplied=false;
 const button=$('#strikeBtn');
 function allowed(){return !cameraMenuOpen() && !driving && !sitting && grounded && !liftJourney && !heroActor?.ragdoll;}
 function start(){
  if(!allowed())return;
  if(active){queued=true;return;}
  if(!bones){
   data=heroActor.avatarId==='mentor'?campusMentorPunchClips:campusPunchClips;
   bones=data.names.map(name=>({b:heroActor.model.getObjectByName(name),base:new THREE.Quaternion()}));
   hands=heroActor.punchHands??(heroActor.punchHands=prepareCampusFists(heroActor));
   fx??=makeCampusStrikeEffects();
  }
  active=true;hit=hasPrevious=false;time=0;
 }
 function releasePose(){
  if(reactionApplied){reacting.quaternion.copy(reactionBase);reacting.updateWorldMatrix(false,true);reactionApplied=false;}
  if(!applied)return;
  for(const {b,base} of bones)b.quaternion.copy(base);
  for(const m of hands)m.morphTargetInfluences[0]=0;
  heroActor.model.updateWorldMatrix(true,true);applied=false;
 }
 function cancel(){
  releasePose();if(active||fx)fx?.clear();active=queued=hasPrevious=false;side='Right';reacting=null;
 }
 function showRecoil(dt){
  if(!reacting)return;
  reactionAge+=dt;if(reactionAge>=.29){reacting=null;return;}
  const strength=THREE.MathUtils.smoothstep(reactionAge,0,.065)*(1-THREE.MathUtils.smoothstep(reactionAge,.065,.29));
  reactionBase.copy(reacting.quaternion);reacting.parent.getWorldQuaternion(parentRotation);
  recoil.setFromAxisAngle(reactionAxis,.15*strength).multiply(parentRotation);
  reacting.quaternion.copy(parentRotation.invert().multiply(recoil).multiply(reactionBase));
  reacting.updateWorldMatrix(false,true);reactionApplied=true;
 }
 function contact(from,to){
  direction.subVectors(to,from);const len=direction.length();if(len<.0001)return;
  ray.set(from,direction.multiplyScalar(1/len));
  let nearest=len+.0001,found=false,person=null;const where=new THREE.Vector3(),radius=.06;
  function keep(p,actor=null){if(!p)return;const d=p.distanceTo(from);if(d<nearest){nearest=d;found=true;person=actor;where.copy(p);}}
  // Check walls before people, including walls between the body and the start of this sweep.
  const chest=heroActor.model.getObjectByName('Spine').getWorldPosition(new THREE.Vector3());
  const armRay=new THREE.Ray(chest,from.clone().sub(chest).normalize()),armLength=chest.distanceTo(from);
  for(const prop of colliders){
   if(Math.abs(prop.x-to.x)>prop.w+1.4||Math.abs(prop.z-to.z)>prop.d+1.4)continue;
   box.min.set(prop.x-prop.w-radius,(prop.minY??0)-radius,prop.z-prop.d-radius);
   box.max.set(prop.x+prop.w+radius,(prop.maxY??3)+radius,prop.z+prop.d+radius);
   const wall=armRay.intersectBox(box,worldPoint);
   if(wall && chest.distanceTo(wall)<=armLength){where.copy(wall);found=true;nearest=0;break;}
   keep(ray.intersectBox(box,worldPoint));
  }
  if(nearest>0)for(const a of actors){
   if(a===heroActor||a===driverActor||a.ragdoll||a.group.parent!==scene||!a.group.visible||!a.model.visible||a.group.position.distanceToSquared(hero.position)>3.3)continue;
   for(const [name,r] of [['Spine',.23],['Head',.14],['LeftArm',.11],['RightArm',.11]]){
    const joint=a.model.getObjectByName(name);if(!joint)continue;
    joint.getWorldPosition(sphere.center);sphere.radius=r+radius;keep(sphere.containsPoint(from)?from:ray.intersectSphere(sphere,worldPoint),a);
   }
  }
  if(found){
   hit=true;surface.copy(where);normal.subVectors(where,chest);normal.y=0;
   if(normal.lengthSq()<.0001)normal.set(0,0,-1).applyQuaternion(hero.quaternion);
   normal.normalize();fx.contact(where,normal);window.campusStrikeSound?.(true);
   if(person){reacting=person.model.getObjectByName('Spine');reactionAge=0;
    reactionAxis.copy(person.group.position).sub(hero.position);reactionAxis.y=0;
    if(reactionAxis.lengthSq()<.0001)reactionAxis.set(0,0,-1).applyQuaternion(hero.quaternion);
    reactionAxis.crossVectors(up,reactionAxis).normalize();}
  }
 }
 function limitReach(){
  const over=axis.subVectors(fist,surface).dot(normal);if(over<=0)return;
  const arm=heroActor.model.getObjectByName(side+'Arm'),fore=heroActor.model.getObjectByName(side+'ForeArm'),hand=heroActor.model.getObjectByName(side+'Hand');
  arm.getWorldPosition(shoulder);fore.getWorldPosition(elbow);hand.getWorldPosition(wrist);
  const upper=shoulder.distanceTo(elbow),lower=elbow.distanceTo(wrist);
  wrist.addScaledVector(normal,-over-.012);
  axis.subVectors(wrist,shoulder);const len=THREE.MathUtils.clamp(axis.length(),Math.abs(upper-lower)+.001,upper+lower-.0001);axis.normalize();
  pole.subVectors(elbow,shoulder);pole.addScaledVector(axis,-pole.dot(axis));
  if(pole.lengthSq()<.0001){
   pole.set(side==='Right'?1:-1,-.5,0).applyQuaternion(hero.quaternion);pole.addScaledVector(axis,-pole.dot(axis));
  }
  const along=(upper*upper-lower*lower+len*len)/(2*len);
  elbow.copy(shoulder).addScaledVector(axis,along).addScaledVector(pole.normalize(),Math.sqrt(Math.max(0,upper*upper-along*along)));
  aimJoint(arm,fore,elbow);aimJoint(fore,hand,wrist);
  hand.getWorldPosition(fist);fore.getWorldPosition(elbow);fist.addScaledVector(elbow.sub(fist).normalize(),-.072);
 }
 function pose(t){
  const index=Math.min(data.frames-.00001,t/duration*data.frames),i=Math.floor(index),rows=data.poses[side];
  const weight=THREE.MathUtils.smoothstep(t,0,.115)*(1-THREE.MathUtils.smoothstep(t,.39,duration));
  for(let j=0;j<bones.length;j++){
   const {b,base}=bones[j],k=j*4;
   sample.fromArray(rows[i],k).normalize();end.fromArray(rows[i+1],k).normalize();
   b.quaternion.copy(base).slerp(sample.slerp(end,index-i),weight);
  }
  for(const m of hands)m.morphTargetInfluences[0]=weight;
  heroActor.model.updateWorldMatrix(true,true);
  heroActor.model.getObjectByName(side+'Hand').getWorldPosition(fist);
  heroActor.model.getObjectByName(side+'ForeArm').getWorldPosition(elbow);
  fist.addScaledVector(elbow.sub(fist).normalize(),-.072);
 }
 function frame(dt){
  const canAct=allowed();
  if(button.disabled===canAct)button.disabled=!canAct;
  if(!canAct){if(active||fx)cancel();return;}
  fx?.tick(dt);if(!active){showRecoil(dt);return;}
  for(const {b,base} of bones)base.copy(b.quaternion);applied=true;
  const until=Math.min(time+dt,duration),startTime=time;
  if(time<.145 && until>=.145)window.campusStrikeSound?.(false);
  // Sample the authored contact window even on 10–20 FPS touch devices.
  const steps=Math.max(1,Math.ceil((until-time)/.025));
  for(let i=1;i<=steps;i++){
   const t=startTime+(until-startTime)*i/steps;
   pose(t);if(t>=.17&&t<=.36&&hasPrevious&&!hit)contact(previous,fist);
   if(hit)limitReach();
   fx.trace(fist,t>=.14&&t<=.345);previous.copy(fist);hasPrevious=true;
  }
  time=until;showRecoil(dt);
  if(time>=duration){side=side==='Right'?'Left':'Right';active=queued;queued=hit=hasPrevious=false;time=0;}
 }
 button.onclick=start;
 lookCanvas.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button===0&&!e.ctrlKey&&!e.metaKey&&(mouseLocked()||lockDenied||!lookCanvas.requestPointerLock))start();
 });
 window.addEventListener('keydown',e=>{
  if(e.key.toLowerCase()!=='k'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
  if(allowed()){e.preventDefault();start();}
 });
 window.addEventListener('blur',cancel);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
 return {frame,releasePose,cancel,rebind(){cancel();bones=null;hands=null;}};
})();
