'use strict';
// Thirty-six ImageGen originals shared by every indoor level; atlas rendering keeps draw calls bounded.
const indoorArtwork=[],artworkRooms=[],campusArtBatches=[];
const wallImages=new Map();
function wallAtlas(url){
 const texture=new THREE.Texture();
 wallImages.set(texture,{url,retry:0});return texture;
}
function requestWallAtlas(texture,now){
 const job=wallImages.get(texture);
 if(!job||now<job.retry)return;
 wallImages.delete(texture);
 new THREE.ImageLoader().load(job.url,image=>{texture.image=image;texture.needsUpdate=true;},undefined,
  ()=>{job.retry=performance.now()+5000;wallImages.set(texture,job);});
}
let artCheckAt=0;
function showNearbyPaintings(){
 const now=performance.now();if(now<artCheckAt)return;artCheckAt=now+120;
 for(const {room,floor,mesh} of campusArtBatches){
  mesh.visible=Math.abs(playerPos.x-room.x)<room.w+9&&Math.abs(playerPos.z-room.z)<room.d+9&&Math.abs(hero.position.y-floor)<4;
  if(mesh.visible)requestWallAtlas(mesh.material.map,now);
 }
}
const artworkTitles=['观照','云山入怀','竹影','梅信','色彩构成','海河暮色','器与果','樱时','写生课堂','形与色','月海','向光而行','荷塘锦鲤','津门街景','知行合一','粉蓝奏鸣','几何静物','银杏','石膏像习作','星空旅人','远帆','蕨与花','朱墨','春日果园','青山','艺无止境','珊瑚构成','河桥晴日','梅香','画室','蓝印植物','校园晴光','流金','执笔','紫夜','静观万象'];
const framedStreet=makeStreet;makeStreet=async function(){await campusYield();await framedStreet();for(const g of buildings){if(campusBudgetExceeded())await campusYield();if(!g.userData.groundFloor||interiors.some(r=>r.group===g))continue;interiors.push({x:g.position.x,z:g.position.z,w:g.userData.width/2,d:g.userData.depth/2,name:g.userData.name+' · 开放展廊',group:g});}const atlas=wallAtlas('campus-wall-art.webp');atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;const atlas2=wallAtlas('campus-wall-art-2.webp');atlas2.colorSpace=THREE.SRGBColorSpace;atlas2.anisotropy=4;const atlas3=wallAtlas('campus-wall-art-3.webp');atlas3.colorSpace=THREE.SRGBColorSpace;atlas3.anisotropy=4;const paintMaterial=new THREE.MeshStandardMaterial({map:atlas,roughness:.92,emissive:0xffffff,emissiveMap:atlas,emissiveIntensity:.12}),mount=simple(0xeee8db,.95),groups=new Map(),seen=new Set;
 function addPainting(room,floor,index,matrix){
  const atlas=Math.floor(index/12),key=room.group.id+','+floor+','+atlas;
  if(!groups.has(key))groups.set(key,{room,floor,atlas,pieces:[]});
  groups.get(key).pieces.push({index,matrix});
 }
 function hang(room,floor,index,side,z,width,height,style,back=false){const g=new THREE.Group;g.userData.noAutoCollision=true;const low=room.index===0||room.index===11;const center=floor+(floor>1?2.03:back?2.13:low?3.18:3.30);g.position.set(back?side*room.w*.55:side*(room.w-.40),center,back?-room.d+.40:z);g.rotation.y=back?0:-side*Math.PI/2;room.group.add(g);window.campusFrames.seatOnWall(g,width+.10,height+.10);box(width+.10,height+.10,.055,mount,0,0,0,g);window.campusFrames?.mount(g,width+.10,height+.10,style===2?'prism':'museum',.048,.065);g.updateWorldMatrix(true,false);const transform=new THREE.Matrix4().compose(new THREE.Vector3(0,0,.045),new THREE.Quaternion,new THREE.Vector3(width,height,1));addPainting(room,floor,index,g.matrixWorld.clone().multiply(transform));indoorArtwork.push({room:room.name,group:room.group,floor,index,title:artworkTitles[index],position:g.getWorldPosition(new THREE.Vector3),width,height});}
 for(const room of interiors){if(campusBudgetExceeded())await campusYield();if(!room.group||seen.has(room.group))continue;seen.add(room.group);const lift=lifts.find(l=>l.room.group===room.group),levels=lift?lift.levels:[.2],serial=artworkRooms.length;const theme=room.name.includes('影院')?[10,19,9,15,5,13,22,4]:room.name.includes('书')?[0,11,14,1,2,17,20,21]:room.name.includes('美术馆')?[1,4,5,8,12,13,18,22]:room.group.userData.shopName?[6,7,9,3,15,16,17,23]:[0,2,8,11,14,18,12,23];artworkRooms.push({name:room.name,group:room.group,levels:[...levels]});for(let level=0;level<levels.length;level++){if(campusBudgetExceeded())await campusYield();for(let side of [-1,1]){if(campusBudgetExceeded())await campusYield();for(let j=0;j<3;j++){if(campusBudgetExceeded())await campusYield();const slot=j+(side>0?3:0),index=(serial%3===1?24+(slot+level*3+serial)%12:theme[(slot+level*3+serial)%theme.length]);const museumLobby=level===0&&side<0&&room.name.includes('美术馆');
 const zz=museumLobby?[-.72,-.41,.60][j]*room.d:side<0?(j-1)*Math.min(room.d*.45,4.0):[-.12,.17,.44][j]*Math.min(room.d,9);const height=levels[level]>1?1.25:(room.index===0||room.index===11)?.75:1.0,width=height*(index===4||index===9?1.1:.75);hang(room,levels[level],index,side,zz,width,height,(serial+slot+level)%3);}}}}
 // Fit the blank rear walls and both sides of museum partition walls as well.
 for(const room of interiors){if(campusBudgetExceeded())await campusYield();for(const side of [-1,1]){if(campusBudgetExceeded())await campusYield();hang(room,.2,24+(artworkRooms.findIndex(r=>r.group===room.group)*2+(side>0?1:0))%12,side,0,.95,1.2,1,true);}if(room.name.includes('美术馆'))for(const z of [-3,3,9]){if(campusBudgetExceeded())await campusYield();const n=indoorArtwork.length,index=24+n%12,g=new THREE.Group;g.position.set(.14,1.9,z);g.rotation.y=Math.PI/2;room.group.add(g);window.campusFrames.seatOnWall(g,1.15,1.5);box(1.15,1.5,.04,mount,0,0,0,g);window.campusFrames?.mount(g,1.15,1.5,'museum',.04,.06);g.updateWorldMatrix(true,false);addPainting(room,.2,index,g.matrixWorld.clone().multiply(new THREE.Matrix4().makeTranslation(0,0,.035)).multiply(new THREE.Matrix4().makeScale(1.05,1.4,1)));indoorArtwork.push({room:room.name,group:room.group,floor:.2,index,position:g.getWorldPosition(new THREE.Vector3),width:1.05,height:1.4});}}
 const artMaterials=[atlas,atlas2,atlas3].map(map=>{
  const material=paintMaterial.clone();material.map=material.emissiveMap=map;return material;
 });
 const quad=new THREE.PlaneGeometry(1,1),v=new THREE.Vector3();
 for(const {room,floor,atlas,pieces} of groups.values()){
  if(campusBudgetExceeded())await campusYield();
  const positions=[],normals=[],uvs=[],indices=[];
  for(const {index,matrix} of pieces){
   const first=positions.length/3,col=index%4,row=Math.floor(index%12/4);
   for(let k=0;k<4;k++){
    v.fromBufferAttribute(quad.attributes.position,k).applyMatrix4(matrix);positions.push(v.x,v.y,v.z);
    v.set(0,0,1).transformDirection(matrix);normals.push(v.x,v.y,v.z);
    uvs.push(col/4+.0015+quad.attributes.uv.getX(k)*.247,(2-row)/3+.0015+quad.attributes.uv.getY(k)*(1/3-.003));
   }
   for(const k of quad.index.array)indices.push(first+k);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeBoundingSphere();
  const mesh=new THREE.Mesh(geo,artMaterials[atlas]);mesh.visible=false;mesh.userData.noAutoCollision=true;
  scene.add(mesh);campusArtBatches.push({room,floor,mesh});
 }
 quad.dispose();
 await window.campusFrames?.build();
};
