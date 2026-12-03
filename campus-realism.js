'use strict';
const museumMaterialCache=new Map;
function realisticMuseumMaterial(index){if(museumMaterialCache.has(index))return museumMaterialCache.get(index);const t=new THREE.TextureLoader().load('campus-museum-atlas.webp');t.colorSpace=THREE.SRGBColorSpace;t.repeat.set(.5,.5);t.offset.set(index%2*.5,index<2?.5:0);const m=new THREE.MeshStandardMaterial({map:t,roughness:index===1?.25:.85,metalness:index===1?.3:0});museumMaterialCache.set(index,m);return m;}
const museumBuild=buildBuilding;
buildBuilding=function(x,z,w,d,h,color,name,index){if(!name.startsWith('办公楼'))return museumBuild(x,z,w,d,h,color,name,index);
 const group=new THREE.Group;group.position.set(x,0,z);scene.add(group);buildings.push(group);
 box(w,15,d,realisticMuseumMaterial(0),0,7.5,0,group);const glass=plane(d-2,11,realisticMuseumMaterial(1),-w/2-.03,7,0,0,group);glass.rotation.y=-Math.PI/2;
 // Model the tall entrance portal and projecting glass canopy.
 for(const dz of [-5,5])box(1.3,13,1.3,realisticMuseumMaterial(0),-w/2-1,6.5,dz,group);
 box(1.3,1.3,11.3,realisticMuseumMaterial(0),-w/2-1,12.4,0,group);
 const door=plane(4,3.2,realisticMuseumMaterial(3),-w/2-.06,1.8,0,0,group);door.rotation.y=-Math.PI/2;
 box(3.4,.12,9,materials.glass,-w/2-2,4.7,0,group);for(let k=0;k<6;k++)box(.045,.16,9,materials.darkMetal,-w/2-.5-k*.55,4.72,0,group);
 wallCollider(x,z,w,d,'天津美术学院美术馆 · 外观体量',.05,15);
 const sign=facadeSign('天津美术学院美术馆',x-w/2-1.1,3.8,z,6,-Math.PI/2);sign.scale.y=.45;
 return group;};
groundAt=function(x,z){if(interiors.some(r=>Math.abs(x-r.x)<r.w&&Math.abs(z-r.z)<r.d))return .2;if(buildings.some(b=>b.userData?.groundFloor&&Math.abs(x-b.position.x)<b.userData.width/2&&Math.abs(z-b.position.z)<b.userData.depth/2))return .2;
 if(Math.abs(x)<=110&&Math.abs(z)<6)return .215;
 if(Math.abs(z+80)<6||Math.abs(z-76)<6){if(Math.abs(x)<110)return .079;}
 if(Math.abs(Math.abs(x)-76)<6&&Math.abs(z-1)<87)return .075;
 if(Math.abs(z)<112.5&&(Math.abs(x+108)<6.5||Math.abs(x-104)<6.5))return .071;
 if(Math.abs(Math.abs(x)-76)>5.95&&Math.abs(Math.abs(x)-76)<7.65&&((z> -73&&z< -6)||(z>6&&z<69)))return .16;
 if(Math.abs(x)<60&&Math.abs(z)>=6&&Math.abs(z)<8)return Math.abs(x-14)<2.4 ? .218-(Math.abs(z)-6)*.083 : .32;
 if(Math.abs(x+32)<9&&Math.abs(z+53)<16)return Math.abs(x+32)<5.485&&Math.abs(z+53)<11.885?.245:.23;
 if(Math.abs(x+29)<7.5&&Math.abs(z+23)<12)return Math.abs(x+29)<6&&Math.abs(z+23)<10?.24:.23;
 return .05;};
