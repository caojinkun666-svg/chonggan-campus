'use strict';
const landscapeMaterials=new Map;
function landscapeMaterial(i){if(landscapeMaterials.has(i))return landscapeMaterials.get(i);const t=new THREE.TextureLoader().load('campus-landscape-atlas.webp');t.colorSpace=THREE.SRGBColorSpace;t.repeat.set(.5,.5);t.offset.set(i%2*.5,i<2?.5:0);const m=new THREE.MeshStandardMaterial({map:t,roughness:.85});landscapeMaterials.set(i,m);return m}
const campusLandscapeBase=makeStreet;
makeStreet=async function(){await campusYield();await campusLandscapeBase();
 // Remove the original central bench, temporary gate, and sparse fence.
 for(const o of [...scene.children]){if(campusBudgetExceeded())await campusYield();if(o.isGroup&&Math.abs(o.position.x-14)<.01&&Math.abs(o.position.z+16)<.01)scene.remove(o);
 if(o.isMesh&&((Math.abs(o.position.z+6.4)<.03)||(Math.abs(o.position.z+6.8)<.03)||(o.position.x===14&&o.position.y===3.6&&Math.abs(o.position.z+6.9)<.03)))scene.remove(o);}
 const stone=landscapeMaterial(0),iron=simple(0x263a3b,.48,.65);
 // Gate rebuilt from the supplied photograph: two side pavilions, open centre.
 const gateStone=realisticMuseumMaterial(2);
 for(const side of [-1,1]){if(campusBudgetExceeded())await campusYield();const x=14+side*6.3;box(2.3,4.7,2.6,gateStone,x,2.55,-6.8);box(2.7,.32,3,gateStone,x,5.05,-6.8);wallCollider(x,-6.8,2.7,3,'实拍校门门房',.05,5.2);for(const along of [-.65,.65]){if(campusBudgetExceeded())await campusYield();cyl(.23,.28,4.15,gateStone,14+side*3.8,2.3,-6.8+along);}box(3.2,.38,3,gateStone,14+side*4.9,4.95,-6.8);}
 const plaqueCanvas=document.createElement('canvas');plaqueCanvas.width=256;plaqueCanvas.height=1024;const pc=plaqueCanvas.getContext('2d');pc.fillStyle='#b88e39';pc.font='bold 84px Microsoft YaHei';pc.textAlign='center';[...'天津美术学院'].forEach((c,i)=>pc.fillText(c,128,120+i*150));const plaqueTexture=new THREE.CanvasTexture(plaqueCanvas);plaqueTexture.colorSpace=THREE.SRGBColorSpace;plane(.65,2.9,new THREE.MeshStandardMaterial({map:plaqueTexture,transparent:true,roughness:.5}),20.32,2.8,-5.46,0);
 for(const [lo,hi] of [[-52,9.3],[18.7,54]]){if(campusBudgetExceeded())await campusYield();box(hi-lo,.45,.3,stone,(lo+hi)/2,.44,-6.5);for(let x=lo;x<hi;x+=.32){if(campusBudgetExceeded())await campusYield();cyl(.018,.018,1.4,iron,x,1.3,-6.5);mesh(new THREE.ConeGeometry(.045,.12,4),iron,x,2.06,-6.5);}for(const y of [.85,1.85]){if(campusBudgetExceeded())await campusYield();box(hi-lo,.045,.045,iron,(lo+hi)/2,y,-6.5);}for(let x=lo;x<hi;x+=5){if(campusBudgetExceeded())await campusYield();box(.3,1.95,.4,stone,x,1.2,-6.5);}wallCollider((lo+hi)/2,-6.5,hi-lo,.35,'校门围栏',.2,1.9);}
 buildTennisCourt();
 // Low planting beds, exhibition plinths and lamps occupy edges, not circulation.
 for(const [x,z,w,d] of [[-14,6,10,1.4],[32,7,12,1.4],[-51,32,2,18],[48,45,2,16],[14,-40,18,1.4]]){if(campusBudgetExceeded())await campusYield();box(w,.32,d,stone,x,.4,z);box(w-.2,.65,d-.2,landscapeMaterial(2),x,.86,z);wallCollider(x,z,w,d,'绿篱花池',.2,1.1);}
 for(const [x,z] of [[-43,8],[-23,8],[39,10],[23,43],[-10,34]]){if(campusBudgetExceeded())await campusYield();cyl(.045,.065,3.2,iron,x,1.8,z);mesh(new THREE.SphereGeometry(.18,12,10),new THREE.MeshStandardMaterial({color:0xffe9bd,emissive:0xffd39b,emissiveIntensity:.5}),x,3.45,z);}
 // Move the arrival point away from the sculpture's collision footprint.
 playerPos.x=14;playerPos.z=-12;
};
const landscapeMap=drawMap;drawMap=function(){landscapeMap();map.fillStyle='#527e79';map.fillRect(120-41*1.65,120-69*1.65,18*1.65,32*1.65);map.fillStyle='#173d41';map.font='10px Microsoft YaHei';map.fillText('网球场',54,35);};
const landscapePopulate=populate;populate=async function(){await campusYield();await landscapePopulate();playerPos.x=14;playerPos.z=-11;};
$('#home').onclick=()=>{
 if(driving)exitVehicle(true);
 if(heroActor?.ragdoll)finishRagdoll(heroActor.ragdoll);
 keys={};moving=false;grounded=true;jumpHeight=0;jumpVelocity=0;
 playerPos.x=14;playerPos.z=-11;yaw=0;
};

