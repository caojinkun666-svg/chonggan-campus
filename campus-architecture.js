'use strict';
// Exterior reconstruction from the supplied aerial footage; no surveyed dimensions.
const campusMaterialCache=new Map();
function campusAtlas(index){if(campusMaterialCache.has(index))return campusMaterialCache.get(index);const t=new THREE.TextureLoader().load('campus-imagegen-atlas.webp');t.colorSpace=THREE.SRGBColorSpace;t.repeat.set(.5,.5);t.offset.set(index%2*.5,index<2?.5:0);t.anisotropy=8;const m=new THREE.MeshStandardMaterial({map:t,roughness:.88});campusMaterialCache.set(index,m);return m}
const academicWall=()=>simple(0xe1dac9),brickWall=()=>simple(0xad654d);
let campusRoofTile;
function firedClayRoof(){
 if(campusRoofTile)return campusRoofTile;
 const c=document.createElement('canvas');c.width=128;c.height=128;
 const ctx=c.getContext('2d'),img=ctx.createImageData(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const row=Math.floor(y/32),col=Math.floor(x/32),u=(x%32)/32,v=y%32;
  const rolled=Math.pow(Math.max(0,Math.cos(u*Math.PI*2)),2);
  const grain=((x*73+y*41+x*y*7)%17)/8;
  const shade=13*rolled-6*Math.sin(u*Math.PI*2)+(v<2?-20:v<4?7:0)+((row*5+col*7)%9)-4+grain;
  const i=(y*128+x)*4;
  img.data[i]=172+shade;img.data[i+1]=96+shade*.8;img.data[i+2]=70+shade*.64;img.data[i+3]=255;
 }
 ctx.putImageData(img,0,0);const t=new THREE.CanvasTexture(c);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 campusRoofTile=new THREE.MeshStandardMaterial({map:t,roughness:.87});
 return campusRoofTile;
}
function pitchedRoof(group,w,d,y){
 const longX=w>=d, length=Math.max(w,d), breadth=Math.min(w,d);
 const half=length/2, side=breadth/2, ridge=Math.max(.05,half-side*.80),rise=Math.min(2.3,side*.40);
 const geometry=new THREE.BufferGeometry(),points=[],uv=[];
 // All top faces wind upwards in world space, including roofs aligned north/south.
 const point=(s,t,h)=>longX?[s,y+h,t]:[-t,y+h,s];
 const a=point(-half,-side,0),b=point(half,-side,0),c=point(half,side,0),e=point(-half,side,0);
 const l=point(-ridge,0,rise),r=point(ridge,0,rise);
 for(const [face,vertices] of [[0,[a,l,r,a,r,b]],[1,[b,r,c]],[2,[c,r,l,c,l,e]],[3,[e,l,a]]]){
  for(const p of vertices){
   const along=longX?p[0]:p[2],across=longX?p[2]:-p[0];
   points.push(...p);
   uv.push((face%2?across:along)/1.04, ((p[1]-y)/rise)*Math.hypot(side,rise)/1.48);
  }
 }
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();
 mesh(geometry,firedClayRoof(),0,0,0,group);
 const eave=simple(0x8c5b4a);
 box(w+.12,.15,d+.12,eave,0,y-.06,0,group);
 box(longX?ridge*2+.12:.16,.14,longX?.16:ridge*2+.12,eave,0,y+rise,0,group);
}


