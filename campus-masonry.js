'use strict';

// Shared, closed solids. Group static instances in city blocks for frustum culling.
const campusMasonry=(()=>{
 const cells=new Map(),transform=new THREE.Object3D(),identity=new THREE.Quaternion();
 const unit=new THREE.BufferGeometry().copy(new THREE.BoxGeometry(1,1,1));
 const glassUnit=unit.clone(),rgba=[];
 for(let i=0;i<glassUnit.attributes.position.count;i++){
  const top=glassUnit.attributes.position.getY(i)>0;
  rgba.push(top?.95:.48,top?1:.58,top?1:.61);
 }
 glassUnit.setAttribute('color',new THREE.Float32BufferAttribute(rgba,3));
 const bark=new THREE.BufferGeometry().copy(new THREE.CylinderGeometry(.66,1,1,7));
 function blossomSprig(distant=false){
  const xyz=[],colors=[],petals=[0xd68d9f,0xf0b4c2,0xf6d5d6,0xe5a6b7,0xf4c8cf],greens=[0x778859,0x8e9a68,0x9c9971];
  const point=(x,y,z)=>new THREE.Vector3(x,y,z);
  function tri(a,b,c,tint){
   const color=new THREE.Color(tint);
   for(const p of [a,b,c]){xyz.push(p.x,p.y,p.z);colors.push(color.r,color.g,color.b);}
  }
  let seed=1127;
  function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  for(let stem=0;stem<(distant?4:6);stem++){
   const direction=stem*2.4,r=.31+.43*rnd();
   const tip=point(Math.cos(direction)*r,.35+.60*rnd(),Math.sin(direction)*r);
   const side=point(-Math.sin(direction),0,Math.cos(direction));
   tri(side.clone().multiplyScalar(.015),side.clone().multiplyScalar(-.015),tip,0x735747);
   for(let k=0;k<4;k+=distant?2:1){
    const center=tip.clone().multiplyScalar(.35+k*.18);
    center.addScaledVector(side,(k%2?1:-1)*(.08+.11*rnd()));
    const row=point(Math.cos(direction+.65*rnd()),.28+rnd()*.62,Math.sin(direction)).normalize();
    const up=side.clone().cross(row).normalize(),size=.069+.065*rnd();
    for(let petal=0;petal<5;petal++){
     const angle=petal*Math.PI*2/5,ray=row.clone().multiplyScalar(Math.cos(angle)).addScaledVector(up,Math.sin(angle));
     const spread=row.clone().multiplyScalar(-Math.sin(angle)).addScaledVector(up,Math.cos(angle));
     const outer=center.clone().addScaledVector(ray,size),shoulder=center.clone().addScaledVector(ray,size*.64);
     outer.y+=size*.27;
     const a=shoulder.clone().addScaledVector(spread,size*.41),b=shoulder.clone().addScaledVector(spread,-size*.41);
     const tint=petals[(stem+k+(petal===0?1:0))%petals.length];
     if(distant)tri(center,b,outer,tint);
     else {tri(center,b,a,tint);tri(a,b,outer,tint);}
    }
    if(k%2===0){
     const end=center.clone().addScaledVector(side,.30).addScaledVector(row,.14);
     const mid=center.clone().lerp(end,.55);
     tri(center,mid.clone().addScaledVector(up,.056),end,greens[(stem+k)%3]);
     tri(center,end,mid.clone().addScaledVector(up,-.062),greens[(stem+k+1)%3]);
    }
   }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();return geo;
 }
 const palette={
  limestone:{stone:0xd7c9ae,cap:0xe9dfc9,base:0xb3a38f,frame:0x645b51,glass:0x738c92},
  brick:{stone:0xa3745c,cap:0xe1c5a6,base:0x835d48,frame:0x60483b,glass:0x83928b},
  museum:{stone:0xc4bdb0,cap:0xe2dbcb,base:0xa49c8e,frame:0x515a58,glass:0x839b9d}
 };
 const reflection=document.createElement('canvas');reflection.width=128;reflection.height=160;
 const rc=reflection.getContext('2d'),cloud=rc.createLinearGradient(0,0,80,151);
 for(const [s,c] of [[0,'#fbfffb'],[.24,'#f1f6fa'],[.38,'#d6e4e5'],[.52,'#e8ece8'],[.75,'#c9d9da'],[1,'#b8c5be']])cloud.addColorStop(s,c);
 rc.fillStyle=cloud;rc.fillRect(0,0,128,160);rc.fillStyle='rgba(78,92,90,.18)';
 rc.beginPath();rc.moveTo(0,105);rc.lineTo(71,88);rc.lineTo(86,94);rc.lineTo(128,84);rc.lineTo(128,160);rc.lineTo(0,160);rc.fill();
 const glint=new THREE.CanvasTexture(reflection);glint.colorSpace=THREE.SRGBColorSpace;
 const laminated=new THREE.MeshStandardMaterial({map:glint,roughness:.30,metalness:.14,vertexColors:true});
 const mineral=new THREE.MeshStandardMaterial({roughness:.89});
 // Petals transmit daylight on both faces. Local petal and leaf colours retain the
 // canopy detail independently of the low-quality tier's single directional light.
 const foliage=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
 const glazing=new THREE.MeshBasicMaterial({color:0xddeef1,transparent:true,opacity:.13,depthWrite:false});
 const kits={stone:[unit,mineral],glass:[glassUnit,laminated],clear:[unit,glazing],branch:[bark,mineral],flower:[blossomSprig(),foliage]};
 const shells=[];
 const distantBlossoms=blossomSprig(true),flowerCells=[];
 const skins=new Map();
 function masonrySkin(kind){
  if(skins.has(kind))return skins.get(kind);
  const brick=kind==='brick',c=document.createElement('canvas');c.width=256;c.height=128;
  const ctx=c.getContext('2d'),im=ctx.createImageData(c.width,c.height);
  let seed=761;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const row=Math.floor(y/(brick?16:32)),col=(x+row*(brick?22:64))%(brick?44:128);
   const joint=(y%(brick?16:32))<1||col<1;
   const n=(joint?(brick?247:214):235)+(seed>>>27)*.37;const i=(x+y*c.width)*4;
   im.data[i]=im.data[i+1]=im.data[i+2]=n;im.data[i+3]=255;
  }
  ctx.putImageData(im,0,0);
  const map=new THREE.CanvasTexture(c);map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const m=new THREE.MeshStandardMaterial({map,roughness:.89});
  m.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',
    '#include <uv_vertex>\nvec4 masonryPoint=modelMatrix*instanceMatrix*vec4(position,1.);\n'+
    'vMapUv=abs(normal.y)>.5 ? masonryPoint.xz/vec2(2.,1.) : vec2(masonryPoint.x+masonryPoint.z,masonryPoint.y)/vec2(2.,1.);');
  };
  kits[kind+'Wall']=[unit,m];skins.set(kind,m);return m;
 }
 function part(type,color,x,y,z,w,h,d,rotation=identity){
  if(w<=.001||h<=.001||d<=.001)return;
  const cellSize=type==='flower'?8:40;
  const key=type+':'+Math.floor(x/cellSize)+':'+Math.floor(z/cellSize);
  let cell=cells.get(key);
  if(!cell){cell={type,matrices:[],colors:[]};cells.set(key,cell);}
  transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.quaternion.copy(rotation);transform.updateMatrix();
  cell.matrices.push(transform.matrix.clone());cell.colors.push(color);
 }
 function facade(x,z,width,depth,face){
  const side=face%2?-1:1,lateral=face>=2;
  return (t,c,u,y,out,w,h,d)=>part(t,c,lateral?x+side*(width/2+out):x+u,y,
    lateral?z+u:z+side*(depth/2+out),lateral?d:w,h,lateral?w:d);
 }
 function casement(draw,p,u,y,ww,wh,out,detail,variant,seeThrough=false){
  // Pane sits behind the jambs. The sill projects beyond both frame and wall.
  const frame=.09;
  const colors=[p.glass,0x82979b,0x788c90,0x8e9d99,0x788888];
  draw(seeThrough?'clear':'glass',seeThrough?0xffffff:colors[variant%colors.length],u,y,out,ww,wh,seeThrough?.018:.06);
  if(!detail){
   draw('stone',p.base,u,y-wh/2,out+.11,ww+.14,.11,.22);
   draw('stone',p.frame,u,y,out+.064,.062,wh,.11);
   return;
  }
  for(const s of [-1,1])
   draw('stone',p.frame,u+s*(ww-frame)/2,y,out+.055,frame,wh,.13);
  draw('stone',p.frame,u,y+wh*.18,out+.06,ww,.052,.115);
  draw('stone',p.frame,u,y,out+.058,.058,wh,.12);
  draw('stone',p.cap,u,y-wh/2,out+.14,ww+.22,.12,.29);
  draw('stone',p.base,u,y+wh/2,out+.075,ww+.10,.105,.19);
 }
 function shell(g,w,d,base,height,kind='limestone',outer=false){
  // Upper floors, shop uses and neighbouring shells are registered after the
  // initial street footprint. Resolve their elevations together during flush.
  shells.push({g,w,d,base,height,kind,outer});
 }
 function sharedWall(g,w,d,face,u,span,y){
  const lateral=face>=2,side=face%2?-1:1;
  const normal=lateral?'x':'z',along=lateral?'z':'x';
  const edge=g.position[normal]+side*(lateral?w:d)/2,centre=g.position[along]+u;
  return shells.some(s=>{
   if(s.g===g||s.height<y)return false;
   const depth=(lateral?s.w:s.d)/2,offset=side*(s.g.position[normal]-edge);
   return offset+depth>0 && offset-depth<1.1 &&
    Math.abs(centre-s.g.position[along])<(lateral?s.d:s.w)/2+span/2+.12;
  });
 }
 function upperOpenings(g,w,d,floor){
  const room=interiors.find(r=>r.group===g);
  if(!room||/影院|展厅|画廊|艺术展|美术馆/.test(room.name))return [];
  const width=Math.min(3.25,w*.18);
  return [-1,1].map(side=>({u:side*w*.31,width,bottom:floor+1.02,top:floor+2.63}))
   .filter(o=>!sharedWall(g,w,d,0,o.u,o.width,o.bottom));
 }
 function museumLobbyOpenings(d){
  return d<10?[]:[-2.7,2.7].map(u=>({u,width:1.02,bottom:1.20,top:2.62}));
 }
 function shopfrontOpenings(w){
  return [-1,1].map(side=>({u:side*w*.30,width:2.10,bottom:1.32,top:2.92}));
 }
 function occupiedElevation(draw,len,wall,p,from,to,openings){
  const strip=(l,r,b,t)=>draw(wall,p.stone,(l+r)/2,(b+t)/2,-.01,r-l,t-b,.42);
  let left=-len/2;
  for(const o of openings){
   const a=o.u-o.width/2,b=o.u+o.width/2;
   strip(left,a,from,to);strip(a,b,from,o.bottom);strip(a,b,o.top,to);
   casement(draw,p,o.u,(o.top+o.bottom)/2,o.width,o.top-o.bottom,-.1,true,0,true);
   left=b;
  }
  strip(left,len/2,from,to);
 }
 function buildShell({g,w,d,base,height,kind,outer}){
  const {x,z}=g.position,p=palette[kind],wall=kind+'Wall';
  const distant=outer||Math.abs(x)>54||Math.abs(z)>52;
  masonrySkin(kind);
  const floors=Math.max(1,Math.round((height-base)/(outer?4.45:3.8))),storey=(height-base)/floors;
  const levels=lifts.find(l=>l.room.group===g)?.levels.slice(1)||[];
  for(let face=0;face<4;face++){
   const len=face<2?w:d,draw=facade(x,z,w,d,face);
   const count=Math.max(1,Math.floor(len/(distant?5.1:3.55))),bay=len/count;
   const ww=Math.min(outer?2:1.79,bay*.64),wh=Math.min(2.12,storey*.58);
   if(levels.length){
    levels.forEach((floor,i)=>{
     const from=i?floor:base,to=levels[i+1]??height;
     occupiedElevation(draw,len,wall,p,from,to,face===0?upperOpenings(g,w,d,floor):[]);
     if(i)draw('stone',p.base,0,from+.05,.17,len+.24,.10,.18);
    });
    if(kind==='museum'&&face===3){
     // The west gallery retains the stone portal and shallow vertical ribs.
     const span=len*.62;
     for(let i=0;i<=10;i++)draw('stone',p.stone,span*(i/10-.5),(base+height)/2,.23,.14,height-base-.84,.20);
    }
   }else for(let f=0;f<floors;f++){
    const y=base+storey*f,below=(storey-wh)*.50;
    draw(wall,p.stone,0,y+below/2,-.01,len,below,.42);
    draw(wall,p.stone,0,y+below+wh+(storey-below-wh)/2,-.01,len,storey-below-wh,.42);
    // Repeated intermediate piers, half-width piers at the two corners.
    for(let i=0;i<=count;i++){
     const edge=i===0||i===count,pi=(bay-ww)*(edge?.5:1);
     draw(wall,p.stone,-len/2+i*bay+(i===0?pi/2:i===count?-pi/2:0),y+below+wh/2,-.01,pi,wh,.42);
    }
    for(let i=0;i<count;i++){
     const center=(i-(count-1)/2)*bay;
     if(sharedWall(g,w,d,face,center,ww,y+below)){
      draw(wall,p.stone,center,y+below+wh/2,-.01,ww,wh,.42);
     }else casement(draw,p,center,y+below+wh/2,ww,wh,-.12,!distant,i+face+f);
    }
    if(!outer&&f>0)draw('stone',p.base,0,y+.05,.17,len+.24,.10,.18);
   }
   if(!distant&&kind==='limestone'){
    const tall=height-base-.48;
    for(let i=0;i<=count;i++){
     if(i!==0&&i!==count&&(i%3||count<5))continue;
     const u=-len/2+i*bay+(i===0?.28:i===count?-.28:0);
     if(face===0&&levels.some(level=>upperOpenings(g,w,d,level).some(o=>Math.abs(u-o.u)<o.width/2+.29)))continue;
     draw('stone',p.stone,u,base+.19+tall/2,.215,.38,tall,.14);
     draw('stone',p.cap,u,height-.40,.238,.56,.19,.22);
    }
   }
   draw('stone',p.base,0,base+.13,.16,len+.32,.22,.21);
   draw('stone',p.cap,0,height-.09,.19,len+.60,.19,.38);
   draw('stone',p.base,0,height-.3,.135,len+.34,.10,.20);
  }
  part('stone',p.base,x,height-.035,z,w+.16,.16,d+.16);
  g.userData.solidStoreys=floors;
 }
 function rearDoorTrim(g,d){
   const p=palette.brick,{x,z}=g.position;
   const thresholdZ=z-d/2+.03;
   for(const side of [-1,1])part('stone',p.cap,x+side*1.69,1.91,thresholdZ,.18,3.44,.52);
   part('stone',p.cap,x,3.68,thresholdZ,3.54,.19,.54);
 }
 function outer(x,z,w,d,h){
  const g=new THREE.Group();g.position.set(x,0,z);g.name='外围街坊';scene.add(g);buildings.push(g);
  g.userData.mapFootprint={w,d};
  shell(g,w,d,.05,h,'limestone',true);
 }
 function museumEntry(g,w,d){
  const {x,z}=g.position,draw=facade(x,z,w,d,3),p=palette.museum;
  for(const o of museumLobbyOpenings(d)){
   casement(draw,p,o.u,(o.bottom+o.top)/2,o.width,o.top-o.bottom,0,true,0,true);
  }
  const axle=x-w/2;
  for(let rib=-3;rib<=3;rib++)part('stone',0x596668,axle-2.01,4.64,z+rib*1.12,3.46,.13,.075);
  for(const side of [-1,1])part('stone',0x8a8377,axle-.19,.39,z+side*(d/4+.8),.22,.35,(d-3.2)/2);
  for(const side of [-1,1]){
   part('stone',p.frame,axle-1.96,4.65,z+side*4.42,3.43,.14,.105);
   part('stone',p.frame,axle-1.055,4.28,z+side*2.1,.065,.72,.065);
  }
  for(const dx of [-3.64,-1.03,-.33])part('stone',p.frame,axle+dx,4.65,z,.09,.14,9);
  part('stone',p.frame,axle-1.046,3.8,z,.09,.54,6.04);
 }
 function partitionEnds(g,z){
  const w=g.position.x,depth=g.position.z+z;
  for(const s of [-1,1])part('stone',0xd0c6b6,w,1.65,depth+s*1.49,.27,2.80,.12);
  part('stone',0xd9cebe,w,.45,depth,.25,.48,3);
 }
 const outerDetails=[];
 async function flush(){
  for(const s of shells){
   if(campusBudgetExceeded())await campusYield();
   if(campusLowQuality&&s.outer){
    const proxy=new THREE.Mesh(unit,facadeMaterial(outerDetails.length%4));
    proxy.scale.set(s.w,s.height-s.base,s.d);proxy.position.y=(s.height+s.base)/2;
    s.g.add(proxy);outerDetails.push({s,proxy});
   }else buildShell(s);
  }
  const color=new THREE.Color();
  for(const [key,cell] of cells){
   if(campusBudgetExceeded())await campusYield();
   installCell(key,cell,color);
  }
  cells.clear();
 }
 function installCell(key,cell,color){
   const [geo,mat]=kits[cell.type],inst=new THREE.InstancedMesh(geo,mat,cell.matrices.length);
   inst.name='校园实体 / '+key;inst.userData.noAutoCollision=true;
   cell.matrices.forEach((m,i)=>{inst.setMatrixAt(i,m);inst.setColorAt(i,color.setHex(cell.colors[i]));});
   inst.castShadow=cell.type!=='glass'&&cell.type!=='clear'&&cell.type!=='flower';inst.receiveShadow=true;inst.computeBoundingSphere();scene.add(inst);
   if(cell.type==='flower')flowerCells.push(inst);
 }
 function detailNearbyBlock(){
  const index=outerDetails.findIndex(({s})=>Math.hypot(s.g.position.x-playerPos.x,s.g.position.z-playerPos.z)<58);
  if(index<0)return;
  const [{s,proxy}]=outerDetails.splice(index,1);
  buildShell(s);
  const color=new THREE.Color();
  for(const [key,cell] of cells)installCell(key,cell,color);
  cells.clear();proxy.removeFromParent();
 }
 function floweringCherry(g,height){
  let seed=Math.trunc((g.position.x+142)*7789+(g.position.z+137)*347);
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const v=(x,y,z)=>new THREE.Vector3(g.position.x+x*height,g.position.y+y*height,g.position.z+z*height);
  const up=new THREE.Vector3(0,1,0);
  function limb(a,b,radius,color){
   const v=b.clone().sub(a),mid=a.clone().lerp(b,.5),q=new THREE.Quaternion().setFromUnitVectors(up,v.clone().normalize());
   part('branch',color,mid.x,mid.y,mid.z,radius,v.length(),radius,q);
  }
  const root=v(0,0,0),bend=v(-.019,.20,.01),fork=v(.024,.35,.012),leader=v(-.03,.54,-.028);
  limb(root,bend,height*.031,0x625047);limb(bend,fork,height*.026,0x685447);limb(fork,leader,height*.021,0x6a5349);
  const tones=[0xfff3eb,0xfbf1ea,0xfffded,0xf9e5e0,0xf4e7d9],twist=random()*6.28;
  for(let i=0;i<4;i++){
   const angle0=twist+i*2.39996,reach=.12+.04*random(),low=.43+i*.04;
   const start=fork.clone().lerp(leader,i*.28);
   const knee=v(Math.cos(angle0)*reach,low,Math.sin(angle0)*reach);
   const tip=v(Math.cos(angle0+.24)*(reach+.06),low+.22,Math.sin(angle0+.24)*(reach+.06));
   limb(start,knee,height*.019,0x70584b);limb(knee,tip,height*.014,0x795d4d);
   for(let s=0;s<3;s++){
   const angle=angle0+(s-1)*.67+random()*.35,ring=.25+.08*random()-i*.016;
   const y=low+.12+s*.065+random()*.045;
   const joint=v(Math.cos(angle)*ring,y,Math.sin(angle)*ring);
   limb(knee.clone().lerp(tip,s*.45),joint,height*.009,0x765951);
   for(let j=0;j<3;j++){
    const theta=angle+(j-1)*.34;
    const end=v(Math.cos(theta)*(ring+.065+random()*.09),y+.052+random()*.12,Math.sin(theta)*(ring+.065+random()*.09));
    limb(joint,end,height*.0075,0x836856);
    const tangent=end.clone().sub(joint).normalize();
    for(let k=0;k<4;k++){
     const start=joint.clone().lerp(end,.26+k*.23),size=height*(.087+.045*random());
     const aim=tangent.clone().add(new THREE.Vector3((random()-.5)*1.2,.38,(random()-.5)*1.2)).normalize();
     const q=new THREE.Quaternion().setFromUnitVectors(up,aim);
     q.multiply(new THREE.Quaternion().setFromAxisAngle(up,random()*6.28));
     part('flower',tones[Math.floor(random()*tones.length)],start.x,start.y,start.z,size,size*.93,size,q);
    }
   }
   }
  }
  g.userData.solidCherry=true;
 }
 let nextLod=0;
 function updateTrees(){
  const now=performance.now();if(now<nextLod)return;nextLod=now+300;detailNearbyBlock();
  for(const tree of flowerCells){
   const distance=tree.boundingSphere.center.distanceToSquared(camera.position);
   tree.visible=distance<130*130;
   tree.geometry=distance<(campusLowQuality?15*15:26*26)?kits.flower[0]:distantBlossoms;
  }
 }
 return {shell,upperOpenings,museumLobbyOpenings,shopfrontOpenings,rearDoorTrim,outer,museumEntry,partitionEnds,floweringCherry,flush,updateTrees};
})();
const beforeMasonryStreet=makeStreet;
makeStreet=async function(){await beforeMasonryStreet();await campusMasonry.flush();};
const beforeMasonryFrame=updateExpansion;
updateExpansion=function(dt){beforeMasonryFrame(dt);campusMasonry.updateTrees();};

