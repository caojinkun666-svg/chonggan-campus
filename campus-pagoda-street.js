'use strict';

// Museum lettering is painted once on each sign; accents pick up the brick and timber of the street.
function exhibitPlate(parent,text,subtitle,width,height,face,position,rotation=0) {
 const c=document.createElement('canvas');c.width=768;c.height=Math.round(768*height/width);
 const g=c.getContext('2d'),h=c.height;
 g.fillStyle=face;g.fillRect(0,0,c.width,h);g.fillStyle='#d8ba87';g.fillRect(0,0,8,h);
 g.textBaseline='middle';g.font='600 '+Math.round(h*.39)+'px "Songti SC",SimSun,serif';
 g.fillStyle='#fff4df';g.fillText(text,30,h*.37,708);
 g.font='500 '+Math.round(h*.19)+'px "Microsoft Yahei",sans-serif';g.fillStyle='#ddcba9';
 g.fillText(subtitle,31,h*.77,706);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const plate=plane(width,height,new THREE.MeshStandardMaterial({map:tex,roughness:.85}),...position,0,parent);
 plate.rotation.y=rotation;return plate;
}
let arcadeBrick;
function arcadeBrickMaterial(){
 if(arcadeBrick)return arcadeBrick;
 const c=document.createElement('canvas');c.width=640;c.height=320;
 const ctx=c.getContext('2d');ctx.fillStyle='#a19684';ctx.fillRect(0,0,640,320);
 const tones=['#956e5b','#a17a65','#967261','#a07a68','#977562','#9d7462','#98725f'];
 for(let row=0;row<10;row++){
  for(let col=-1;col<8;col++){
   const x=col*80+(row%2)*40,y=row*32;
   const seed=((col+8)%8)*29+row*19;
   ctx.fillStyle=tones[(seed*seed+row)%tones.length];ctx.fillRect(x+1,y+1,78,30);
   ctx.fillStyle='rgba(237,216,186,.22)';ctx.fillRect(x+1,y+1,78,1);
   ctx.fillStyle='rgba(62,45,36,.19)';ctx.fillRect(x+1,y+30,78,1);
  }
 }
 const pixels=ctx.getImageData(0,0,c.width,c.height);let rand=7517;
 for(let i=0;i<pixels.data.length;i+=4){
  rand=(Math.imul(1664525,rand)+1013904223)>>>0;
  const delta=((rand>>>24)/255-.5)*9;
  for(let channel=0;channel<3;channel++)pixels.data[i+channel]+=delta;
 }
 ctx.putImageData(pixels,0,0);
 const map=new THREE.CanvasTexture(c);map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.repeat.set(.43,1.12);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 return arcadeBrick=new THREE.MeshStandardMaterial({map,roughness:.94});
}
function arcadeShelfFrame(g,x,side){
 const timber=simple(0x705845);
 box(.08,2.31,3.46,timber,x+side*.33,1.36,0,g);
 box(.72,.41,3.48,timber,x,.41,0,g);
 for(const z of [-1.7,1.7])box(.06,2.23,.06,timber,x-side*.33,1.34,z,g);
}
function arcadeFrontage(group,index,title){
 const {width:w,depth:d}=group.userData,z=d/2,brass=simple(0xb59a72),wood=simple(0x504239);
 const accents=['#41595a','#3d4e5a','#683b43','#66513c','#3d5351','#614d57'];
 const subtitles=['纸艺与文创','作品陈列','影像放映','手工与材料','青年创作','艺术阅读'];
 // A shallow canopy joins the masonry piers above the arches.
 box(w+.14,.22,.80,wood,0,4.77,z+.23,group);
 box(w+.18,.045,.84,brass,0,4.87,z+.24,group);
 const mid=title.split(' · ')[0],type=title.split(' · ')[1]||subtitles[index];
 box(2.76,.73,.10,wood,0,4.78,z+.651,group);
 exhibitPlate(group,mid,type,2.7,.68,accents[index],[0,4.78,z+.706]);
 const wallLamp=new THREE.MeshStandardMaterial({color:0xf7d8a7,emissive:0xd7a061,emissiveIntensity:.32,roughness:.65});
 for(const side of [-1,1]){
  const x=side*w/6;
  box(.29,.78,.15,wood,x,3.13,z+.23,group);
  box(.19,.51,.10,wallLamp,x,3.13,z+.35,group);
  for(const h of [2.84,3.42])box(.28,.055,.24,brass,x,h,z+.31,group);
 }
 // Give visitors approaching from the plaza a sign above the rear through-door too.
 if(index!==2)exhibitPlate(group,mid,type,2.35,.55,accents[index],[0,3.97,-d/2-.24],Math.PI);
}
function museumLightRail(g,z,index){
 const bronze=simple(0x59534a), stone=simple(0xbab1a1);
 // The legacy panels ended forty centimetres above the walking surface.
 box(.23,.44,2.82,bronze,0,.40,z,g);
 box(.35,.10,3.14,stone,0,.23,z,g);
 box(.22,.085,3.08,bronze,0,3.03,z,g);
 box(.62,.06,2.74,bronze,-.20,3.07,z,g);
 const diffuser=new THREE.MeshStandardMaterial({color:0xffedd1,emissive:0xffd29c,emissiveIntensity:.54});
 box(.075,.024,2.51,diffuser,-.46,3.026,z,g,false);
 box(.024,.222,1.76,bronze,-.088,.823,z,g);
 exhibitPlate(g,workDefs[index].short,workDefs[index].title,1.75,.21,'#484a45',[-.101,.823,z],-Math.PI/2);
}

