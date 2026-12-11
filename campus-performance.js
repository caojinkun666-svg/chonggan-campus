'use strict';
let campusBatchStats=null;
async function batchCampusStatic(){await campusYield();scene.updateMatrixWorld(true);const dynamicRoots=new Set([...actors.map(a=>a.group),...cars.map(c=>c.mesh),...palmLeaves,...festivalLights]),batches=new Map;
 const pending=[scene];while(pending.length){if(campusBudgetExceeded())await campusYield();const o=pending.pop();pending.push(...o.children);if(!o.isMesh||o.isSkinnedMesh||!o.visible||Array.isArray(o.material)||o.material.transparent||o.material.opacity<1)continue;let dynamic=false;for(let p=o;p;p=p.parent)if(dynamicRoots.has(p)||p.isBone||p.userData.dynamicCabin){dynamic=true;break;}if(dynamic)continue;
 const geometry=o.geometry;if(!geometry||!['BoxGeometry','CylinderGeometry','SphereGeometry','ConeGeometry'].includes(geometry.type))continue;
 const m=o.material,signature=[m.type,m.color?.getHex(),m.roughness,m.metalness,m.emissive?.getHex(),m.emissiveIntensity,m.side,m.map?.uuid,m.normalMap?.uuid,m.envMapIntensity].join(':');const position=new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);const cell=Math.floor(position.x/24)+','+Math.floor(position.z/24)+':';const key=cell+(geometry.type==='BoxGeometry'?'UnitBox':geometry.type+JSON.stringify(geometry.parameters))+signature+o.castShadow+o.receiveShadow;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o);}
 let removed=0,groups=0;for(const meshes of batches.values()){if(campusBudgetExceeded())await campusYield();if(meshes.length<3)continue;const instance=new THREE.InstancedMesh(meshes[0].geometry.type==='BoxGeometry'?new THREE.BoxGeometry(1,1,1):meshes[0].geometry,meshes[0].material,meshes.length);instance.castShadow=meshes[0].castShadow;instance.receiveShadow=meshes[0].receiveShadow;meshes.forEach((m,i)=>instance.setMatrixAt(i,m.geometry.type==='BoxGeometry'?m.matrixWorld.clone().multiply(new THREE.Matrix4().makeScale(m.geometry.parameters.width,m.geometry.parameters.height,m.geometry.parameters.depth)):m.matrixWorld));instance.instanceMatrix.needsUpdate=true;instance.computeBoundingSphere();scene.add(instance);for(const m of meshes){if(campusBudgetExceeded())await campusYield();m.removeFromParent();}removed+=meshes.length;groups++;}campusBatchStats={staticMeshes:removed,instanceGroups:groups};
}
// Sections run from nose to tail: z, width at the base, top height, width at the top.
function carShell(sections,base){
 const vertices=[],indices=[];
 for(const [z,half,top,cap] of sections)vertices.push(-half,base,z,-cap,top,z,cap,top,z,half,base,z);
 for(let i=1;i<sections.length;i++){
  const a=(i-1)*4,b=i*4;
  for(let j=0;j<4;j++){
   const k=(j+1)%4;indices.push(a+j,b+j,b+k,a+j,b+k,a+k);
  }
 }
 const end=(sections.length-1)*4;
 indices.push(0,1,2,0,2,3,end,end+2,end+1,end,end+3,end+2);
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}
const distantBody=carShell([[-2.14,.69,.53,.73],[-1.68,.94,.69,.88],[-.68,.96,.78,.92],[.64,.96,.80,.92],[1.69,.94,.75,.89],[2.13,.85,.63,.83]],.29);
const distantCabin=carShell([[-1.10,.77,.78,.73],[-.38,.77,1.15,.58],[.47,.76,1.18,.60],[1.22,.77,.80,.72]],.72);
function updateCarDetail(car,distance){
 // Hysteresis keeps the same silhouette and glazing when the player hovers at a boundary.
 const old=car.detailLevel;
 const full=campusLowQuality?21:36,medium=campusLowQuality?38:68;
 const level=car===driving||distance<full+(old===0?5:0)?0:
  distance<medium+(old===1?5:0)?1:distance<(old===2?124:120)?2:3;
 if(old===level)return;
 car.detailLevel=level;
 car.model.visible=level<=1;
 car.farModel.visible=level===2;
 for(const part of car.cabinDetails)part.visible=level===0;
 if(car.npcDriver)car.npcDriver.group.visible=level<=1;
}
function addCampusCarDetail(c){const g=new THREE.Group;g.userData.noAutoCollision=true;c.mesh.add(g);const body=new THREE.MeshLambertMaterial({color:c.bodyColor||0x71808a}),dark=new THREE.MeshLambertMaterial({color:0x253239});mesh(distantBody,body,0,0,0,g,false);mesh(distantCabin,dark,0,0,0,g,false);
 c.cabinDetails=[];c.model.traverse(part=>{
  if(part.isMesh&&part.visible&&!part.children.length&&/interior|steering|nuts|brake|carpet|wiper|leather/i.test(part.name))c.cabinDetails.push(part);
 });const tireGeo=new THREE.CylinderGeometry(.30,.30,.19,10);tireGeo.rotateZ(Math.PI/2);const tires=new THREE.InstancedMesh(tireGeo,dark,4);let j=0;for(const x of [-.87,.87]){for(const z of [-1.35,1.35]){tires.setMatrixAt(j++,new THREE.Matrix4().makeTranslation(x,.3,z));}}g.add(tires);c.farModel=g;g.visible=false;}