let footFrame=0;
const footVertex=new THREE.Vector3;
function actorSoleHeight(a){if(!a.footSamples){a.footSamples=[];a.model.traverse(m=>{if(!m.isSkinnedMesh||!m.visible)return;const indices=m.geometry.getAttribute('skinIndex'),weights=m.geometry.getAttribute('skinWeight');if(!indices||!weights)return;const boneIds=new Set(m.skeleton.bones.map((b,i)=>/Foot|Toe/.test(b.name)?i:-1).filter(i=>i>=0)),vertices=[];for(let i=0;i<indices.count;i++){const ids=[indices.getX(i),indices.getY(i),indices.getZ(i),indices.getW(i)],ws=[weights.getX(i),weights.getY(i),weights.getZ(i),weights.getW(i)];if(ids.some((id,j)=>boneIds.has(id)&&ws[j]>.1))vertices.push(i);}if(vertices.length)a.footSamples.push({m,vertices});});}let minimum=Infinity;for(const {m,vertices} of a.footSamples)for(const i of vertices){m.getVertexPosition(i,footVertex);footVertex.applyMatrix4(m.matrixWorld);minimum=Math.min(minimum,footVertex.y);}return minimum;}
// Only the world-Y row of each skinning transform contributes to sole height.
// Subtract the actor's elevation so the same standing pose works on every floor.
function matchesStandingSole(a) {
 if (!a.standingSole) {
  const bones = new Set();
  for (const sample of a.footSamples) {
   for (const bone of sample.m.skeleton.bones) bones.add(bone);
  }
  a.standingSole = {bones: [...bones], rows: new Float64Array(bones.size * 4)};
 }
 const {bones, rows} = a.standingSole;
 let same = true, i = 0;
 for (const bone of bones) {
  const matrix = bone.matrixWorld.elements;
  for (let j = 1; j < 16; j += 4) {
   const value = matrix[j] - (j === 13 ? a.group.position.y : 0);
   if (Math.abs(value - rows[i]) > 1e-9) same = false;
   rows[i++] = value;
  }
 }
 return same;
}
function groundHeroSoles(a) {
 if (driving || jumpHeight > 0 || a.ragdoll || !a.model.visible) {
  a.lastSoleAction = null;
  return;
 }
 const action = a.actions[a.current];
 const settled = action?.isRunning() && action.getEffectiveWeight() === 1;
 const steadyIdle = settled && a.current === 'Idle';
 const sameAction = settled && a.lastSoleAction === action;
 const base = groundAt(a.group.position.x, a.group.position.z);
 // Keep the established mobile cadence for continuous walking and running.
 if (!steadyIdle && sameAction && campusTouchDevice && footFrame % 3 !== 0) {
  a.group.position.y = base + a.soleOffset;
  return;
 }
 a.group.updateMatrixWorld(true);
 const samePose = steadyIdle && a.footSamples && matchesStandingSole(a);
 if (!sameAction || !samePose) {
  const minimum = actorSoleHeight(a);
  if (!Number.isFinite(minimum)) { a.lastSoleAction = null; return; }
  a.soleOffset = a.group.position.y - minimum;
  // The first precise sample builds the mesh and bone lists.
  if (steadyIdle && !a.standingSole) matchesStandingSole(a);
 }
 a.lastSoleAction = settled ? action : null;
 a.group.position.y = base + a.soleOffset;
 a.group.updateMatrixWorld(true);
}
function seatFeetOnGround() {
 footFrame++;
 for (let i = 0; i < actors.length; i++) {
  const a = actors[i];
  if (a === heroActor) { groundHeroSoles(a); continue; }
  if (!a.model.visible || a.ambient || a === driverActor || a.ragdoll) continue;
  if (footFrame % actors.length !== i) continue;
  a.group.updateMatrixWorld(true);
  const minimum = actorSoleHeight(a);
  if (Number.isFinite(minimum)) {
   a.group.position.y += baseLevelGround(a.group.position.x, a.group.position.z) - minimum;
   a.group.updateMatrixWorld(true);
  }
 }
}
const museumMap=drawMap;drawMap=function(){museumMap();map.fillStyle='#173d41';map.font='10px Microsoft YaHei';map.fillText('美术馆',190,80);};