const campusMapBox = $('#mapbox');
const campusPlace = $('#campusPlace');
const campusTravel = $('#campusTravel');
let atlasDestinations;
function getCampusDestinations() {
 if (atlasDestinations) return atlasDestinations;
 if (!ready) return [];
 const places = [
  {id:'basketball', name:'篮球场边', x:-20.3, z:-22, yaw:-Math.PI/2},
  {id:'tennis', name:'网球场南门', x:-32, z:-35.8, yaw:0}
 ];
 const tower=hotspots.find(h=>h.id==='pagoda-stand');
 if(tower)places.push({id:'pagoda',name:'木塔展台',x:tower.x,z:tower.z,yaw:0});
 const entrances = [
  ['teaching','A楼入口',r=>r.index===0],
  ['museum','美术馆西门',r=>r.name.startsWith('天津美术学院美术馆')],
  ['cinema','短剧影院入口',r=>r.name.includes('短剧影院')],
  ['bookshop','艺术书店入口',r=>r.name.includes('艺术书店')]
 ];
 for (const [id,name,matches] of entrances) {
  const room = interiors.find(matches);
  if (!room) continue;
  const west = id === 'museum';
  places.push({id,name,x:west ? room.x-room.w-1.8 : room.x,z:west ? room.z : room.z+room.d+1.8,yaw:west ? Math.PI/2 : 0});
 }
 atlasDestinations = places;
 for (const place of places) campusPlace.add(new Option(place.name,place.id));
 return places;
}
function pickCampusPlace(id) {
 campusPlace.value=id;
 campusTravel.disabled=!campusPlace.value;
 if(ready)drawMap();
}
campusPlace.onchange=()=>pickCampusPlace(campusPlace.value);
function campusLanding(place) {
 // Search the entrance apron for standing room on the ground floor.
 const storey=currentStorey, height=jumpHeight;
 try {
  currentStorey=null; jumpHeight=0;
  const forwardX=Math.sin(place.yaw), forwardZ=-Math.cos(place.yaw);
  for(const back of [0,.8,1.6,2.4]) for(const side of [0,-.8,.8,-1.6,1.6]) {
   const x=place.x-forwardX*back-forwardZ*side, z=place.z-forwardZ*back+forwardX*side;
   if(canWalk(x,z) && !interiors.some(room=>Math.abs(room.x-x)<room.w+.3 && Math.abs(room.z-z)<room.d+.3)) return {x,z};
  }
  return null;
 } finally {currentStorey=storey;jumpHeight=height;}
}
campusTravel.onclick=()=>{
 const place=getCampusDestinations().find(item=>item.id===campusPlace.value);
 if(!place||panel.open)return;
 if(driving){toast('先停稳下车，再前往地图上的地点。');return;}
 if(liftJourney||heroActor?.ragdoll){toast('请等角色站稳后再出发。');return;}
 const arrival=campusLanding(place);
 if(!arrival){toast('入口附近暂时没有落脚处，稍后再试。');return;}
 if(sitting) releaseSeat();
 currentStorey=null; indoor=null; near=null; nearHotspot=null; nearVehicle=null; nearSeat=null;
 keys={}; moving=false; jumpHeight=0; jumpVelocity=0; grounded=true;
 playerPos.x=arrival.x; playerPos.z=arrival.z; yaw=place.yaw; hero.rotation.y=-yaw;
 campusMapBox.classList.remove('expanded'); $('#expandMap').focus({preventScroll:true});
 toast('已到达'+place.name);
};
campusMapBox.addEventListener('keydown',event=>{
 if(event.key==='Escape' && campusMapBox.classList.contains('expanded')){
  event.preventDefault();campusMapBox.classList.remove('expanded');$('#expandMap').focus();return;
 }
 // Let native select and button keyboard controls operate without moving the player.
 if(event.target.closest('#campusTrip') && event.key.toLowerCase()!=='m')event.stopPropagation();
});
function syncCampusMap() {
 const expanded=campusMapBox.classList.contains('expanded');
 $('#expandMap').setAttribute('aria-expanded',String(expanded));
 $('#expandMap').setAttribute('aria-label',expanded?'收起地图':'展开地图');
 if(expanded)getCampusDestinations();
 if(ready)drawMap();
}
new MutationObserver(syncCampusMap).observe(campusMapBox,{attributes:true,attributeFilter:['class']});
syncCampusMap();
