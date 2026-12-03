'use strict';
// The real-time lights are shared by nearby fixtures. Storey selection keeps light
// on the occupied floor when the lift serves several rooms at the same coordinates.
const campusRoomLighting = (() => {
 const sources = [], lamps = [], byRoom = new Map();
 const warm = 0xffe2bc, daylight = 0xfff2df;
 let nextRefresh = 0, lastRoom = null, lastFloor = -1;

 function register(x,y,z,color,power,range,room=null,level=0) {
  const source={position:new THREE.Vector3(x,y,z),color,power,range,room,level};
  sources.push(source);
  if(room)byRoom.get(room).push(source);
 }
 function prepare() {
  if(lamps.length)return;
  const original=[];
  scene.updateWorldMatrix(false,true);
  scene.traverse(o=>{if(o.isPointLight)original.push(o);});
  for(const l of original){
   const p=l.getWorldPosition(new THREE.Vector3());
   if(!interiors.some(r=>Math.abs(p.x-r.x)<r.w && Math.abs(p.z-r.z)<r.d))
    register(p.x,p.y,p.z,l.color.getHex(),l.intensity,l.distance||14);
   l.removeFromParent();
  }
  for(const room of interiors){
   if(byRoom.has(room.group))continue;
   byRoom.set(room.group,[]);
   const g=room.group,levels=lifts.find(l=>l.room.group===g)?.levels??[.2];
   const museum=room.name.includes('美术馆'), cinema=room.name.includes('影院');
   const work=room.index===0||room.index===11||/材料|画材|手作/.test(room.name);
   const shopTone=/书|陶|纸间/.test(room.name)?0xffd3a0:warm;
   for(let i=0;i<levels.length;i++){
    const y=levels[i];
    if(i){
     for(const dx of [-room.w*.56,0,room.w*.56])
      register(room.x+dx,y+3.04,room.z,work||museum?daylight:shopTone,work?16:13,9,g,i);
    }else if(museum){
     for(const dz of [-9,-3,3,9])register(room.x-.65,2.89,room.z+dz,0xffe6c8,11,7.5,g,i);
    }else if(cinema){
     for(const side of [-1,1])register(room.x+side*(room.w-1),2.02,room.z+.6,0xffb679,6.0,7,g,i);
    }else{
     for(const side of [-1,1])
      register(room.x+side*room.w*.53,3.09,room.z-room.d*.14,work?daylight:shopTone,work?18:13,10.5,g,i);
    }
   }
  }
  for(let i=0;i<(campusTouchDevice||campusLowQuality?2:3);i++){
   const lamp=new THREE.PointLight(0xffffff,0,12,2);lamp.name='室内展陈照明';
   scene.add(lamp);lamps.push(lamp);
  }
  update(true);
 }
 function update(force=false) {
  if(!lamps.length)return;
  const room=indoor?.group||null;
  const floor=room && currentStorey?.room.group===room ? currentStorey.index : 0;
  const now=performance.now();
  if(!force && room===lastRoom && floor===lastFloor && now<nextRefresh)return;
  nextRefresh=now+150;lastRoom=room;lastFloor=floor;
  const selected=[], candidates=byRoom.get(room)??sources;
  for(const f of candidates){
   if(f.level!==(room?floor:0))continue;
   const dx=f.position.x-playerPos.x,dz=f.position.z-playerPos.z,d2=dx*dx+dz*dz;
   if(d2>(f.range+5)**2)continue;
   const distance=d2-(lamps.some(l=>l.userData.fixture===f)?1.25:0);
   if(selected.length===lamps.length && distance>=selected[selected.length-1].distance)continue;
   const where=selected.findIndex(item=>distance<item.distance);
   selected.splice(where<0?selected.length:where,0,{f,distance});
   if(selected.length>lamps.length)selected.pop();
  }
  for(let i=0;i<lamps.length;i++){
   const l=lamps[i],f=selected[i]?.f;
   if(!f){l.userData.fixture=null;l.intensity=0;continue;}
   l.userData.fixture=f;l.position.copy(f.position);l.color.setHex(f.color);l.distance=f.range;
   l.intensity=f.power;
  }
 }
 return {prepare,update};
})();
const initWithRoomLighting=initExpansion;
initExpansion=async function(){await initWithRoomLighting();campusRoomLighting.prepare();};
const tickWithRoomLighting=updateExpansion;
updateExpansion=function(dt){tickWithRoomLighting(dt);campusRoomLighting.update();};

