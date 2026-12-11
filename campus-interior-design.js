'use strict';

// Fit the registered rooms after architectural walls, exhibits and shop counters are in place.
const campusInteriorDesign = (() => {
 const levels=[], pending=[];
 const oak=0, felt=1, glaze=2, paper=3;
 const ink=0x393c3a, brass=0xbe9861, charcoal=0x504d46, shell=0xe4d9c8;
 const bookColors=[0x465c69,0x9f5141,0xb69560,0x51716a,0xd6c6ac];
 const unit=new THREE.BoxGeometry(1,1,1), drum=new THREE.CylinderGeometry(.5,.5,1,16);
 const ring=new THREE.TorusGeometry(.37,.103,8,28);
 const pleat=new THREE.ConeGeometry(.50,1,6,1,false,Math.PI/6);
 function turned(profile){
  return new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),18);
 }
 const vase=turned([[.02,0],[.24,.01],[.34,.14],[.49,.44],[.42,.63],[.20,.81],[.18,.98],[.21,1],[.15,1],[.14,.90]]);
 const bowl=turned([[.02,0],[.20,.01],[.23,.15],[.44,.62],[.5,.97],[.47,1],[.38,.54],[.16,.15],[.02,.14]]);
 const transform=new THREE.Object3D(), matrix=new THREE.Matrix4(), normal=new THREE.Matrix3();
 const p=new THREE.Vector3(), n=new THREE.Vector3(), color=new THREE.Color();
 let plain,finished;
 function defineMaterials(){
  plain=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78});
  const texture=new THREE.TextureLoader().load('campus-interior-finishes-v30.webp');
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  finished=new THREE.MeshStandardMaterial({map:texture,vertexColors:true,roughness:.78});
 }
 function classify(room,i,storey){
  if(room.name.includes('美术馆'))return 'museum';
  if(room.index===0)return 'studio';
  if(storey && /影院/.test(room.name))return 'archive';
  if(/影院|放映/.test(room.name))return 'cinema';
  if(/书/.test(room.name))return 'bookshop';
  if(/陶|手作|材料/.test(room.name))return 'ceramics';
  if(/纸|文创/.test(room.name))return 'prints';
  if(/画材|工坊/.test(room.name))return 'studio';
  if(/艺术展|画廊/.test(room.name))return 'gallery';
  return ['archive','gallery','studio'][i%3];
 }
 // The finish atlas stays resident once. Batch all pieces on a floor into at most two draws.
 function builder(room,floor){
  const group=new THREE.Group();group.position.set(room.x,floor,room.z);
  group.userData.noAutoCollision=true;scene.add(group);
  const buffers=Array.from({length:2},()=>({pos:[],norm:[],tint:[],uv:[],indices:[]}));
  let parent=new THREE.Matrix4();
  function place(x,y,z,rotation,draw){
   const saved=parent;
   parent=new THREE.Matrix4().makeRotationY(rotation);parent.setPosition(x,y,z);parent.premultiply(saved);
   draw();parent=saved;
  }
  function piece(geo,x,y,z,w,h,d,tint,sector=-1,rx=0,ry=0,rz=0){
   transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.rotation.set(rx,ry,rz);transform.updateMatrix();
   matrix.multiplyMatrices(parent,transform.matrix);normal.getNormalMatrix(matrix);
   const out=buffers[sector<0?0:1], start=out.pos.length/3;
   const attr=geo.attributes,offsetX=(sector%2)*.5,offsetY=sector<2?.5:0;
   color.setHex(tint);
   for(let i=0;i<attr.position.count;i++){
    p.fromBufferAttribute(attr.position,i).applyMatrix4(matrix);n.fromBufferAttribute(attr.normal,i).applyNormalMatrix(normal);
    out.pos.push(p.x,p.y,p.z);out.norm.push(n.x,n.y,n.z);out.tint.push(color.r,color.g,color.b);
    if(sector>=0)out.uv.push(offsetX+.006+.488*attr.uv.getX(i),offsetY+.006+.488*attr.uv.getY(i));
   }
   for(let j=0;j<geo.index.count;j++)out.indices.push(start+geo.index.getX(j));
  }
  function box(x,y,z,w,h,d,tint,sector=-1,rx=0,ry=0,rz=0){piece(unit,x,y,z,w,h,d,tint,sector,rx,ry,rz);}
  function complete(){
   buffers.forEach((out,i)=>{
    if(!out.indices.length)return;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(out.pos,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(out.norm,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(out.tint,3));
    if(i)g.setAttribute('uv',new THREE.Float32BufferAttribute(out.uv,2));
    g.setIndex(out.indices);g.computeBoundingSphere();
    const m=new THREE.Mesh(g,i?finished:plain);m.receiveShadow=true;m.matrixAutoUpdate=false;group.add(m);
   });
  }
  return {group,place,piece,box,complete};
 }
 function walls(room,floor,b,theme,wallMeshes){
  // Pick the inner lining of each real, uninterrupted side wall. A west-facing museum
  // entrance is split into short walls and is intentionally excluded by the length test.
  for(const side of [-1,1]){
   const walls=wallMeshes.filter(o=>{
    const g=o.geometry?.parameters;return o.geometry?.type==='BoxGeometry'&&
     Math.abs(o.position.x-side*room.w)<.48&&g.width<.60&&g.depth>=2*room.d-.8&&
     o.position.y-g.height/2<=floor+.24&&o.position.y+g.height/2>=floor+2.5;
   });
   if(!walls.length)continue;
   const x=side*Math.min(...walls.map(o=>side*o.position.x-o.geometry.parameters.width/2));
   const length=Math.min(...walls.map(o=>o.geometry.parameters.depth))-.24;
   const count=Math.max(2,Math.ceil(length/(theme==='cinema'?1.06:1.75))),bay=length/count;
   const sectors={cinema:felt,ceramics:glaze,studio:oak,archive:oak,prints:paper,bookshop:oak,museum:paper,gallery:paper};
   const sector=sectors[theme], cinema=theme==='cinema';
   const height=cinema?2.39:theme==='museum'?.82:theme==='gallery'?.76:1.02;
   for(let i=0;i<count;i++){
    const z=-length/2+(i+.5)*bay;
    b.box(x-side*.019,.10+height/2,z,.036,height,bay-(cinema?.075:.012),0xffffff,sector);
    if(cinema) {
     b.box(x-side*.046,.32,z,.026,.035,bay*.62,brass);
     if(i%2===0)b.box(x-side*.050,height-.08,z,.032,.055,bay*.68,brass);
    }
   }
   b.box(x-side*.035,height+.13,0,.065,.045,length,cinema?ink:brass);
  }
 }
 function book(b,x,y,z,w,h,d,c,angle=0){
  b.place(x,y,z,angle,()=>{
   b.box(0,h/2,0,w-.022,h-.018,d-.020,shell);
   b.box(0,h-.007,0,w,.014,d,c);b.box(0,.007,0,w,.014,d,c);
   b.box(-w/2+.012,h/2,0,.024,h,d,c);
   b.box(-w*.23,h+.001,-d*.10,w*.24,.003,d*.18,0xe3d4b3);
  });
 }
 function foldedMap(b){
  // Three joined concertina leaves and one indigo printing block.
  for(let i=0;i<3;i++){
   const a=(i===1?-1:1)*.32;
   b.box(-.61+i*.28,.115,0,.30,.023,.38,shell,paper,0,0,a);
   b.box(-.61+i*.28,.14,-.04,.19,.008,.16,[0xb45a40,0x466975,0xb39e75][i],-1,0,0,a);
  }
  b.box(.49,.06,.02,.55,.12,.32,ink);b.box(.49,.139,.03,.41,.04,.21,0xb5a17c,oak);
 }
 function stillLife(b,variant){
  const colors=[0x5c8785,0xc5ae8f,0x9d604b];
  b.piece(vase,-.53,0,-.02,.38,.52,.38,colors[variant%3]);
  b.piece(vase,.09,0,-.04,.29,.32,.29,colors[(variant+1)%3]);
  b.piece(bowl,.57,0,.03,.39,.17,.39,colors[(variant+2)%3]);
 }
 function library(b,seed){
  for(let i=0;i<3;i++)book(b,-.54,i*.077,0,.58,.077,.38,bookColors[(seed+i)%5],(i-1)*.07);
  b.box(.34,.13,-.03,.58,.055,.36,brass,-1,-.40);
  b.box(.34,.22,0,.55,.055,.32,bookColors[(seed+2)%5],-1,-.40);
  for(const sign of [-1,1])b.box(.34+sign*.13,.251,.016,.25,.028,.28,shell,paper,-.40,0,sign*.075);
 }
 function maquette(b){
  b.box(0,.026,0,1.62,.052,.59,0xbea17f,oak);
  b.box(-.29,.075,0,.80,.06,.47,0x849e93);
  for(let i=0;i<4;i++)b.box(-.61+i*.2,.175,-.12,.035,.20,.22,0xecddbb);
  b.box(-.31,.302,-.12,.80,.056,.29,shell);
  b.box(.38,.19,0,.38,.28,.34,0xb57559);
  b.box(.38,.35,0,.45,.047,.42,shell);
  for(let i=0;i<3;i++)b.piece(drum,-.46+i*.21,.14,.17,.10,.17,.10,[0x81926c,0x597b6a,0x98a079][i]);
 }
 function sculpture(b,variant){
  b.box(0,.032,0,.69,.064,.46,ink);
  if(variant%3===0){
   b.piece(pleat,-.11,.25,0,.47,.39,.44,0xc0ad94,-.03,.5,.08);
   b.piece(ring,-.05,.60,0,.61,.62,.58,0x48817c,.17,.34,-.22);
  }else{
   b.piece(ring,-.085,.38,0,.79,.85,.72,variant%2?brass:0xa76a50,-.1,.52,-.22);
   b.piece(ring,.17,.35,.02,.65,.72,.68,variant%2?0x5c7d77:0xc7b794,.12,-.65,.31);
  }
 }
 function samples(b){
  for(let i=0;i<4;i++){
   b.box(-.58+i*.36,.103,-.02,.33,.17,.32,0xffffff,i);
   b.box(-.58+i*.36,.012,.22,.20,.022,.085,shell,paper);
  }
 }
 function display(b,theme,seed){
  if(theme==='studio')maquette(b);
  else if(theme==='ceramics')stillLife(b,seed);
  else if(theme==='bookshop'||theme==='archive')library(b,seed);
  else if(theme==='prints')foldedMap(b);
  else if(theme==='gallery'||theme==='museum')sculpture(b,seed);
  else samples(b);
 }
 function cabinetSlot(room,floor){
  const cabinetDepth=.62,cabinetLength=2.04;
  for(const zRatio of [.56,-.55,.78,-.78,.30,-.31,0])for(const side of [-1,1]){
   const x=side*(room.w-.40-cabinetDepth/2),z=room.d*zRatio;
   if(Math.abs(z)+cabinetLength/2>room.d-.50)continue;
   const wx=room.x+x,wz=room.z+z;
   // Reserve clearance in front of the display and around both ends. Keep
   // original quest access and visitors' existing conversation positions.
   const frontX=wx-side*.27;
   if(colliders.some(c=>(c.minY??0)<floor+1.72&&(c.maxY??Infinity)>floor+.15&&
    Math.abs(frontX-c.x)<c.w+cabinetDepth/2+.25&&Math.abs(wz-c.z)<c.d+cabinetLength/2+.24))continue;
   if(hotspots.some(h=>Math.abs((h.floorY??.2)-floor)<1.7&&Math.abs(wx-h.x)<1.20&&Math.abs(wz-h.z)<2.0))continue;
   if(lifeSpecs.some(s=>Math.abs(s.y-floor)<1.7&&Math.abs(wx-s.x)<1.05&&Math.abs(wz-s.z)<1.8))continue;
   if(indoorArtwork.some(a=>a.group===room.group&&a.position.y-a.height/2<floor+1.52&&a.position.y+a.height/2>floor+.55&&
    Math.abs(wx-a.position.x)<1.3&&Math.abs(wz-a.position.z)<cabinetLength/2+a.width*.5))continue;
   return {x,z,side};
  }
 }
 function fitCabinet(room,floor,b,theme,slot,seed){
  const {x,z,side}=slot;
  b.place(x,0,z,-side*Math.PI/2,()=>{
   // A shadow gap below the oak case and rebated drawer fronts give it real depth.
   b.box(0,.12,0,1.78,.20,.48,charcoal);
   if(theme==='museum'||theme==='gallery'){
    b.box(0,.52,0,1.86,.67,.54,theme==='museum'?0xc3b8a2:0x5e716e);
    b.box(0,.852,0,2.0,.033,.60,brass);
   }else if(theme==='bookshop'){
    b.box(0,.52,-.25,1.94,.66,.08,ink);
    for(const dx of [-.94,0,.94])b.box(dx,.52,.01,.06,.65,.54,0xe5d4b9,oak);
    b.box(0,.225,0,1.97,.08,.58,0xe5d4b9,oak);
    for(let k=0;k<14;k++){
     const dx=-.84+k*.106+(k>=7?.18:0),h=.25+(k*7%11)*.017;
     b.box(dx,.266+h/2,.053,.088,h,.28,bookColors[(k+seed)%5]);
     b.box(dx,.31,.196,.06,.016,.005,brass);
    }
   }else b.box(0,.53,0,1.97,.65,.58,0xe5d4b9,oak);
   const drawer=theme==='studio'||theme==='prints'||theme==='archive';
   if(drawer)for(let i=0;i<3;i++){
    b.box(0,.33+i*.19,.299,1.85,.163,.023,0xc0a886,oak);
    for(const sign of [-1,1])b.box(sign*.51,.34+i*.19,.324,.145,.019,.031,brass);
   }
   else if(theme==='ceramics')for(const sign of [-1,1])b.box(sign*.48,.53,.30,.91,.56,.024,0xaacea8,glaze);
   b.box(0,.89,0,2.04,.075,.62,shell,theme==='museum'?paper:oak);
   b.place(0,.928,0,0,()=>display(b,theme,seed));
  });
  return {x:room.x+x,y:floor+1.04,z:room.z+z};
 }
 function cinema(room,b){
  // Side bolsters stand inside the existing seat collision footprints.
  for(let row=0;row<3;row++)for(const sign of [-1,1])for(let col=0;col<3;col++){
   const x=sign*(1.5+col*1.25),z=-1+row*1.8;
   // Existing seat at world y=.65, and the local floor begins at .20.
   for(const side of [-1,1])b.box(x+side*.403,.63,z+.01,.086,.12,.52,0x9e7963,oak);
   b.box(x,.88,z+.305,.69,.30,.036,0xba7a68,felt);
  }
  const ceiling=4.48;
  for(const side of [-1,1]){
   const x=side*room.w*.67;
   b.box(x,ceiling-.20,-.20,.13,.39,.13,charcoal);
   b.box(x,ceiling-.50,-.20,.44,.32,.70,ink);
   b.piece(drum,x,ceiling-.50,-.57,.20,.08,.20,0xb6a27f,-1,Math.PI/2);
  }
 }
 function studioLamp(b,x,z){
  b.piece(drum,x,.026,z,.20,.052,.20,ink);
  b.box(x,.25,z,.032,.44,.032,brass);
  b.box(x+.075,.47,z,.19,.027,.032,brass,-1,0,0,.14);
  b.piece(drum,x+.17,.445,z,.12,.08,.12,ink);
 }
 function foldedPaperMobile(b){
  // A studio study suspended over the permanent central table, above visitors' reach.
  b.box(-2,3.76,-1,3.22,.045,.08,brass);
  for(let i=0;i<5;i++){
   const x=-3.36+i*.68,drop=.15+.19*Math.sin(i*.87)**2;
   b.box(x,3.75-drop/2,-1,.014,drop,.014,brass);
   const y=3.75-drop-.12,angle=.12+i*.29;
   b.piece(pleat,x,y,-1,.71,.26,.46,i%2?0xf2e5cd:0xfff4d8,paper,0,angle);
   b.piece(pleat,x,y-.215,-1,.71,.17,.46,i%2?0xba866b:0xcabb91,paper,0,angle,Math.PI);
  }
 }
 function fitUpper(room,floor,b,theme,storey,seed){
  const x=-room.w*.44,top=.84;
  const mode=theme==='studio'?['studio','prints','archive','ceramics'][(storey-1)%4]:theme;
  b.place(x,top,0,0,()=>{
   display(b,mode,seed+storey);
   if(theme==='studio'||theme==='archive'||theme==='bookshop')studioLamp(b,.95,-.34);
  });
  return {x:room.x+x,y:floor+1,z:room.z};
 }
 async function build(){
  defineMaterials();const visited=new Set();
  for(const [i,room] of interiors.entries()){
   if(!room.group||visited.has(room.group))continue;
   visited.add(room.group);
   const floors=lifts.find(l=>l.room.group===room.group)?.levels||[.2];
   const wallMeshes=room.group.children.filter(o=>o.geometry?.type==='BoxGeometry'&&o.geometry.parameters.width<.60&&o.geometry.parameters.depth>=room.d*2-.8);
   for(const [storey,floor] of floors.entries()){
    if(campusBudgetExceeded())await campusYield();
    const theme=classify(room,i,storey);
    const slot=!storey&&theme!=='cinema'?cabinetSlot(room,floor):null;
    if(slot)wallCollider(room.x+slot.x,room.z+slot.z,.64,2.06,'室内陈列柜',floor,1.53);
    pending.push({room,i,storey,floor,theme,wallMeshes,slot});
   }
  }
 }
 function furnish({room,i,storey,floor,theme,wallMeshes,slot}){
    const b=builder(room,floor);
    b.group.name=room.name+' · '+(storey+1)+'F 室内陈设';
    b.group.userData.interiorTheme=theme;b.group.userData.roomName=room.name;
    walls(room,floor,b,theme,wallMeshes);
    let focus;
    if(storey)focus=fitUpper(room,floor,b,theme,storey,i);
    else if(theme==='cinema'){
     cinema(room,b);focus={x:room.x+3,y:floor+.9,z:room.z-.8};
    }else{
     if(slot)focus=fitCabinet(room,floor,b,theme,slot,i);
     else if(room.group.userData.shopName){
      const outer=room.group.userData.districtInfill;
      const x=outer?-1:-2.5,z=outer?-room.d*.42:-1.5,y=outer?.956:.903;
      b.place(x+.64,y,z,0,()=>book(b,0,0,0,.43,.065,.27,bookColors[i%5],.085));
      focus={x:room.x+x+.64,y:floor+y,z:room.z+z};
     }
    }
    if(!storey&&room.index===0)foldedPaperMobile(b);
    b.complete();
    levels.push({room,floor,theme,focus:focus||{x:room.x-room.w+.4,y:floor+.82,z:room.z},group:b.group});

 }
 let last=-1;
 function visibility(force=false){
  const now=performance.now();
  if(!force && now-last<200)return;
  last=now;
  const px=playerPos.x,pz=playerPos.z,py=typeof hero==='undefined'||!hero?.position ? .2:hero.position.y;
  let next=-1,nearest=Infinity;
  for(let i=0;i<pending.length;i++){
   const {room,floor}=pending[i];
   if(Math.abs(py-floor)>4.1)continue;
   const dx=Math.max(0,Math.abs(px-room.x)-room.w),dz=Math.max(0,Math.abs(pz-room.z)-room.d);
   const distance=dx*dx+dz*dz+.1*Math.abs(py-floor);
   if(distance<18*18&&distance<nearest){nearest=distance;next=i;}
  }
  if(next>=0)furnish(pending.splice(next,1)[0]);
  for(const {room,floor,group} of levels){
   const dx=Math.max(0,Math.abs(px-room.x)-room.w),dz=Math.max(0,Math.abs(pz-room.z)-room.d);
   group.visible=dx*dx+dz*dz<20*20 && (floor<=1||Math.abs(py-floor)<4.1);
  }
 }
 return {build,visibility,levels};
})();
const priorInteriorDesignStreet=makeStreet;
makeStreet=async function(){await priorInteriorDesignStreet();await campusInteriorDesign.build();};
const priorInteriorDesignFrame=updateExpansion;
updateExpansion=function(dt){priorInteriorDesignFrame(dt);campusInteriorDesign.visibility();};

