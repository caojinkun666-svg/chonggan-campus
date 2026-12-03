'use strict';

// The promenade is divided into disjoint, walkable stretches. Clearance is
// checked for the whole swept segment, including its turning points.
const campusPedestrians=(()=>{
 const walkers=[],pool=[],root=new THREE.Group();
 root.name='街道行人';root.userData.noAutoCollision=true;
 const roadBoxes=[
  {x:0,z:0,w:130,d:6},{x:-76,z:1,w:6,d:87},{x:76,z:1,w:6,d:87},
  {x:0,z:-80,w:110,d:6},{x:0,z:76,w:110,d:6},
  {x:-108,z:0,w:6.5,d:112},{x:104,z:0,w:6.5,d:112}
 ];
 let baseline=0,clock=0,nextSelection=0,nextDistant=0,distant=null;
 const bodyRadius=.52,reach=1.10;
 function block(x,z,w,d){return {x,z,w,d};}
 function carBounds(c){
  const s=carShape(c),sin=Math.abs(Math.sin(s.angle)),cos=Math.abs(Math.cos(s.angle));
  return block(s.x,s.z,s.w*cos+s.d*sin,s.w*sin+s.d*cos);
 }
 function roomAt(x,z){return interiors.some(r=>Math.abs(x-r.x)<r.w&&Math.abs(z-r.z)<r.d);}
 function ground(x,z){
  // These two built-up pavements stand above the brick plaza.
  if(Math.abs(x)<60&&Math.abs(Math.abs(z)-7)<1&&Math.abs(x-14)>2.4)return .32;
  if(Math.abs(Math.abs(x)-76)<7.65 && Math.abs(Math.abs(x)-76)>6 &&
   ((z>6&&z<69)||(z< -6&&z> -73)))return .16;
  // All remaining certified stretches are on the flat outdoor plaza.
  return .05;
 }
 function spansFor(horizontal,line,lo,hi,boxes){
  let ranges=[[lo,hi]];
  for(const b of boxes){
   const across=horizontal?b.z:b.x,thickness=horizontal?b.d:b.w;
   if(Math.abs(across-line)>thickness+bodyRadius)continue;
   const center=horizontal?b.x:b.z,size=horizontal?b.w:b.d;
   const left=center-size-bodyRadius,right=center+size+bodyRadius;
   const next=[];
   for(const [a,z] of ranges){
    if(z<=left||a>=right){next.push([a,z]);continue;}
    if(left>a)next.push([a,left]);
    if(right<z)next.push([right,z]);
   }
   ranges=next;
  }
  return ranges;
 }
 function createRoutes(boxes,count){
  const routes=[];
  // Distribute each round between Tianwei Road, the workshop lanes, the
  // teaching courtyard, and the pavements on both sides of the district.
  const lanes=[
   [1,10.8,-62,62],[1,-8.55,-64,62],[1,30,-54,51],[0,18.7,-24,-8],
   [1,12.4,-58,54],[0,-48,-69,67],[1,34,-54,52],[0,42.0,-68,67],
   [1,-11.1,-63,63],[1,52.6,-58,61],[0,-67.9,-69,67],[0,68.3,-69,67],
   [1,-71.2,-66,65],[1,67,-64,66],[0,-24.6,9,65],[0,18,9,66],
   [1,8.35,-67,66],[0,-65,-68,67],[0,65.6,-68,67],[0,-82.9,-71,68],
   [0,82.9,-71,68],[1,57,-43,42],[1,-56.8,-46,40],[1,38,-64,67]
  ];
  // Closest strips to the middle of each street are populated first.
  const choices=lanes.map(([horizontal,line,lo,hi])=>{
   const list=[];
   for(const [a,b] of spansFor(horizontal,line,lo,hi,boxes)){
    const n=Math.max(1,Math.ceil((b-a)/13.8)),span=(b-a)/n;
    for(let i=0;i<n;i++){
     const start=a+span*i+.74,end=start+span-1.48;
     if(end-start<3.8)continue;
     list.push({horizontal,line,start,end,length:end-start});
    }
   }
   return list.sort((a,b)=>Math.abs(a.start+a.end)-Math.abs(b.start+b.end));
  });
  const reserved=[];
  for(let rank=0;routes.length<count&&choices.some(list=>list.length>rank);rank++){
   for(const list of choices){
    const s=list[rank];if(!s||routes.length>=count)continue;
    const {horizontal:h,line:l,start:a,end:b,length}=s;
    if(spansFor(h,l,a,b,reserved).some(([lo,hi])=>hi-lo>=length-.001)){
     const r={ax:h?a:l,az:h?l:a,bx:h?b:l,bz:h?l:b,length};
     reserved.push(block((r.ax+r.bx)/2,(r.az+r.bz)/2,Math.abs(r.ax-r.bx)/2+.61,Math.abs(r.az-r.bz)/2+.61));
     routes.push(r);
    }
   }
  }
  return routes;
 }

 async function preparePool(){
  scene.add(root);
  const size=campusTouchDevice||campusLowQuality?4:8;
  for(let i=0;i<size;i++){
   if(campusBudgetExceeded())await campusYield();
   const actor=makeActor(i%2?civilianAsset:personAsset,[0xf5f2e8,0xd6e4df,0xddd8c9,0xd3dce3][i%4],1.70+(i%5)*.031);
   actor.promenade=true;actor.ambient=true;actor.group.visible=false;
   actor.group.position.set(-350,-50,-350);root.add(actor.group);pool.push(actor);
  }
 }
 function makeDistant(){
  // One low-detail solid mesh batch covers all distant walkers. Each figure
  // has independently articulated limbs, a face, clothes and shoes.
  const geometry=new THREE.SphereGeometry(1,6,4);
  const material=new THREE.MeshLambertMaterial({color:0xffffff});
  distant=new THREE.InstancedMesh(geometry,material,walkers.length*16);
  distant.name='街道远景行人';distant.frustumCulled=false;distant.count=0;
  distant.instanceMatrix.setUsage(THREE.DynamicDrawUsage);root.add(distant);
 }
 const dummy=new THREE.Object3D(),color=new THREE.Color();
 const coats=[0x29374d,0x34485b,0x373c48,0x283448];
 const jeans=[0x5b5848,0x7592ac,0x5e5746,0x748e9c];
 const skins=[0xd7b494,0xdab699,0xd4a98d,0xdcbaa3];
 function drawDistant(){
  let i=0;
  for(const w of walkers){
   if(w.actor||!w.inSight)continue;
   const co=Math.cos(w.yaw),si=Math.sin(w.yaw),stride=w.moving?Math.sin(w.gait)*.26:0;
   const y=w.y,idx=w.index%4;
   function part(x,h,z,rx,ry,rz,paint,tilt=0){
    dummy.position.set(w.x+x*co+z*si,y+h,w.z-x*si+z*co);
    dummy.rotation.set(tilt,w.yaw,0,'YXZ');dummy.scale.set(rx,ry,rz);dummy.updateMatrix();
    distant.setMatrixAt(i,dummy.matrix);distant.setColorAt(i++,color.setHex(paint));
   }
   part(0,1.15,0,.23,.335,.147,coats[idx]);part(0,.882,0,.195,.125,.14,jeans[idx]);
   part(0,1.575,0,.124,.158,.113,skins[idx]);part(0,1.672,.014,.126,.081,.114,idx%2?0x888781:0x443831);
   for(const s of [-1,1]){
    const step=s*stride;
    part(s*.10,.638,step*.11,.093,.225,.097,jeans[idx],step);
    part(s*.10,.263,step*.57,.072,.207,.078,jeans[idx],step*.72);
    part(s*.10,.068,-.037+step*.74,.081,.062,.143,0x433e39);
    part(s*.228,1.216,-step*.09,.074,.177,.081,coats[idx],-step*.83);
    part(s*.253,.947,-step*.40,.065,.135,.067,coats[idx],-step*.87);
    part(s*.255,.809,-step*.53,.048,.076,.05,skins[idx]);
   }
  }
  distant.count=i;distant.instanceMatrix.needsUpdate=true;if(distant.instanceColor)distant.instanceColor.needsUpdate=true;
 }
 const view=new THREE.Frustum(),vp=new THREE.Matrix4(),sphere=new THREE.Sphere(new THREE.Vector3(),1.65);
 const walls=[],ray=new THREE.Ray(),intersection=new THREE.Vector3();
 const residents=[],hiddenResidents=[],restoreAfterDraw=[];
 function collectWalls(){
  for(const c of colliders){
   if(c.occludesView===false||Math.max(c.w,c.d)<1.25||(c.maxY??6)-(c.minY??0)<1.75)continue;
   if(!/墙|井侧壁|井后壁|门柱|门两侧|入口两侧|外围.*楼房|门房/.test(c.label||''))continue;
   walls.push(new THREE.Box3(new THREE.Vector3(c.x-c.w,c.minY??0,c.z-c.d),new THREE.Vector3(c.x+c.w,c.maxY??6,c.z+c.d)));
  }
  for(const lift of lifts)for(const y of lift.levels.slice(1)){
   const r=lift.room;
   walls.push(new THREE.Box3(new THREE.Vector3(r.x-r.w+.15,y-.14,r.z-r.d+.15),new THREE.Vector3(r.x+r.w-.15,y,r.z+r.d-.15)));
  }
 }
 function occludesBody(x,y,z){
  const right=camera.matrixWorld.elements,dx=right[0]*.43,dz=right[2]*.43;
  // Both shoulders, the head and the feet must be behind the same solid wall.
  // Glass, wire fences and open doorways are omitted from the occluder set.
  function hits(box,sx,sy,sz){
   ray.direction.set(sx,sy,sz).sub(ray.origin);
   const len=ray.direction.length();if(len<.25)return false;
   ray.direction.multiplyScalar(1/len);
   return ray.intersectBox(box,intersection)!==null&&intersection.distanceToSquared(ray.origin)<(len-.15)**2;
  }
  for(const box of walls){
   if(box.containsPoint(ray.origin)||!hits(box,x,y+1.25,z))continue;
   if(hits(box,x+dx,y+2.03,z+dz)&&hits(box,x-dx,y+2.03,z-dz)&&
      hits(box,x+dx,y+.08,z+dz)&&hits(box,x-dx,y+.08,z-dz))return true;
  }
  return false;
 }
 function prepareResidentCulling(originals){
  residents.push(...originals.filter(a=>!courtTeams[a.lifeSpec?.type]));
  const before=scene.onBeforeRender,after=scene.onAfterRender;
  scene.onBeforeRender=function(renderer,sceneObject,renderCamera,...rest){
   before.call(this,renderer,sceneObject,renderCamera,...rest);
   if(renderCamera!==camera||panel.open||!(campusTouchDevice||campusLowQuality))return;
   for(const a of hiddenResidents){
    if(a===heroActor||a===driverActor||a.ragdoll||!a.model.visible||a.group.parent!==scene)continue;
    a.model.visible=false;restoreAfterDraw.push(a.model);
   }
  };
  scene.onAfterRender=function(...args){
   for(const model of restoreAfterDraw)model.visible=true;
   restoreAfterDraw.length=0;after.apply(this,args);
  };
 }
 function refreshSight(){
  camera.updateWorldMatrix(true,false);
  view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  ray.origin.copy(camera.position);
  for(const w of walkers){
   sphere.center.set(w.x,w.y+1.25,w.z);
   w.inSight=w.distance2<100*100&&view.intersectsSphere(sphere);
   if(w.inSight)w.inSight=!occludesBody(w.x,w.y,w.z);
  }
  hiddenResidents.length=0;
  if(campusTouchDevice||campusLowQuality)for(const a of residents){
   const p=a.group.position;
   if(!a.model.visible||a.ragdoll||p.y>1.1||a===heroActor||a===driverActor)continue;
   const distance2=(playerPos.x-p.x)**2+(playerPos.z-p.z)**2;
   if(distance2<16||distance2>40**2)continue;
   sphere.center.set(p.x,p.y+1.10,p.z);
   if(view.intersectsSphere(sphere)&&occludesBody(p.x,p.y,p.z))hiddenResidents.push(a);
  }
 }
 function matchPool(){
  const detail=campusTouchDevice||campusLowQuality?16:24;
  const sorted=walkers.filter(w=>w.inSight&&w.distance2<detail*detail||w.distance2<2.8*2.8||w.actor?.ragdoll).sort((a,b)=>{
   const score=w=>w.actor?.ragdoll?-1:w.distance2-(w.actor?12:0);
   return score(a)-score(b);
  });
  for(let parity=0;parity<2;parity++){
   const slots=pool.filter((a,i)=>i%2===parity);
   const chosen=sorted.filter(w=>w.index%2===parity).slice(0,slots.length);
   for(const a of slots){
    const w=a.walker;
    if(!w||chosen.includes(w))continue;
    w.actor=null;a.walker=null;a.group.visible=false;a.group.position.set(-350,-50,-350);root.add(a.group);
   }
   for(const w of chosen){
    if(w.actor)continue;
    const a=slots.find(a=>!a.walker);a.walker=w;w.actor=a;
    scene.add(a.group);a.group.visible=true;a.model.visible=true;
    setAction(a,w.moving?'Walk':'Idle');
    a.actions[a.current].time=w.gait/6.28*a.actions[a.current].getClip().duration;
   }
  }
 }
 function isCarNear(c,x,z,pad){
  const p=c.mesh.position,dx=x-p.x,dz=z-p.z;
  if(Math.abs(dx)>6||Math.abs(dz)>6)return false;
  const angle=c.heading,co=Math.cos(angle),si=Math.sin(angle);
  return Math.abs(dx*co+dz*si)<(c.hitbox?.halfX||1.12)+pad&&Math.abs(-dx*si+dz*co)<(c.hitbox?.halfZ||2.25)+pad;
 }
 function update(dt){
  if(!distant||panel.open)return;
  clock+=dt;
  for(const w of walkers){
   w.distance2=(playerPos.x-w.x)**2+(playerPos.z-w.z)**2;
   const r=w.route;
   w.moving=false;
   if(w.actor?.ragdoll)continue;
   if(w.wait>0){w.wait-=dt;}
   else {
    const u=THREE.MathUtils.clamp(w.along+w.sign*w.speed*dt,0,r.length);
    const x=r.ax+(r.bx-r.ax)*u/r.length,z=r.az+(r.bz-r.az)*u/r.length;
    const heroClose=!driving&&Math.abs(hero.position.y-w.y)<1.8&&Math.hypot(x-playerPos.x,z-playerPos.z)<.91;
    if(!heroClose&&!cars.some(c=>isCarNear(c,x,z,.62))){
     w.moving=true;w.along=u;w.x=x;w.z=z;w.gait+=dt*w.speed*4.72;
     if(u===0||u===r.length){w.sign*=-1;w.wait=.74+(w.index%5)*.24;}
    }
   }
   const target=Math.atan2(r.ax-r.bx,r.az-r.bz)+(w.sign<0?Math.PI:0);
   w.yaw+=Math.atan2(Math.sin(target-w.yaw),Math.cos(target-w.yaw))*Math.min(1,dt*5.8);
   w.y=ground(w.x,w.z);
  }
  let matched=false;
  if(clock>=nextSelection){refreshSight();matchPool();nextSelection=clock+.16;matched=true;}
  for(const a of pool){
   const w=a.walker;if(!w||a.ragdoll)continue;
   a.group.position.set(w.x,w.y,w.z);a.group.rotation.y=w.yaw;
   a.model.visible=w.inSight||w.distance2<2.8*2.8;setAction(a,w.moving?'Walk':'Idle');
   a.actions.Walk.timeScale=w.speed/1.34;a.mixer.update(dt);
  }
  if(matched||clock>=nextDistant){drawDistant();nextDistant=clock+(campusTouchDevice?1/12:1/16);}
 }
 async function build(){
  const originals=actors.filter(a=>a!==heroActor && a.group.parent===scene && !a.promenade);
  baseline=originals.filter(a=>!a.lifeSpec && !roomAt(a.group.position.x,a.group.position.z)).length;
  const boxes=colliders.filter(c=>(c.minY??0)<2.04&&(c.maxY??Infinity)>.32).slice();
  boxes.push(...roadBoxes,...interiors,...cars.filter(c=>c.parked).map(carBounds));
  // Reserve the sports grounds, planting beds, curb crossing and courtyard gate.
  boxes.push(block(-29,-23,9,13),block(-32,-53,10,16),block(14,-6.8,2.8,2.4));
  for(const x of [9,19])for(const z of [-19,-12])boxes.push(block(x,z,3.65,2.25));
  for(const d of campusDoorways)boxes.push(block(d.x,d.z,d.width*.5+.25,1.20));
  for(const p of hotspots)if((p.floorY??0)<1.7)boxes.push(block(p.x,p.z,.66,.66));
  // One legacy passer stood on the centre road. Move him to the nearest clear
  // pavement before reserving the original population's personal space.
  for(const a of originals){
   const p=a.group.position;
   if(!a.lifeSpec && !npcs.some(n=>n.actor===a) && Math.abs(p.z)<6){
    const spot=Array.from({length:28},(_,i)=>({x:p.x+((i%2?1:-1)*Math.floor(i/2)*.6),z:-8.4})).find(v=>
     !boxes.some(b=>Math.abs(v.x-b.x)<b.w+bodyRadius&&Math.abs(v.z-b.z)<b.d+bodyRadius)&&
     !originals.some(o=>o!==a&&Math.hypot(o.group.position.x-v.x,o.group.position.z-v.z)<reach));
    if(spot)p.set(spot.x,ground(spot.x,spot.z),spot.z);
   }
   if(p.y<2)boxes.push(block(p.x,p.z,.63,.63));
  }
  const routes=createRoutes(boxes,baseline*2);
  for(const [i,r] of routes.entries()){
   const along=((i*.618034+.27)%1)*r.length,sign=i%2?1:-1;
   const x=r.ax+(r.bx-r.ax)*along/r.length,z=r.az+(r.bz-r.az)*along/r.length;
   walkers.push({index:i,route:r,along,sign,x,z,y:ground(x,z),yaw:Math.atan2(r.ax-r.bx,r.az-r.bz)+(sign<0?Math.PI:0),
    wait:i%6===0?.84:0,speed:.78+((i*7)%11)*.044,gait:i*1.391,distance2:Infinity,actor:null,moving:false});
  }
  collectWalls();prepareResidentCulling(originals);makeDistant();update(0);
 }
 function blocksPlayer(x,z){
  if(jumpHeight>1.3||groundAt(x,z)>2)return false;
  return walkers.some(w=>Math.hypot(w.x-x,w.z-z)<.64);
 }
 function carContact(c,x,z,angle){
  const box=carShape(c,x,z,angle),co=Math.cos(angle),si=Math.sin(angle);
  for(const w of walkers){
   const dx=x-w.x,dz=z-w.z;
   if(Math.abs(dx)>4||Math.abs(dz)>4)continue;
   const lx=co*dx+si*dz,lz=-si*dx+co*dz;
   const px=box.w+.39-Math.abs(lx),pz=box.d+.39-Math.abs(lz);
   if(px<=0||pz<=0)continue;
   const nx=px<pz?Math.sign(lx)||1:0,nz=px<pz?0:Math.sign(lz)||1;
   const normal={x:nx*co-nz*si,z:nx*si+nz*co};
   const depth=Math.min(px,pz);
   const oldX=c.mesh.position.x-w.x,oldZ=c.mesh.position.z-w.z;
   const c0=Math.cos(c.heading),s0=Math.sin(c.heading);
   const oldDepth=Math.min(box.w+.39-Math.abs(c0*oldX+s0*oldZ),box.d+.39-Math.abs(-s0*oldX+c0*oldZ));
   if(oldDepth>depth+.00001)continue;
   return {kind:'character',actor:w.actor,normal,depth};
  }
  return null;
 }
 return {walkers,pool,preparePool,build,update,blocksPlayer,carContact,get baseline(){return baseline;}};
})();
const beforePromenadeHitboxes=initModelHitboxes;
initModelHitboxes=async function(){await campusPedestrians.preparePool();await beforePromenadeHitboxes();};
const beforePromenadeInit=initExpansion;
initExpansion=async function(){await beforePromenadeInit();await campusPedestrians.build();};
const beforePromenadeUpdate=updateExpansion;
updateExpansion=function(dt){beforePromenadeUpdate(dt);campusPedestrians.update(dt);};
const originalPedestrianWalk=characterCanWalk;
characterCanWalk=function(x,z){return originalPedestrianWalk(x,z)&&!campusPedestrians.blocksPlayer(x,z);};
const priorStreetCollision=queryVehicleCollision;
queryVehicleCollision=function(c,x,z,heading){return priorStreetCollision(c,x,z,heading)||campusPedestrians.carContact(c,x,z,heading);};
const priorStreetImpact=vehicleImpact;
vehicleImpact=function(car,hit,speed){
 const previous=car.lastImpact;
 priorStreetImpact(car,hit,speed);
 if(hit.actor?.promenade&&!hit.actor.ragdoll&&Math.abs(speed)>2&&previous!==car.lastImpact){
  beginRagdoll(hit.actor,new THREE.Vector3(-hit.normal.x*.72,1.2,-hit.normal.z*.72));
 }
};