const pagodaCentre={x:-36,z:32};
let pagodaStage,pagodaMesh,pagodaPending=false,pagodaRetryAfter=0,pagodaCheckAt=-Infinity;
function buildPagodaCourt(){
 const {x,z}=pagodaCentre,y=baseLevelGround(x,z);
 const group=new THREE.Group();group.position.set(x,y,z);group.userData.noAutoCollision=true;scene.add(group);
 const stone=simple(0xbeb4a2),timber=simple(0x53403a),bronze=simple(0xac8755,.57,.28);
 function octagon(radius,height,level,mat){
  const piece=mesh(new THREE.CylinderGeometry(radius,radius,height,8),mat,0,level,0,group);
  piece.rotation.y=Math.PI/8;return piece;
 }
 octagon(1.63,.10,.05,stone);octagon(1.49,.45,.316,timber);
 octagon(1.55,.035,.551,bronze);octagon(1.56,.12,.63,stone);
 exhibitPlate(group,'塔匠墨斗','应县木塔 · 建筑模型',1.05,.29,'#343e3d',[0,.338,1.385]);
 exhibitPlate(group,'应县木塔','塔匠墨斗 · 建筑模型',1.05,.29,'#343e3d',[0,.338,-1.385],Math.PI);
 wallCollider(x,z,3.1,3.1,'木塔展台',y,3.4);
 pagodaStage=new THREE.Group();pagodaStage.name='应县木塔 · 原作模型';pagodaStage.position.y=.693;group.add(pagodaStage);
 const point=addHotspot('观察应县木塔',x,z+2.8,()=>window.openPagodaStand());
 point.id='pagoda-stand';point.mark.removeFromParent();
}
function updatePagodaDisplay(){
 if(!pagodaStage)return;
 const now=performance.now();if(now<pagodaCheckAt)return;pagodaCheckAt=now+260;
 const distance=Math.hypot(playerPos.x-pagodaCentre.x,playerPos.z-pagodaCentre.z);
 if(pagodaMesh){pagodaMesh.visible=distance<66;return;}
 if(distance>36||pagodaPending||now<pagodaRetryAfter)return;
 pagodaPending=true;
 new AssetLoaders.GLTFLoader().load('campus-pagoda-model.glb?v=25',result=>{
  pagodaMesh=result.scene;pagodaMesh.scale.setScalar(3.08);
  pagodaMesh.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  pagodaStage.add(pagodaMesh);pagodaPending=false;renderer.shadowMap.needsUpdate=true;
 },undefined,()=>{pagodaPending=false;pagodaRetryAfter=performance.now()+5000;});
}
const beforePagodaStreet=makeStreet;
makeStreet=async function(){await beforePagodaStreet();buildPagodaCourt();};
const beforePagodaFrame=updateExpansion;
updateExpansion=function(dt){beforePagodaFrame(dt);updatePagodaDisplay();};
