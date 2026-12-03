'use strict';
// North is −Z. Both map sizes and all pick targets use the same world-to-screen transform.
(() => {
 const canvas = document.querySelector('#map'), c = canvas.getContext('2d');
 const radius = 142, pixels = 1136, texels = pixels / (2 * radius);
 const paper = '#152943', font = '"Microsoft YaHei",system-ui,sans-serif';
 const markers = [], shortNames = {basketball:'篮球场',tennis:'网球场',teaching:'A 楼',museum:'美术馆',cinema:'短剧影院',bookshop:'艺术书店',pagoda:'木塔展台'};
 const placesList=document.querySelector('.atlas-places');
 let sheet,lastWidth=0,lastPlacesPlayer='',lastSelected=null;
 const bounds = new THREE.Box3();
 function line(g,coords,color,width) {
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(coords[0],coords[1]);
  for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);g.stroke();
 }
 function dot(g,x,y,r,color,stroke,width=1){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}
 }
 function rect(g,x,z,w,d,fill,edge){
  g.fillStyle=fill;g.fillRect(x-w/2,z-d/2,w,d);
  if(edge){g.lineWidth=.32;g.strokeStyle=edge;g.strokeRect(x-w/2,z-d/2,w,d);}
 }
 const terrain=new Image();
 terrain.onload=()=>{sheet=null;if(ready)draw();};
 terrain.src='campus-celestial.webp';

 function court(g,x,z,w,d,tennis){
  const base=tennis?'#21696f':'#805378',edge=tennis?'#99ded5':'#ecc7d6';
  rect(g,x,z,w,d,base,edge);
  const sw=w*.78,sd=d*.82;
  g.strokeStyle=edge;g.lineWidth=.32;g.strokeRect(x-sw/2,z-sd/2,sw,sd);
  line(g,[x-sw/2,z,x+sw/2,z],edge,.38);
  if(tennis){
   for(const side of [-1,1]){
    line(g,[x+side*sw*.36,z-sd/2,x+side*sw*.36,z+sd/2],edge,.26);
    line(g,[x-sw*.36,z+side*sd*.26,x+sw*.36,z+side*sd*.26],edge,.26);
   }
   line(g,[x,z-sd*.26,x,z+sd*.26],edge,.26);
  }else{
   g.beginPath();g.arc(x,z,1.7,0,2*Math.PI);g.stroke();
   for(const side of [-1,1])g.strokeRect(x-2,z+side*sd/2,4,-side*3.2);
  }
 }
 function buildSheet(){
  const out=document.createElement('canvas');out.width=out.height=pixels;
  const g=out.getContext('2d');g.setTransform(texels,0,0,texels,pixels/2,pixels/2);
  rect(g,0,0,radius*2,radius*2,paper);
  if(terrain.naturalWidth)g.drawImage(terrain,-radius,-radius,radius*2,radius*2);
  for(let n=-140;n<=140;n+=10){
   const color=n%50===0?'#9cdef02d':'#758fb31c';
   line(g,[n,-140,n,140],color,.13);line(g,[-140,n,140,n],color,.13);
  }
  const roads=[[-130,0,130,0,12],[-108,-112,-108,112,13],[104,-112,104,112,13],[-76,-86,-76,88,12],[76,-86,76,88,12],[-110,-80,110,-80,12],[-110,76,110,76,12]];
  for(const [x,z,ex,ez,w] of roads)line(g,[x,z,ex,ez],'#7a9db28c',w+.92);
  for(const [x,z,ex,ez,w] of roads)line(g,[x,z,ex,ez],'#253d55',w);
  g.setLineDash([2,2.4]);for(const [x,z,ex,ez] of roads)line(g,[x,z,ex,ez],'#d2caadab',.28);g.setLineDash([]);
  const known=new Set(), footprints=[];
  for(const room of interiors){
   if(room.group)known.add(room.group);
   footprints.push([room.x,room.z,room.w*2,room.d*2,true]);
  }
  for(const building of buildings){
   if(known.has(building))continue;
   const footprint=building.userData.mapFootprint;
   if(footprint){footprints.push([building.position.x,building.position.z,footprint.w,footprint.d,false]);continue;}
   bounds.setFromObject(building);if(bounds.isEmpty())continue;
   const w=bounds.max.x-bounds.min.x,d=bounds.max.z-bounds.min.z;
   if(w>=3&&d>=3&&w<=70&&d<=70)footprints.push([(bounds.min.x+bounds.max.x)/2,(bounds.min.z+bounds.max.z)/2,w,d,false]);
  }
  const drawn=new Set();footprints.sort((a,b)=>b[2]*b[3]-a[2]*a[3]);
  for(const [x,z,w,d,inside] of footprints){
   const key=[x,z,w,d].map(v=>Math.round(v*2)).join('/');if(drawn.has(key))continue;drawn.add(key);
   const left=x-w/2,top=z-d/2,right=x+w/2,bottom=z+d/2;
   rect(g,x+.85,z+1.1,w,d,'#060e22ba');
   const roof=g.createLinearGradient(left,top,right,bottom);
   const colors=!inside?['#3b526e','#2a415b','#202d49']:z>7?['#8b7fa4','#655d85','#403c65']:['#588ba1','#345f7b','#243b60'];
   roof.addColorStop(0,colors[0]);roof.addColorStop(.48,colors[1]);roof.addColorStop(1,colors[2]);
   rect(g,x,z,w,d,roof,inside?'#a7dce4':'#69839e');
   line(g,[left+.37,bottom-.37,left+.37,top+.37,right-.37,top+.37],inside?'#bde7ec':'#8499b1',.48);
   if(w>6&&d>5){
    const ridge=Math.min(2.4,w*.17,d*.19);
    line(g,[left,top,left+ridge,top+ridge,right-ridge,top+ridge,right,top],'#b7c9eb67',.26);
    line(g,[left,bottom,left+ridge,bottom-ridge,right-ridge,bottom-ridge,right,bottom],'#96b4d653',.24);
    g.strokeStyle=inside?'#a3d6e784':'#66829b89';g.lineWidth=.22;
    g.strokeRect(left+ridge,top+ridge,w-ridge*2,d-ridge*2);
    if(w>d*1.2)line(g,[left+ridge,z,right-ridge,z],'#b6d4e555',.27);
   }
  }
  for(const [x,z,w,d] of [[-14,6,9,1],[32,7,11,1],[-51,32,1.5,17],[48,45,1.5,15],[9,-15.5,6.5,10],[19,-15.5,6.5,10]])rect(g,x,z,w,d,'#286065','#609898');
  for(const tree of cherryTrees){const {x,z}=tree.position;dot(g,x+.22,z+.26,1.35,'#182d44');dot(g,x,z,1.2,'#577c86','#a6bfc5',.21);}
  court(g,-29,-23,15,24,false);court(g,-32,-53,18,32,true);
  for(let i=-4;i<=4;i++)rect(g,14,i*1.24,4.2,.58,'#d8d8c8');
  for(const x of [7.7,20.3])rect(g,x,-6.8,2.7,3,'#b1928b','#e0cbb8');
  return out;
 }
 function landmark(x,y,id,active,compact){
  const r=compact?4.2:6.9;
  c.save();c.translate(x,y);
  if(active)dot(c,0,0,r+2.6,'#75e4ee39','#e6faff',1.1);
  dot(c,0,0,r,active?'#b4f6ed':'#1f425b',active?'#f0ffff':'#a1dce7',1);
  const pigment=active?'#153550':'#e3f7f5';
  c.strokeStyle=pigment;c.fillStyle=pigment;c.lineWidth=1.05;c.lineJoin='round';c.lineCap='round';
  if(compact){dot(c,0,0,1.35,pigment);}
  else if(id==='basketball'||id==='tennis'){
   c.beginPath();c.arc(0,0,3.7,0,2*Math.PI);c.stroke();
   if(id==='basketball'){line(c,[-3.7,0,3.7,0],pigment,.85);line(c,[0,-3.7,0,3.7],pigment,.85);}
   else{c.beginPath();c.moveTo(-2.8,-2.3);c.quadraticCurveTo(1,-1,2.7,2.6);c.stroke();}
  }else if(id==='cinema'){line(c,[-2.3,-3.4,3,0,-2.3,3.4,-2.3,-3.4],pigment,1.05);}
  else if(id==='bookshop'){line(c,[-3.6,-2.7,0,-1.7,3.6,-2.7,3.6,2.4,0,3.2,-3.6,2.4,-3.6,-2.7],pigment,.95);line(c,[0,-1.7,0,3.2],pigment,.8);}
  else if(id==='pagoda'){line(c,[-3.7,1.7,0,-.2,3.7,1.7,-3.7,1.7],pigment,.95);line(c,[-2.7,-.7,0,-3.6,2.7,-.7,-2.7,-.7],pigment,.95);line(c,[-2.4,3.2,2.4,3.2],pigment,.85);}
  else{line(c,[-4,-.8,0,-3.8,4,-.8,-4,-.8],pigment,1);for(const q of [-2.2,0,2.2])line(c,[q,0,q,2.8],pigment,.85);line(c,[-3.5,3.3,3.5,3.3],pigment,1);}
  c.restore();
 }
 function updatePlaces(places){
  if(!placesList.childElementCount)for(const p of places){
   const b=document.createElement('button'),name=document.createElement('span'),distance=document.createElement('small');
   b.type='button';b.dataset.place=p.id;name.textContent=p.name;b.append(name,distance);
   b.onclick=()=>pickCampusPlace(p.id);placesList.append(b);
  }
  const key=Math.round(playerPos.x)+','+Math.round(playerPos.z);
  if(key===lastPlacesPlayer&&lastSelected===campusPlace.value)return;
  lastPlacesPlayer=key;lastSelected=campusPlace.value;
  for(let i=0;i<places.length;i++){
   const p=places[i],b=placesList.children[i];
   b.setAttribute('aria-pressed',String(p.id===lastSelected));
   b.lastElementChild.textContent=Math.round(Math.hypot(p.x-playerPos.x,p.z-playerPos.z))+' m';
  }
 }
 function draw() {
  if(!ready)return;
  const size=canvas.clientWidth;if(size<1)return;
  const dpr=Math.min(2,window.devicePixelRatio||1), physical=Math.round(size*dpr);
  if(canvas.width!==physical||canvas.height!==physical){canvas.width=canvas.height=physical;}
  c.setTransform(physical/size,0,0,physical/size,0,0);lastWidth=size;
  if(!sheet)sheet=buildSheet();
  const full=campusMapBox.classList.contains('expanded'),span=full?280:driving?95:72, k=size/span;
  const cx=full?0:playerPos.x,cz=full?0:playerPos.z;
  const sx=x=>(x-cx)*k+size/2,sy=z=>(z-cz)*k+size/2;
  c.fillStyle=paper;c.fillRect(0,0,size,size);
  c.drawImage(sheet,sx(-radius),sy(-radius),radius*2*k,radius*2*k);
  const visible=(x,y,m=4)=>x>=m&&y>=m&&x<=size-m&&y<=size-m;
  const small=size<130, textSize=small?9:full&&size>450?12:10, used=[], places=getCampusDestinations();
  function label(txt,x,y,options={}) {
   c.font='600 '+textSize+'px '+font;
   const w=Math.ceil(c.measureText(txt).width)+10,h=textSize+7;
   for(const [dx,dy] of options.offsets||[[10,-h/2],[-w-10,-h/2],[-w/2,9],[-w/2,-h-9]]){
    const a={x:x+dx,y:y+dy,w,h};if(!visible(a.x,a.y,2)||!visible(a.x+w,a.y+h,2))continue;
    if(used.some(b=>a.x<b.x+b.w+1&&a.x+w+1>b.x&&a.y<b.y+b.h+1&&a.y+h+1>b.y))continue;
    used.push(a);c.fillStyle=options.active?'#234661':'#13243dea';
    c.beginPath();if(c.roundRect)c.roundRect(a.x,a.y,w,h,4);else c.rect(a.x,a.y,w,h);c.fill();
    c.strokeStyle=options.active?'#bcf5fc':'#6b8ca8';c.lineWidth=.8;c.stroke();
    c.fillStyle=options.active?'#f0ffff':'#e0ecf5';c.textAlign='left';c.textBaseline='middle';c.fillText(txt,a.x+5,a.y+h/2+.2);
    return a;
   }
  }
  for(const car of cars){
   if(!car.parked||car.entered)continue;
   const x=sx(car.mesh.position.x),y=sy(car.mesh.position.z);
   if(!visible(x,y)||(!full && Math.hypot(car.mesh.position.x-cx,car.mesh.position.z-cz)>32))continue;
   c.save();c.translate(x,y);c.rotate(car.heading);rect(c,0,0,3,6,'#7b9ee0','#dbe7ff');c.restore();
  }
  markers.length=0;if(full)updatePlaces(places);
  for(const n of npcs){const x=sx(n.x),y=sy(n.z);if(visible(x,y))dot(c,x,y,small?1.2:1.9,n.role==='work'&&progress.done.has(n.id)?'#a7e7ba':'#d6a5dc','#2c294c',.65);}
  const goal=storyTarget()||targetNpc(),px=sx(playerPos.x),py=sy(playerPos.z);
  if(goal){
   let dx=sx(goal.x)-px,dy=sy(goal.z)-py;
   const ratio=full?1:Math.min(1,(size*.45-5)/Math.max(1,Math.abs(dx),Math.abs(dy)));
   const gx=px+dx*ratio,gy=py+dy*ratio;
   c.save();c.setLineDash([3,4]);line(c,[px,py,gx,gy],'#ffd48b',1.3);c.restore();
   c.save();c.translate(gx,gy);c.rotate(Math.PI/4);c.fillStyle='#ffc16a';c.fillRect(-3.5,-3.5,7,7);c.strokeStyle='#66472c';c.lineWidth=1.3;c.strokeRect(-3.5,-3.5,7,7);c.restore();
   used.push({x:gx-5,y:gy-5,w:10,h:10});
  }
  used.push({x:px-8,y:py-8,w:16,h:16},{x:4,y:4,w:31,h:25},{x:7,y:size-20,w:50,h:16});
  const byPriority=[...places].sort((a,b)=>Number(b.id===campusPlace.value)-Number(a.id===campusPlace.value));
  for(const p of byPriority){
   const x=sx(p.x),y=sy(p.z);if(!visible(x,y,4))continue;
   const active=campusPlace.value===p.id;
   landmark(x,y,p.id,active,small||!full);
   const area=!small?label(shortNames[p.id]||p.name,x,y,{active}):null;
   if(full)markers.push({id:p.id,x,y,area});
  }
  if(full && size>340){
   c.save();c.textAlign='center';c.textBaseline='middle';c.font='600 10px '+font;c.fillStyle='#e1d9c9';c.fillText('天 纬 路',sx(49),sy(0)+1);
   c.font='600 '+(size>470?13:10)+'px "Songti SC",SimSun,serif';c.fillStyle='#b9d9e6';
   c.fillText('南 苑 教 学 区',sx(0),sy(-70));c.fillText('天 美 艺 术 街 区',sx(-7),sy(64));c.restore();
  }
  c.save();c.translate(px,py);c.rotate(driving?driving.heading:yaw);
  const beam=c.createRadialGradient(0,0,2,0,0,small?13:21);
  beam.addColorStop(0,'#95f8ff68');beam.addColorStop(1,'#9de8fb00');
  c.beginPath();c.moveTo(0,0);c.arc(0,0,small?13:21,-2.14,-1.0);c.closePath();c.fillStyle=beam;c.fill();
  dot(c,0,0,small?5.6:7,'#19364b','#80bac9',1);
  c.beginPath();c.moveTo(0,-7.4);c.lineTo(4.8,4.8);c.lineTo(0,2.6);c.lineTo(-4.8,4.8);c.closePath();
  c.fillStyle='#b5fffb';c.fill();c.strokeStyle='#103548';c.lineWidth=1.1;c.stroke();c.restore();
  c.save();c.translate(14,15);
  dot(c,0,0,small?8:9.5,'#10243dd9','#7096b2',.8);
  c.fillStyle='#d1edf2';c.beginPath();c.moveTo(0,-5.7);c.lineTo(3.1,4.5);c.lineTo(0,2.6);c.lineTo(-3.1,4.5);c.closePath();c.fill();
  c.textBaseline='middle';c.textAlign='left';c.font='bold 9px system-ui';
  c.strokeStyle='#0b172f';c.lineWidth=2;c.strokeText('N',12,.5);c.fillText('N',12,.5);c.restore();
  const meters=full?20:10,length=meters*k,left=9,y=size-8;
  c.fillStyle='#10233cdb';c.fillRect(left-4,y-12,length+9,17);
  line(c,[left,y-2,left,y+1,left+length,y+1,left+length,y-2],'#ccecf6',1);
  c.font='600 8px system-ui';c.textAlign='left';c.textBaseline='middle';c.fillStyle='#e1effa';c.fillText(meters+' m',left,y-5);
 }
 canvas.addEventListener('click',e=>{
  if(!campusMapBox.classList.contains('expanded'))return;
  const box=canvas.getBoundingClientRect(),x=(e.clientX-box.left)*lastWidth/box.width,y=(e.clientY-box.top)*lastWidth/box.height;
  let within=markers.filter(m=>Math.hypot(m.x-x,m.y-y)<10).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
  if(!within)within=markers.find(({area:a})=>a&&x>=a.x&&x<=a.x+a.w&&y>=a.y&&y<=a.y+a.h);
  if(within)pickCampusPlace(within.id);
 });
 drawMap=draw;
 new ResizeObserver(()=>{if(ready)draw();}).observe(canvas);
 new ResizeObserver(()=>{
  if(!campusMapBox.classList.contains('expanded'))document.body.style.setProperty('--atlas-bottom',campusMapBox.getBoundingClientRect().bottom+'px');
 }).observe(campusMapBox);
})();
