'use strict';
// Exhibition fit-out: designed interiors rather than a claim of surveyed restoration.
const fittedRooms=[],lifts=[],newDistrictNpcs=[];let currentStorey=null,liftJourney=null;
const interiorMats=new Map;
function fitMaterial(i){if(interiorMats.has(i))return interiorMats.get(i);const t=campusTexture('campus-interiors.webp');t.colorSpace=THREE.SRGBColorSpace;t.repeat.set(.5,.5);t.offset.set(i%2*.5,i<2?.5:0);const m=new THREE.MeshStandardMaterial({map:t,roughness:.86,side:THREE.DoubleSide});interiorMats.set(i,m);return m;}
function wallArt(g,x,y,z,page,rotation=0,w=2.1){const p=portfolioPlane(page,w,1.35,{roughness:.8,side:THREE.DoubleSide},x,y,z,0,g);p.rotation.y=rotation;return p;}
function roomAction(title,x,z,y,fn){const h=addHotspot(title,x,z,fn);h.floorY=y;h.mark.position.y=y+1.8;h.mark.scale.set(1.4,.35,1);return h;}
function liftMenu(l){if(driving||liftJourney)return;voiceClip=null;show('<small>电梯 / '+l.name+'</small><h2>选择楼层</h2><p>进入轿厢后平稳升降，到站后可以走出参观。楼层为创作展陈示意。</p><div class="actions">'+l.levels.map((y,i)=>'<button data-storey="'+i+'">'+(i+1)+'F · '+['入口展厅','作品画廊','创作工作室','阅读展厅','观景展厅'][i]+'</button>').join('')+'</div>');content.querySelectorAll('[data-storey]').forEach(b=>b.onclick=()=>{const to=+b.dataset.storey,from=groundAt(playerPos.x,playerPos.z);panel.close();keys={};jumpHeight=0;grounded=true;currentStorey={room:l.room,y:from,index:to};playerPos.x=l.x;playerPos.z=l.z;liftJourney={lift:l,from,to:l.levels[to],elapsed:0,duration:1.2+Math.abs(l.levels[to]-from)/3,index:to};toast('电梯运行中 · 前往 '+(to+1)+'F');});}
function floorDeck(g,w,d,y,mat,holeX,holeZ){const shape=new THREE.Shape;shape.moveTo(-w/2,-d/2);shape.lineTo(w/2,-d/2);shape.lineTo(w/2,d/2);shape.lineTo(-w/2,d/2);shape.closePath();const h=new THREE.Path;h.moveTo(holeX-1.17,-holeZ-1.17);h.lineTo(holeX-1.17,-holeZ+1.17);h.lineTo(holeX+1.17,-holeZ+1.17);h.lineTo(holeX+1.17,-holeZ-1.17);h.closePath();shape.holes.push(h);const geo=new THREE.ExtrudeGeometry(shape,{depth:.14,bevelEnabled:false});geo.translate(0,0,-.14);const uv=geo.attributes.uv,pos=geo.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,(pos.getX(i)+w/2)/w,(pos.getY(i)+d/2)/d);const deckMat=mat.clone();deckMat.side=THREE.DoubleSide;const m=mesh(geo,deckMat,0,y,0,g);m.userData.floorDeck=true;m.rotation.x=-Math.PI/2;return m;}
// Sample the same part of the finish atlas continuously across the sill, jambs and lintel.
const windowWallMaterials=new WeakMap();
function windowWallFinish(source){
 if(windowWallMaterials.has(source))return windowWallMaterials.get(source);
 const finish=source.clone();
 // The static batcher groups by texture identity. Keep this projection separate from ordinary box UVs.
 finish.map=source.map.clone();finish.map.needsUpdate=true;
 finish.onBeforeCompile=shader=>{
  shader.uniforms.finishTile={value:new THREE.Vector4(finish.map.offset.x,finish.map.offset.y,finish.map.repeat.x,finish.map.repeat.y)};
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   vec4 wallPoint=vec4(position,1.0);
   #ifdef USE_INSTANCING
    wallPoint=instanceMatrix*wallPoint;
   #endif
   wallPoint=modelMatrix*wallPoint;
   vMapUv=(abs(normal.y)>.5?wallPoint.xz:vec2(wallPoint.x+wallPoint.z,wallPoint.y))/1.85;`);
  const sample=THREE.ShaderChunk.map_fragment.replace('vMapUv','finishTile.xy + (.004 + .992 * fract(vMapUv)) * finishTile.zw');
  shader.fragmentShader='uniform vec4 finishTile;\n'+shader.fragmentShader.replace('#include <map_fragment>',sample);
 };
 windowWallMaterials.set(source,finish);
 return finish;
}
// Use the exterior's opening dimensions for both the interior reveal and the collision volumes.
function wallWithWindows(g,alongX,at,start,end,bottom,top,depth,material,openings,collisionLabel){
 function segment(left,right,low,high,pane=false){
  if(right-left<.001||high-low<.001)return;
  const mid=(left+right)/2,x=alongX?mid:at,z=alongX?at:mid;
  const width=alongX?right-left:depth,length=alongX?depth:right-left;
  if(!pane){
   const finish=openings.length?windowWallFinish(material):material;
   const part=box(width,high-low,length,finish,x,(low+high)/2,z,g);
   part.userData.windowFinish=!!openings.length;
  }
  if(collisionLabel){
   const c=wallCollider(g.position.x+x,g.position.z+z,width,length,collisionLabel,low,high-low);
   if(pane)c.occludesView=false;
  }
 }
 let edge=start;
 for(const {u,width,bottom:sill,top:head} of openings){
  const left=Math.max(edge,u-width/2),right=Math.min(end,u+width/2);
  if(right<=left||head<=bottom||sill>=top)continue;
  segment(edge,left,bottom,top);
  segment(left,right,bottom,sill);
  segment(left,right,head,top);
  segment(left,right,Math.max(bottom,sill),Math.min(top,head),true);
  edge=right;
 }
 segment(edge,end,bottom,top);
}
function fitUpperFloors(room,totalHeight){const g=room.group,w=room.w*2,d=room.d*2;g.userData.fitRoom=true;fittedRooms.push(room);
 // Remove solid upper mass while preserving the exterior facade planes and roof.
 for(const o of [...g.children])if(o.geometry?.type==='BoxGeometry'&&Math.abs(o.geometry.parameters.width-w)<.01&&Math.abs(o.geometry.parameters.depth-d)<.01&&o.geometry.parameters.height>5&&o.position.y>5)o.removeFromParent();
 for(const o of [...g.children])if(o.geometry?.type==='BoxGeometry'&&Math.abs(o.geometry.parameters.width-w)<.01&&o.position.y>3.9&&o.geometry.parameters.height<.3){o.removeFromParent();floorDeck(g,w-.35,d-.35,o.position.y,o.material,w/2-1.65,-d/2+1.8);}
 const levels=[.2];for(let y=room.name.startsWith('天津美术学院美术馆')?5.1:room.group.userData.shopName?5.05:4.35;y+3.2<totalHeight;y+=3.8)levels.push(y);
 for(let k=1;k<levels.length;k++){const y=levels[k];floorDeck(g,w-.35,d-.35,y,fitMaterial(3),w/2-1.65,-d/2+1.8);floorDeck(g,w-.4,d-.4,y+3.45,fitMaterial(0),w/2-1.65,-d/2+1.8);
 for(const side of [-1,1])box(.12,3.45,d-.4,fitMaterial(0),side*(w/2-.23),y+3.45/2,0,g);
 const lining=fitMaterial(k%2?1:0);
 box(w-.4,3.45,.12,lining,0,y+3.45/2,-d/2+.23,g);
 wallWithWindows(g,true,d/2-.23,-w/2+.2,w/2-.2,y,y+3.45,.12,lining,campusMasonry.upperOpenings(g,w,d,y));
 for(let j=0;j<3;j++){
  const id=[0,1,2,3,5,6,7][(k+j)%7], work=workDefs[id], px=-w*.28+j*w*.25;
  wallArt(g,px,y+1.8,-d/2+.32,work.range[0]);
  roomAction((k+1)+'F · '+work.title,room.x+px,room.z-d/2+1.5,y,()=>showWork(id));
 }
 const table=box(2.4,.12,1.2,materials.wood,-w*.22,y+.78,0,g);for(const dx of [-1,1])box(.08,.7,.8,materials.darkMetal,-w*.22+dx,y+.36,0,g);wallCollider(room.x-w*.22,room.z,2.4,1.2,'楼层展台',y,2.8);
 if(k%2===0){for(let j=0;j<5;j++)box(1.8,.12,.45,materials.wood,w*.2,y+.5+j*.45,-d*.22,g);roomAction((k+1)+'F · 创作阅读',room.x+w*.2,room.z,y,()=>{voiceClip=null;show('<h2>创作阅读室</h2><p>从图像、空间到交互，作品的意义来自创作者与观看者共同的解释。</p>')});}
 }
 const l={room,name:room.name,x:room.x+w/2-1.65,z:room.z-d/2+1.8,levels};lifts.push(l);const shaft=new THREE.Group;shaft.position.set(l.x,0,l.z);scene.add(shaft);buildings.push(shaft);
 for(const side of [-1,1]){box(.12,totalHeight,2.5,fitMaterial(2),side*1.2,totalHeight/2,0,shaft);wallCollider(l.x+side*1.2,l.z,.12,2.5,'电梯井侧壁',.2,totalHeight);}box(2.5,totalHeight,.12,fitMaterial(2),0,totalHeight/2,-1.2,shaft);wallCollider(l.x,l.z-1.2,2.5,.12,'电梯井后壁',.2,totalHeight);
 l.cabin=new THREE.Group;l.cabin.userData.dynamicCabin=true;l.cabin.userData.noAutoCollision=true;l.cabin.position.set(l.x,.2,l.z);scene.add(l.cabin);box(2.25,.1,2.3,materials.lightMetal,0,-.05,0,l.cabin);box(2.25,.1,2.3,materials.lightMetal,0,2.8,0,l.cabin);box(2.2,2.7,.05,materials.lightMetal,0,1.35,-1.12,l.cabin);
 for(let k=0;k<levels.length;k++)roomAction((k+1)+'F · 呼叫电梯',l.x,l.z+.85,levels[k],()=>liftMenu(l));
}
let streetDisplayGlass;
function fitStreetPane(g,opening,z){
 const {u,width,bottom,top}=opening,height=top-bottom,cy=(bottom+top)/2;
 streetDisplayGlass??=new THREE.MeshStandardMaterial({color:0xb2d0d2,roughness:.22,transparent:true,opacity:.14,depthWrite:false,side:THREE.DoubleSide});
 const pane=plane(width,height,streetDisplayGlass,u,cy,z,0,g);
 pane.name='沿街展示窗玻璃';
 const rail=materials.darkMetal,edge=.075;
 for(const sign of [-1,1]){
  box(edge,height,.10,rail,u+sign*(width-edge)/2,cy,z,g,false);
  box(width,edge,.11,rail,u,cy+sign*(height-edge)/2,z,g,false);
 }
 box(.05,height,.07,rail,u,cy,z,g,false);
}
function fitArcadeBay(g,u,cinema){
 const d=g.userData.depth,x=g.position.x+u,z=g.position.z+d/2;
 const r=1.4,spring=3,floor=cinema?0:spring;
 const outline=new THREE.Shape();
 outline.moveTo(-r,floor);outline.lineTo(r,floor);
 if(cinema)outline.lineTo(r,spring);
 outline.absarc(0,spring,r,0,Math.PI,false);outline.closePath();
 const masonry=new THREE.ExtrudeGeometry(outline,{depth:.24,bevelEnabled:false,curveSegments:16});
 mesh(masonry,cinema?simple(0x663f3e):arcadeBrickMaterial(),u,0,d/2-.22,g);
 if(cinema){
  wallCollider(x,z-.10,2*r,.24,'影院遮光实墙',.05,spring+.16);
  if(u>0){
   const poster=new THREE.TextureLoader().load('assets/works/ring-drama.webp');poster.colorSpace=THREE.SRGBColorSpace;
   box(2.22,1.36,.08,materials.darkMetal,u,1.98,d/2+.05,g);
   plane(2.12,1.20,new THREE.MeshStandardMaterial({map:poster,roughness:.87}),u,1.98,d/2+.10,0,g);
  }
 }else{
  const bottom=.94;
  box(2*r,bottom,.24,arcadeBrickMaterial(),u,bottom/2,d/2-.10,g);
  fitStreetPane(g,{u,width:2*r,bottom,top:spring},d/2-.10);
  wallCollider(x,z-.10,2*r,.24,'橱窗砖台',.05,bottom-.05);
  const glass=wallCollider(x,z-.10,2*r,.12,'固定橱窗',bottom,spring-bottom);
  glass.occludesView=false;
 }
 const entry=campusDoorways.findIndex(door=>door.name===g.userData.name&&Math.abs(door.x-x)<.01&&Math.abs(door.z-z)<.01);
 if(entry>=0)campusDoorways.splice(entry,1);
}
function fitArcade(g,serial){const {width:w,depth:d}=g.userData,x=g.position.x,z=g.position.z;const titles=['纸间 · 文创商店','回声 · 作品画廊','光影 · 短剧影院','手作 · 材料商店','新作 · 青年艺术展','书页 · 艺术书店'],title=titles[serial%6];g.userData.shopName=title;interiors.push({x,z,w:w/2,d:d/2,name:title,group:g});
 const cinema=serial===2;
 if(cinema){
  for(const side of [-1,1])fitArcadeBay(g,side*w/3,true);
  box(3.34,.34,.14,simple(0x896f5c),0,.37,-d/2-.17,g);
 }else{
  // The rear approach serves the through-shops. The auditorium's rear wall carries the projection screen.
  campusMasonry.rearDoorTrim(g,d);
  for(let i=colliders.length-1;i>=0;i--){const c=colliders[i];if(c.label?.endsWith('后墙')&&Math.abs(c.x-x)<.01&&Math.abs(c.z-(z-d/2))<.01)colliders.splice(i,1);}
  for(const o of [...g.children])if(o.geometry?.type==='BoxGeometry'&&Math.abs(o.position.z+d/2)<.01&&o.geometry.parameters.width===w&&o.geometry.parameters.height===4.8)o.removeFromParent();
  const span=(w-3.2)/2;
  for(const side of [-1,1]){
   box(span,4.7,.25,fitMaterial(1),side*(1.6+span/2),2.55,-d/2,g);
   wallCollider(x+side*(1.6+span/2),z-d/2,span,.25,title+'后门两侧',.2,4.7);
  }
  box(3.2,1.2,.25,fitMaterial(1),0,4.2,-d/2,g);
  if(serial===0||serial===3||serial===5)fitArcadeBay(g,w/3,false);
 }
 for(const side of [-1,1])box(.08,4.49,d-.5,fitMaterial(cinema?2:0),side*(w/2-.22),2.445,0,g);
 arcadeFrontage(g,serial,title);
 if(serial===2){
  buildCinema(g,x,z,w,d);
  const px=-w/2+1.1,pz=d/2-1.6;
  interiorFurniture(1.25,.78,.72,materials.wood,px,.60,pz,g,'放映检修台');
  box(.62,.27,.39,materials.darkMetal,px,1.12,pz,g);
  addHotspot('检修放映机',x+px+1,z+pz,()=>storyObject('projector','放映机检修台','接好备用电源，调整镜头，在幕布上对齐第一帧。'),'projector');return;
 }
 if(serial===5){
  const px=-2.2,pz=d/2-1.3;
  interiorFurniture(1.44,.78,.72,materials.wood,px,.60,pz,g,'青竹茶席备品柜');
  box(.54,.32,.36,materials.darkMetal,px,1.14,pz,g);
  cyl(.11,.08,.14,simple(0xdac6a0),px+.52,1.09,pz,g);
  addHotspot('青竹茶席 · 取备用电源',x+px,z+pz-1.0,()=>storyObject('battery','茶席的备用电源','阿茶给电源套上提带。下一站是 A 楼一层的中央展台。'),'battery');
 }
 const shelves=serial%2===0||serial===5;
 for(const side of [-1,1])for(let j=0;j<3;j++){
  const page=[4,10,16,27,35,40][(serial+j)%6];
  if(shelves&&j===1)wallArt(g,side*2.70,1.72,-d/2+.24,page,0,1.5);
  else wallArt(g,side*(w/2-.3),2,-3+j*3,page,-side*Math.PI/2,2.2);
 }
 if(serial%2===0||serial===5){for(const side of [-1,1]){const sx=side*(w/2-1.1);arcadeShelfFrame(g,sx,side);for(let j=0;j<4;j++)box(.75,.1,3.5,materials.wood,sx,.7+j*.55,0,g);for(let k=0;k<10;k++)box(.12,.3,.3,simple([0x59756c,0xbd835b,0xd2bb8c][k%3]),sx,1.0+(k%3)*.55,-1.4+(k%5)*.65,g);wallCollider(x+sx,z,.8,3.5,'商店陈列架',.2,2.5);}roomAction('浏览文创与设计',x+2,z+1,.2,()=>{voiceClip=null;show('<h2>'+title+'</h2><p>这里是虚拟文创展售空间。查看设计作品，了解从概念到物件的过程。</p><button id="shopWork">查看设计系列</button>');$('#shopWork').onclick=()=>showWork(6)});}else roomAction('进入 '+title,x+2,z+1,.2,()=>showWork(serial%8));
 const n={name:title.split(' · ')[0]+'店主',short:title,x:x-3,z:z+2,role:'district-shop-'+serial,color:0xb8b29d};npcs.push(n);newDistrictNpcs.push(n);
}
let cinemaVideo=null,cinemaHls=null,cinemaScreen=null,cinemaMask=null;
let cinemaViewerOpen=false,cinemaSourceFailed=false,cinemaViewerVolume=1,cinemaViewerMuted=false;
function buildCinema(g,x,z,w,d){buildCinema.center={x,z};buildCinema.roomGroup=g;box(w-.5,4.4,.12,fitMaterial(2),0,2.4,-d/2+.8,g);cinemaMask=framedArtPlane(w-3,2.6,new THREE.MeshBasicMaterial({color:0x14181b}),0,2.5,-d/2+1,0,g);
 const cinemaTitle=textTexture('海风影院 / 完整短剧','#172829','#f6e2b4');
 cinemaScreen=plane(1,1,new THREE.MeshBasicMaterial({map:cinemaTitle}),0,0,.014,0,cinemaMask);
 fitCinemaScreen(cinemaTitle.image.width/cinemaTitle.image.height);
 if(cinemaVideo?.readyState>=2)projectCinemaVideo(cinemaVideo);for(let row=0;row<3;row++)for(const side of [-1,1])for(let col=0;col<3;col++){const xx=side*(1.5+col*1.25),zz=-1+row*1.8;box(.9,.16,.8,simple(0x6e3d42),xx,.65,zz,g);box(.9,.85,.16,simple(0x6e3d42),xx,1,zz+.4,g);wallCollider(x+xx,z+zz,.9,1.0,'影院座椅',.2,1.3);}roomAction('影院 · 播放 / 暂停短剧',x,z+3,.2,toggleCinema);roomAction('影院 · 全屏观看完整短剧',x,z-3,.2,()=>showWork(9));const n={name:'影院值班员 · 小映',short:'室内影院',x:x+5,z:z+4,role:'district-cinema',color:0xbd9c93};npcs.push(n);newDistrictNpcs.push(n);}
function fitCinemaScreen(aspect){
 if(!cinemaMask||!(aspect>0))return;
 const bounds=cinemaMask.geometry.parameters;
 const height=Math.min(bounds.height,bounds.width/aspect);
 cinemaScreen.scale.set(height*aspect,height,1);
}
function updateCinemaSound(){
 if(!cinemaVideo||cinemaViewerOpen||!buildCinema.center)return;
 const inside=indoor?.group===buildCinema.roomGroup&&groundAt(playerPos.x,playerPos.z)<1;
 const distance=Math.hypot(playerPos.x-buildCinema.center.x,playerPos.z-buildCinema.center.z);
 cinemaVideo.muted=!inside;
 cinemaVideo.volume=inside?Math.max(0,.65*(1-distance/28)):0;
}
function projectCinemaVideo(video){
 if(cinemaVideo!==video||!cinemaScreen||cinemaScreen.material.map?.image===video)return;
 const previous=cinemaScreen.material.map;
 const texture=new THREE.VideoTexture(video);texture.colorSpace=THREE.SRGBColorSpace;
 cinemaScreen.material.map=texture;cinemaScreen.material.needsUpdate=true;
 previous?.dispose();fitCinemaScreen(video.videoWidth/video.videoHeight);
}
function getCinemaVideo(){
 if(cinemaVideo&&!cinemaSourceFailed)return cinemaVideo;
 if(cinemaVideo){
  cinemaVideo.pause();cinemaHls?.destroy();cinemaHls=null;
  cinemaVideo.removeAttribute('src');cinemaVideo.load();
 }
 const video=document.createElement('video');cinemaVideo=video;cinemaSourceFailed=false;
 video.playsInline=true;video.crossOrigin='anonymous';video.preload='metadata';
 function failed(message){
  if(cinemaVideo!==video)return;
  cinemaSourceFailed=true;
  const label=document.querySelector('#dramaError');
  if(cinemaViewerOpen&&label)label.textContent=message;else toast(message);
 }
 video.addEventListener('error',()=>failed('短剧加载失败，可重新打开或下载完整版。'));
 video.addEventListener('loadeddata',()=>projectCinemaVideo(video),{once:true});
 video.addEventListener('resize',()=>{if(cinemaVideo===video)fitCinemaScreen(video.videoWidth/video.videoHeight);});
 cinemaHls=connectDramaSource(video,failed);
 return video;
}
function openCampusCinemaViewer(slot){
 cinemaViewerOpen=true;
 const video=getCinemaVideo();
 video.controls=true;video.dataset.drama='';video.volume=cinemaViewerVolume;video.muted=cinemaViewerMuted;
 slot.replaceWith(video);
}
function closeCampusCinemaViewer(){
 if(!cinemaViewerOpen)return;
 const video=cinemaVideo;
 cinemaViewerVolume=video.volume;cinemaViewerMuted=video.muted;
 video.pause();video.remove();video.controls=false;delete video.dataset.drama;
 cinemaViewerOpen=false;updateCinemaSound();
}
function toggleCinema(){
 const video=getCinemaVideo();if(cinemaSourceFailed){showWork(9);return;}
 updateCinemaSound();
 if(video.paused)video.play().then(()=>toast('影院放映中 · E 可暂停')).catch(()=>toast('短剧暂未播放，请再按 E 重试'));
 else{video.pause();toast('短剧已暂停');}
}
const districtStreet=makeStreet;makeStreet=async function(){await campusYield();await districtStreet();for(const tree of cherryTrees){if(campusBudgetExceeded())await campusYield();tree.userData.noAutoCollision=true;}for(const o of [...scene.children]){if(campusBudgetExceeded())await campusYield();if(o.isMesh&&o.geometry?.type==='PlaneGeometry'&&Math.abs(o.position.x+15)<.01&&Math.abs(o.position.z-9)<.01)o.removeFromParent();}
 let serial=0;for(const g of [...buildings]){if(campusBudgetExceeded())await campusYield();if(g.userData?.name==='天美艺术街区 · 展坊')fitArcade(g,serial++);}
 for(const room of [...interiors]){if(campusBudgetExceeded())await campusYield();room.group?.traverse(o=>{if(o.isMesh&&o.geometry?.type==='BoxGeometry'&&o.geometry.parameters.height>=2&&o.geometry.parameters.height<=4.8&&!o.userData.windowFinish&&!o.material?.transparent&&o.material?.map?.name!=='portfolio') {const p=o.geometry.parameters;if(p.width<.4||p.depth<.4)o.material=fitMaterial(0);}});if(room.group?.userData.shopName)fitUpperFloors(room,10.8);else if(room.index===0)fitUpperFloors(room,19.2);else if(room.index===11)fitUpperFloors(room,10.8);else if(room.name.startsWith('天津美术学院美术馆'))fitUpperFloors(room,15);}
 // Fill the belt between the retained campus and the outer perimeter, keeping 12m roads.
 for(const x of [-85,85]){if(campusBudgetExceeded())await campusYield();plane(50,12,pbr('asphalt',12,3),x,.216,0);}
 for(const x of [-76,76]){if(campusBudgetExceeded())await campusYield();plane(12,174,pbr('asphalt',3,40),x,.075,1);for(let z=-78;z<85;z+=6){if(Math.abs(z)<8||Math.abs(z+80)<7||Math.abs(z-76)<7)continue;if(campusBudgetExceeded())await campusYield();box(.14,.012,2.7,simple(0xe8dfbd),x,.09,z);}for(const side of [-1,1])for(const [a,b] of [[-73,-6],[6,69]]){if(campusBudgetExceeded())await campusYield();box(1.7,.12,b-a,materials.stone,x+side*6.8,.1,(a+b)/2);}}
 for(const z of [-80,76]){if(campusBudgetExceeded())await campusYield();plane(220,12,pbr('asphalt',50,3),0,.079,z);for(let x=-80;x<85;x+=6){if(Math.abs(Math.abs(x)-76)<8)continue;if(campusBudgetExceeded())await campusYield();box(2.7,.012,.14,simple(0xe8dfbd),x,.09,z);}}
 for(const x of [-57,57]){if(campusBudgetExceeded())await campusYield();for(const z of [-62,57]){if(campusBudgetExceeded())await campusYield();const g=buildBuilding(x,z,14,16,16,0xd6ccbb,'外围街坊 · 建筑示意',22);g.userData.districtInfill=true;}}
 for(const [x,z] of [[-90,-60],[-90,-24],[-90,25],[-90,60],[90,-55],[90,-20],[90,25],[90,59]]){if(campusBudgetExceeded())await campusYield();const g=buildBuilding(x,z,12,18,18,0xd7cab6,'街区配楼 · 建筑示意',22);g.userData.districtInfill=true;}
 for(const [i,x,z] of [[0,-68,34],[1,68,47],[2,-68,-40],[3,68,-48]]){if(campusBudgetExceeded())await campusYield();const n={name:['街区导览员 · 小津','写生者 · 林墨','骑行访客 · 可可','城市观察员 · 阿远'][i],short:'街区漫游',x,z,role:'district-walk-'+i,color:0xc0b29c};npcs.push(n);newDistrictNpcs.push(n);streetLamp(x,z+3);}
};
const districtPopulate=populate;populate=async function(){await campusYield();await districtPopulate();for(const n of newDistrictNpcs){if(campusBudgetExceeded())await campusYield();n.mesh.position.set(n.x,baseLevelGround(n.x,n.z),n.z);n.marker.position.set(n.x,3.12,n.z);}};
// Existing campus populate reassigns coordinates: retain positions before calling it.
const districtPositions=new Map;const savedDistrictStreet=makeStreet;makeStreet=async function(){await campusYield();await savedDistrictStreet();for(const n of newDistrictNpcs){if(campusBudgetExceeded())await campusYield();districtPositions.set(n,{x:n.x,z:n.z});}};
const restoreDistrictPopulate=populate;populate=async function(){await campusYield();await restoreDistrictPopulate();for(const n of newDistrictNpcs){if(campusBudgetExceeded())await campusYield();Object.assign(n,districtPositions.get(n));n.mesh.position.set(n.x,.2,n.z);n.marker.position.set(n.x,3.12,n.z);}};
const districtTalk=talk;talk=function(n){if(!n.role.startsWith('district-'))return districtTalk(n);voiceClip=null;show('<h2>'+n.name+'</h2><p>'+(n.role==='district-cinema'?'欢迎来到海风影院。中央通道保留通行空间，靠近播放提示按 E，幕布将播放作者的完整短剧。':'这里连接校园与城市。拱廊内的商铺和艺术展开放参观，也可以乘电梯看看楼上的作品。')+'</p>');};
const baseLevelGround=groundAt;groundAt=function(x,z){if(currentStorey&&Math.abs(x-currentStorey.room.x)<currentStorey.room.w-.2&&Math.abs(z-currentStorey.room.z)<currentStorey.room.d-.2)return currentStorey.y;return baseLevelGround(x,z);};
canMove=function(x,z,r=.28){if(liftJourney)return false;if(currentStorey&&currentStorey.y>1&&(Math.abs(x-currentStorey.room.x)>currentStorey.room.w-.5||Math.abs(z-currentStorey.room.z)>currentStorey.room.d-.5))return false;const y=groundAt(x,z)+jumpHeight;return x>-worldBound+r&&x<worldBound-r&&z>-120+r&&z<120-r&&!colliders.some(c=>c.minY<y+1.65&&c.maxY>y+.15&&Math.abs(x-c.x)<c.w+r&&Math.abs(z-c.z)<c.d+r);};
const districtInteriorUpdate=updateInteriors;
updateInteriors=function(dt){
 districtInteriorUpdate(dt);nearHotspot=null;
 let closest=2;
 const y=groundAt(playerPos.x,playerPos.z),view=camera.matrixWorldInverse.elements;
 for(const h of hotspots){
  const dy=Math.abs((h.floorY??.2)-y),d=Math.hypot(playerPos.x-h.x,playerPos.z-h.z);
  const mark=h.mark,p=mark.position;
  const depth=-(view[2]*p.x+view[6]*p.y+view[10]*p.z+view[14]);
  const accessible=hotspotAccessible(h);
  mark.visible=accessible&&d<8&&dy<1.5&&depth>1;
  if(mark.visible){
   const fullWidth=mark.userData.fullWidth??(mark.userData.fullWidth=mark.scale.x);
   const width=Math.min(fullWidth,depth*.23*Math.min(1,camera.aspect));
   mark.scale.set(width,width/4,1);
  }
  if(accessible&&d<closest&&dy<1.5&&!driving){nearHotspot=h;closest=d;}
 }
 if(nearHotspot){$('#hint').textContent=$('#interact').textContent=hotspotPrompt(nearHotspot.title);$('#interact').disabled=false;}
 if(currentStorey)$('#roomBadge').textContent='室内 / '+currentStorey.room.name+' · '+(currentStorey.index+1)+'F · 电梯可返回一楼';
};
const districtUpdate=updateExpansion;updateExpansion=function(dt){if(liftJourney){const j=liftJourney;j.elapsed+=dt;const t=Math.min(1,j.elapsed/j.duration),s=t*t*(3-2*t);currentStorey.y=THREE.MathUtils.lerp(j.from,j.to,s);playerPos.x=j.lift.x;playerPos.z=j.lift.z;keys={};jumpHeight=0;j.lift.cabin.position.y=currentStorey.y;if(t===1){currentStorey.y=j.to;currentStorey.index=j.index;if(j.index===0)currentStorey=null;liftJourney=null;toast('电梯已到站 · 沿中央开口走出');}}districtUpdate(dt);if(cinemaVideo&&!cinemaVideo.paused)updateCinemaSound();};
const groundCapsuleTest=hitCapsuleActor;hitCapsuleActor=function(a,x,z,r=.3){if(Math.abs(a.group.position.y-groundAt(x,z))>1.8)return false;return groundCapsuleTest(a,x,z,r);};
const districtHome=$('#home').onclick;$('#home').onclick=()=>{currentStorey=null;liftJourney=null;districtHome();};