const campusDoorways=[];
const originalAccessibleCampus=buildAccessibleBuilding;
buildAccessibleBuilding=function(x,z,w,d,h,color,name,index){return originalAccessibleCampus(x,z,w,d,index===0?19.2:Math.max(h,10.8),color,name,index)};
buildBuilding=function(x,z,w,d,h,color,name,index){
 const art=index===21;h=art?10.8:index===20?19.2:Math.max(12,Math.ceil(h/3.6)*3.6+4.8);
 const groundFloor=4.8,group=new THREE.Group;group.position.set(x,0,z);group.userData={name,height:h,groundFloor,width:w,depth:d,units:'metres'};scene.add(group);
 const wall=art?pbr('brick',4,1,0xc39479):academicWall();
 campusMasonry.shell(group,w,d,groundFloor,h,art?'brick':'limestone');
 for(const side of [-1,1]){box(.3,groundFloor,d,wall,side*w/2,groundFloor/2,0,group);wallCollider(x+side*w/2,z,.3,d,name+'侧墙',.2,groundFloor);}
 box(w,.12,d,materials.stone,0,.14,0,group);box(w,.15,d,materials.concrete,0,groundFloor,0,group);
 box(w,groundFloor,.3,wall,0,groundFloor/2,-d/2,group);wallCollider(x,z-d/2,w,.3,name+'后墙',.2,groundFloor);
 const count=art?Math.max(1,Math.floor(w/4)):1,bay=w/count,opening=2.8,spring=3.0;
 const shopWindows=/^(外围街坊|街区配楼)/.test(name)?campusMasonry.shopfrontOpenings(w):[];
 const shape=new THREE.Shape;shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(w/2,groundFloor);shape.lineTo(-w/2,groundFloor);shape.closePath();
 for(const o of shopWindows){
  const a=o.u-o.width/2,b=o.u+o.width/2,hole=new THREE.Path();
  hole.moveTo(a,o.bottom);hole.lineTo(b,o.bottom);hole.lineTo(b,o.top);hole.lineTo(a,o.top);hole.closePath();
  shape.holes.push(hole);
 }
 function frontageCollision(start,end){
  let edge=start;
  const segment=(a,b,lo,hi,label)=>wallCollider(x+(a+b)/2,z+d/2-.115,b-a,.53,name+label,lo,hi-lo);
  for(const o of shopWindows){
   const a=o.u-o.width/2,b=o.u+o.width/2;
   if(a<start||b>end)continue;
   if(a>edge)segment(edge,a,.2,groundFloor,'门柱');
   segment(a,b,.2,o.bottom,'窗下墙');segment(a,b,o.top,groundFloor,'窗楣');
   segment(a,b,o.bottom,o.top,'橱窗玻璃').occludesView=false;
   edge=b;
  }
  if(edge<end)segment(edge,end,.2,groundFloor,'门柱');
 }
 let left=-w/2;
 for(let k=0;k<count;k++){const cx=-w/2+bay*(k+.5),a=cx-opening/2,b=cx+opening/2,hole=new THREE.Path;hole.moveTo(a,0);hole.lineTo(b,0);hole.lineTo(b,spring);hole.absarc(cx,spring,opening/2,0,Math.PI,false);hole.lineTo(a,0);shape.holes.push(hole);
 frontageCollision(left,a);left=b;wallCollider(x+cx,z+d/2-.115,opening,.53,name+'拱顶安全净高',spring+.2,groundFloor-spring);
 campusDoorways.push({x:x+cx,z:z+d/2,width:opening,minClearHeight:spring,name});
 const points=[];for(let j=0;j<=24;j++){const angle=j/24*Math.PI;points.push(new THREE.Vector3(cx+Math.cos(angle)*(opening/2+.06),spring+Math.sin(angle)*(opening/2+.06),d/2+.2));}mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),24,.085,6,false),simple(0xd6bd98),0,0,0,group);
 }
 frontageCollision(left,w/2);
 const facade=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.53,bevelEnabled:false}),art?[arcadeBrickMaterial(),simple(0xc4a887)]:wall);facade.position.z=d/2-.38;facade.castShadow=true;facade.receiveShadow=true;group.add(facade);
 if(art){for(let k=0;k<3;k++){const roof=new THREE.Group;roof.position.x=-w/2+w/6+k*w/3;group.add(roof);pitchedRoof(roof,w/3+.15,d+.5,h)}}else pitchedRoof(group,w+.5,d+.5,h);
 facadePlinth(group,w,d,art);
 const light=new THREE.PointLight(0xffe9cb,22,22,2);light.position.set(0,3.7,0);group.add(light);buildings.push(group);return group;
};
const campusBaseStreet=makeStreet;
makeStreet=async function(){await campusYield();await campusBaseStreet();for(const o of [...scene.children]){if(campusBudgetExceeded())await campusYield();if(o.isGroup&&o.children.some(c=>c.geometry===palmGeometry))scene.remove(o);if(o.isMesh&&o.position.x===14&&o.position.y===8)scene.remove(o);}
 // Remove schematic cone roofs and fit the central red roof with an octagonal drum/dome.
 for(const o of [...scene.children]){if(campusBudgetExceeded())await campusYield();if(o.isMesh&&o.geometry?.type==='ConeGeometry')scene.remove(o);}
 const roof=new THREE.Group;roof.position.set(14,0,-30);scene.add(roof);pitchedRoof(roof,29,13,19.2);
 cyl(2.5,2.5,1.8,academicWall(),14,21.2,-30);const dome=mesh(new THREE.SphereGeometry(2.6,32,16,0,Math.PI*2,0,Math.PI/2),simple(0x9a594e),14,22.1,-30);dome.scale.y=.7;
 for(const x of [9.5,12.5,15.5,18.5]){if(campusBudgetExceeded())await campusYield();const limestone=simple(0xece4d0);
  cyl(.22,.27,5.5,limestone,x,3.1,-23.5);
  cyl(.38,.4,.21,limestone,x,.45,-23.5);cyl(.29,.37,.18,limestone,x,.63,-23.5);
  cyl(.37,.23,.23,limestone,x,5.68,-23.5);box(.81,.15,.81,limestone,x,5.87,-23.5);}
 // A continuous lintel carries the entrance plaque above the four columns.
 box(10,.72,1.1,academicWall(),14,6.09,-23.6);
 box(10.4,.16,1.38,simple(0xd0c2a8),14,6.51,-23.6);
 const plaque=facadeSign('天津美术学院 · A楼',14,6.09,-23.037,4.8);plaque.scale.y=.52;
 buildBuilding(10,-49,66,8,13,0xe1dac9,'E楼 · 外观体量待核对',22);
 buildBuilding(-47,-30,9,26,10,0xe1dac9,'D楼 · 轮廓待核对',22);
 buildBuilding(-28,-8.5,18,6,7,0xe1dac9,'C楼 · 轮廓待核对',22);
 buildBuilding(-45,-10,6,10,6,0xe1dac9,'K楼 · 轮廓待核对',22);
 buildBuilding(48,-27,8,28,10,0xe1dac9,'办公楼 · 体量待核对',22);
 // Four lawn panels preserve the front courtyard and its central entrance axis.
 for(const x of [9,19]){if(campusBudgetExceeded())await campusYield();for(const z of [-19,-12]){if(campusBudgetExceeded())await campusYield();plane(7,4,simple(0x6e805b),x,.245,z);for(const dx of [-2.5,2.5]){if(campusBudgetExceeded())await campusYield();cyl(.07,.12,2.8,materials.wood,x+dx,1.65,z);mesh(new THREE.SphereGeometry(.8,9,8),simple(0x7b8755),x+dx,3,z);}}}
 for(const side of [-1,1]){if(campusBudgetExceeded())await campusYield();cyl(.32,.38,3.5,academicWall(),14+side*4,2,-6.8);box(2,.3,.7,simple(0x9a8a70),14+side*4,3.9,-6.8);}facadeSign('天津美术学院',14,3.6,-6.9,7.5);
 // Fence and pedestrian gateway leave the actual north/south connection walkable.
 for(let x=-52;x<55;x+=2){if(campusBudgetExceeded())await campusYield();if(Math.abs(x-14)>4){cyl(.025,.025,1.4,materials.darkMetal,x,1,-6.4);box(1.8,.05,.05,materials.darkMetal,x,.8,-6.4);}}
};