async function prepareSpawnView(){
 if(!renderer.extensions.has('KHR_parallel_shader_compile'))return;
 camera.updateMatrixWorld();scene.updateMatrixWorld(true);
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const samples=new THREE.Group(),seen=new Set();
 scene.traverseVisible(o=>{
  const m=o.material;
  if(!o.isMesh||!m||Array.isArray(m)||!m.visible||!frustum.intersectsObject(o))return;
  const key=[m.type,!!m.map,!!m.normalMap,!!m.emissiveMap,!!m.vertexColors,m.side,m.transparent,
   !!o.isSkinnedMesh,!!o.isInstancedMesh,!!o.instanceColor,!!m.clearcoat,!!m.flatShading].join(',');
  if(!seen.has(key)){seen.add(key);samples.add(o.clone(false));}
 });
 await renderer.compileAsync(samples,camera,scene);
}
const performantInit=initExpansion;
initExpansion=async function(){await campusYield();await performantInit();await fitCampusResidents();renderer.setPixelRatio(Math.min(devicePixelRatio,campusLowQuality?.8:1.1));sun.shadow.mapSize.set(campusTouchDevice?512:1024,campusTouchDevice?512:1024);await batchCampusStatic();for(const a of actors){if(campusBudgetExceeded())await campusYield();const update=a.group.updateMatrixWorld;a.group.updateMatrixWorld=function(force){if(a!==heroActor&&!a.ragdoll&&Math.hypot(this.position.x-playerPos.x,this.position.z-playerPos.z)>40)return;return update.call(this,force);};}renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;};

let qualityFrames=0,qualityTotal=0,qualityLast=0,qualityCount=0;
function adaptCampusResolution(now){
 const gap=now-qualityLast;qualityLast=now;
 if(gap<=0||gap>500){qualityTotal=qualityCount=0;return;}
 qualityTotal+=gap;qualityCount++;
 if(qualityTotal<750||qualityCount<6)return;
 const mean=qualityTotal/qualityCount,current=renderer.getPixelRatio();
 let next=current;
 if(mean>32)next=Math.max(campusLowQuality?.5:.75,current-(mean>55?.16:.08));
 if(mean<18)next=Math.min(campusLowQuality?.85:1.1,current+.035,devicePixelRatio);
 if(Math.abs(next-current)>.02)renderer.setPixelRatio(next);
 qualityTotal=qualityCount=0;
}
const qualityUpdate=updateExpansion;updateExpansion=function(dt){qualityUpdate(dt);if(++qualityFrames%4===0)renderer.shadowMap.needsUpdate=true;const now=performance.now();campusFrameStats(now);adaptCampusResolution(now);for(const c of cars){const distance=Math.hypot(c.mesh.position.x-playerPos.x,c.mesh.position.z-playerPos.z);if(c.farModel)updateCarDetail(c,distance);}if(makeWeather.rain&&indoor)makeWeather.rain.visible=false;};

const campusFrameSamples=[];let campusStatsLast=0;
function campusFrameStats(now){if(campusStatsLast&&now-campusStatsLast<1000)campusFrameSamples.push(now-campusStatsLast);campusStatsLast=now;if(campusFrameSamples.length>=120){const samples=campusFrameSamples.splice(0).sort((a,b)=>a-b);window.campusLoadState.performance={medianMs:+samples[Math.floor(samples.length*.5)].toFixed(1),p95Ms:+samples[Math.floor(samples.length*.95)].toFixed(1),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,actors:actors.length,vehicles:cars.length,quality:campusLowQuality?'流畅':'标准'};}}
addEventListener('DOMContentLoaded',()=>{const toolbar=document.querySelector('#toolbar');if(!toolbar)return;const b=document.createElement('button');b.id='campusQuality';b.textContent='画质：'+(campusLowQuality?'流畅':'标准');b.onclick=()=>{const url=new URL(location.href);url.searchParams.set('quality',campusLowQuality?'standard':'low');location.href=url.href;};toolbar.append(b);});
