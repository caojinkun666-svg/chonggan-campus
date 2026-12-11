'use strict';
// Everyday campus vignettes: fixed floor-aware anchors, bounded animation budget.
const campusLife=[],lifeSpecs=[],lifeProps=[],outerShops=[];let activeLifeCount=0;
const expandedMuseumBuild=buildBuilding;buildBuilding=function(x,z,w,d,h,color,name,index){if(name.startsWith('办公楼')){x=53;w=18;d=32;}return expandedMuseumBuild(x,z,w,d,h,color,name,index);};
function lifeBox(g,w,h,d,mat,x,y,z){return box(w,h,d,mat,x,y,z,g);}
function studyDesk(g,x,z,y){box(1.5,.09,.72,materials.wood,x,y+.77,z,g);for(const dx of [-.61,.61])for(const dz of [-.25,.25])box(.055,.72,.055,materials.darkMetal,x+dx,y+.36,z+dz,g);wallCollider(g.position.x+x,g.position.z+z,1.5,.72,'学习桌 · 实体碰撞',y,2.7);box(.47,.025,.31,simple(0xe9e1c8),x-.24,y+.83,z-.19,g);box(.38,.035,.29,simple(0x54796e),x+.24,y+.83,z-.19,g);box(.44,.1,.4,materials.wood,x,y+.43,z-.89,g);box(.44,.45,.06,materials.wood,x,y+.67,z-1.09,g);for(const dx of [-.17,.17])for(const dz of [-.15,.15])box(.045,.42,.045,materials.darkMetal,x+dx,y+.21,z-.89+dz,g);}
function planLife(name,x,z,y,type,heading=Math.PI,partner=null){const item={name,x,z,y,type,heading,partner};lifeSpecs.push(item);return item;}
function chatPoint(title,x,z,y,lines){roomAction(title,x,z,y,()=>{voiceClip=null;show('<small>校园日常 / '+title+'</small><h2>'+title+'</h2>'+lines.map(t=>'<p>'+t+'</p>').join(''));});}
function ceilingDetail(room,l){const w=room.w*2,d=room.d*2,g=room.group;for(let k=1;k<l.levels.length;k++){const y=l.levels[k]+3.4;for(const dx of [-w*.28,0,w*.28]){box(.12,.16,d-.6,simple(0xc5bba8),dx,y,0,g);box(1.2,.05,.45,new THREE.MeshStandardMaterial({color:0xf4ead4,emissive:0xf1dfb0,emissiveIntensity:.65}),dx,y-.13,0,g);}}const top=l.levels.at(-1)+3.48;box(w-.35,.12,d-.35,simple(0xe4dfd2),0,top,0,g);g.userData.closedRoofY=top;}
function outfitShop(g,index){const w=g.userData.width,d=g.userData.depth,x=g.position.x,z=g.position.z;const names=['拾光 · 画材店','纸舟 · 文创铺','墨间 · 艺术书屋','陶语 · 手作店'];g.userData.shopName=names[index%4];outerShops.push(g);interiors.push({x,z,w:w/2,d:d/2,name:g.userData.shopName,group:g});
 for(const opening of campusMasonry.shopfrontOpenings(w))fitStreetPane(g,opening,d/2-.11);
 for(const side of [-1,1]){box(.08,3.8,d-.6,fitMaterial(0),side*(w/2-.22),2.1,0,g);for(let row=0;row<4;row++)box(.65,.09,d*.5,materials.wood,side*(w/2-1),.65+row*.58,0,g);for(let j=0;j<16;j++)box(.18,.3,.3,simple([0x738d7d,0xc29b6a,0x9c7e98][j%3]),side*(w/2-1),1+(j%3)*.58,-d*.2+(j%5)*d*.08,g);wallCollider(x+side*(w/2-1),z,.7,d*.5,'外围商铺货架',.2,2.8);}
 box(2.5,.95,.8,materials.wood,-1,.675,-d*.21,g);wallCollider(x-1,z-d*.21,2.5,.8,'商铺收银柜台',.2,2.7);box(.45,.35,.06,materials.darkMetal,-1,.2+1.12,-d*.21,g);facadeSign(g.userData.shopName,x,3.9,z+d/2+.2,5).scale.y=.5;
 chatPoint('浏览 '+g.userData.shopName,x+1.5,z+1,.2,['店员：这些画材、书籍和手作陈列组成了校园周边的日常。','顾客：我想挑一件能记录今天观察的物件。']);if(index<6){planLife('店员',x-1,z-d*.21-.9,.2,'sell',Math.PI);planLife('选购的同学',x-1,z-d*.21+1.2,.2,'buy',0);}}
const livedStreet=makeStreet;makeStreet=async function(){await campusYield();await livedStreet();for(const l of lifts){if(campusBudgetExceeded())await campusYield();const r=l.room;ceilingDetail(r,l);if(r.index===0){for(let k=1;k<l.levels.length;k++){if(campusBudgetExceeded())await campusYield();const y=l.levels[k];for(const dx of [-1.5,6]){if(campusBudgetExceeded())await campusYield();studyDesk(r.group,dx,2.4,y);planLife(k%2?'阅读的同学':'绘图的同学',r.x+dx,r.z+1.51,y,'study');}chatPoint((k+1)+'F · 同学的讨论',r.x+2,r.z+.6,y,['同学甲：同一幅作品，为什么每个人注意到的细节不同？','同学乙：也许真正重要的是，先说出自己看到了什么，再听听对方。']);}}
 else if(r.name.startsWith('天津美术学院美术馆')){for(let k=0;k<l.levels.length;k++){if(campusBudgetExceeded())await campusYield();const y=l.levels[k];for(const dx of [3,6]){if(campusBudgetExceeded())await campusYield();wallArt(r.group,dx,y+1.8,r.d-.35,[35,40][dx===3?0:1],Math.PI,2.5);}planLife('参观者',r.x-3,r.z+4,y,'talk',-Math.PI/2);planLife('导览员',r.x-1,r.z+4,y,'explain',Math.PI/2);chatPoint((k+1)+'F · 展览导览',r.x-2,r.z+6,y,['导览员：这组作品讨论空间与人的关系，可以走近观察材料和动线。','参观者：我更在意这些空间给人的感受，而不仅是图像上的秩序。']);}}
 else {const y=l.levels[1];if(y){studyDesk(r.group,-1.5,1.6,y);planLife('工作坊同学',r.x-1.5,r.z+.71,y,'study');}}
 }
 let shop=0;for(const g of buildings.filter(g=>g.userData.districtInfill)){if(campusBudgetExceeded())await campusYield();outfitShop(g,shop++);}
 for(const r of interiors.filter(r=>r.group?.userData.shopName&&!r.group.userData.districtInfill)){if(campusBudgetExceeded())await campusYield();const g=r.group;if(g.userData.shopName.includes('影院'))continue;const x=r.x-2.5,z=r.z-1.5;box(2.4,.9,.7,materials.wood,-2.5,.65,-1.5,g);wallCollider(x,z,2.4,.7,'街区售卖柜台',.2,2.8);box(.5,.35,.06,materials.darkMetal,-2.5,1.25,-1.5,g);planLife('货员',x,z-.9,.2,'sell',Math.PI);planLife('正在选购的同学',x,z+1.2,.2,'buy',0);chatPoint('店内交流',x+2,z+1.2,.2,['顾客：可以介绍一下这件作品的制作过程吗？','店员：当然，先从草图的选择开始，再看看材料如何改变最后的形式。']);}
 // Basketball and tennis, using the existing court dimensions and clear circulation.
 for(const [x,z] of [[-31,-25],[-27,-21],[-32,-18],[-26,-28]]){if(campusBudgetExceeded())await campusYield();planLife('篮球场同学',x,z,baseLevelGround(x,z),'basket',0);}
 for(const [x,z,heading] of [[-32,-62,Math.PI],[-32,-44,0]]){if(campusBudgetExceeded())await campusYield();planLife('网球场同学',x,z,baseLevelGround(x,z),'tennis',heading);}
 chatPoint('球场边的对话',-38,-25,.24,['同学甲：再传一次，注意看队友的位置！','同学乙：创作也像打球，先观察，再回应。']);chatPoint('网球练习',-39,-43,.23,['同学甲：这一球试着打向对角线。','同学乙：好，先找准节奏，再调整挥拍。']);
};
function poseBone(a,name,x=0,z=0){const p=a.lifeBones.get(name);if(!p)return;p.b.quaternion.copy(p.q);p.b.rotateX(x);p.b.rotateZ(z);}
function createLife(spec,i){const a=makeActor(i%3?civilianAsset:personAsset,[0xe0d1cb,0xc1cdd2,0xd5d9bd,0xb8cbc2][i%4],1.72+(i%3)*.04);a.ambient=true;a.lifeSpec=spec;const idlePose=saveBonePose(a);a.mixer.stopAllAction();for(const p of idlePose){p.b.position.copy(p.p);p.b.quaternion.copy(p.q);}a.group.position.set(spec.x,spec.y,spec.z);a.group.rotation.y=spec.heading;a.group.userData.noAutoCollision=true;scene.add(a.group);a.lifeBones=new Map;for(const p of idlePose)a.lifeBones.set(p.b.name,p);a.model.visible=false;const bubble=label('');bubble.position.set(0,2.25,0);bubble.scale.set(1.75,.4,1);a.group.add(bubble);a.bubble=bubble;campusLife.push(a);if(courtTeams[spec.type]){courtTeams[spec.type].push(a);if(spec.type==='tennis')makeCampusRacket(a);}
 return a;}
let basketBall=null,tennisBall=null;
let lastBasketHeight = NaN, basketFalling = false;
let lastTennisZ = NaN, tennisDirection = 0;
function updateCourtSounds() {
 if (basketBall?.visible) {
  const height = basketBall.position.y;
  if (basketFalling && height > lastBasketHeight && lastBasketHeight < .56) {
   window.islandMusic?.playCourtHit?.('basket', basketBall.position);
  }
  if (height !== lastBasketHeight) basketFalling = height < lastBasketHeight;
  lastBasketHeight = height;
 } else {lastBasketHeight = NaN; basketFalling = false;}
 if (tennisBall?.visible && !courtTeams.tennis.breakPoint) {
  const z = tennisBall.position.z, direction = Math.sign(z - lastTennisZ);
  if (direction && tennisDirection && direction !== tennisDirection) {
   const receiver = campusLife.find(a => a.lifeSpec.type === 'tennis' && a.model.visible && !a.ragdoll && Math.abs(a.group.position.z - z) < 2.2);
   if (receiver) window.islandMusic?.playCourtHit?.('tennis', tennisBall.position);
  }
  if (direction) tennisDirection = direction;
  lastTennisZ = z;
 } else {lastTennisZ = NaN; tennisDirection = 0;}
}
const livedPopulate=populate;populate=async function(){await campusYield();await livedPopulate();for(let i=0;i<lifeSpecs.length;i++){if(campusBudgetExceeded())await campusYield();createLife(lifeSpecs[i],i);}basketBall=mesh(new THREE.SphereGeometry(.12,16,12),simple(0xb5652f),-31,.4,-25);for(const angle of [0,Math.PI/2]){if(campusBudgetExceeded())await campusYield();const stripe=mesh(new THREE.TorusGeometry(.121,.004,4,32),simple(0x332b25),0,0,0,basketBall);stripe.rotation.y=angle;}basketBall.userData.dynamicCabin=true;basketBall.userData.noAutoCollision=true;tennisBall=mesh(new THREE.SphereGeometry(.034,10,8),simple(0xccdf5b),-32,1,-53);tennisBall.userData.dynamicCabin=true;tennisBall.userData.noAutoCollision=true;};
function animateLifeActor(a,t){const s=a.lifeSpec;for(const p of a.lifeBones.values()){p.b.position.copy(p.p);p.b.quaternion.copy(p.q);}const breathPhase=t*.82+s.x*.61+s.z*.37, sway=Math.sin(breathPhase), glance=Math.sin(breathPhase*.54);
 poseBone(a,'Spine',.020*sway,.019*glance);
 poseBone(a,'Spine1',.016*Math.sin(breathPhase+1),-.014*glance);
 const neck=a.lifeBones.get('Neck');if(neck)neck.b.rotateY(.078*glance);
 if(s.type==='study'){poseBone(a,'LeftUpLeg',-Math.PI/2);poseBone(a,'RightUpLeg',-Math.PI/2);poseBone(a,'LeftLeg',Math.PI/2);poseBone(a,'RightLeg',Math.PI/2);poseBone(a,'Head',.12+.047*sway,.026*glance);}
 else {
  poseBone(a,'Head',.043*sway,.029*glance);
  for(const [side,sign] of [['Left',-1],['Right',1]]){
   poseBone(a,side+'Arm',.043*Math.sin(breathPhase+sign),.022*sign*sway);
   poseBone(a,side+'ForeArm',.047*Math.sin(breathPhase+sign*.8),.015*glance);
  }
 }
 a.group.updateMatrixWorld(true);if(s.type==='study'){const hip=a.model.getObjectByName('Hips');if(hip)a.group.position.y+=s.y+.61-hip.getWorldPosition(new THREE.Vector3).y;}else{if(a.lifeGroundOffset===undefined){const sole=actorSoleHeight(a);if(Number.isFinite(sole))a.lifeGroundOffset=a.group.position.y-sole;}a.group.position.y=s.y+(a.lifeGroundOffset||0);}a.group.updateMatrixWorld(true);
 const phase=Math.floor(t/4+Math.abs(s.x)%3)%4;const messages=s.type==='study'?['先看这处光影。','这张草图很有意思。','我再修改一下。','我们交换看法吧。']:s.type==='buy'||s.type==='sell'?['这件作品怎么制作？','可以看看这份草图。','这个材料很特别。','谢谢，我再看看。']:s.type==='tennis'?['看球！','调整一下节奏。','再来一球！','好球。']:s.type==='basket'?['传这里！','好球！','注意队友！','再来一次。']:['你注意到什么？','这里的光很柔和。','这件作品值得再看。','听听不同的看法。'];if(a.bubble.userData.line!==phase){a.bubble.material.map.dispose();a.bubble.material.map=textTexture(messages[phase]);a.bubble.userData.line=phase;}a.bubble.visible=(Math.floor(t/3)+campusLife.indexOf(a))%3===0;}
const wheelContactPoint=new THREE.Vector3;
function groundVehicle(c){if(c.parked&&!c.entered&&c.lastImpact===-10&&c.groundSupport!==undefined)return;if(!c.contactCorners){c.contactCorners=[];for(const w of c.wheels)w.traverse(m=>{if(!m.isMesh||!m.geometry)return;if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();const b=m.geometry.boundingBox,points=[],pos=m.geometry.attributes.position;const stride=Math.max(1,Math.floor(pos.count/128));for(let i=0;i<pos.count;i+=stride)points.push(new THREE.Vector3().fromBufferAttribute(pos,i));c.contactCorners.push({m,points});});}c.mesh.updateMatrixWorld(true);let min=Infinity;for(const {m,points} of c.contactCorners)for(const p of points){wheelContactPoint.copy(p).applyMatrix4(m.matrixWorld);min=Math.min(min,wheelContactPoint.y);}if(Number.isFinite(min)){const target=baseLevelGround(c.mesh.position.x,c.mesh.position.z)+(c.bounce||0);c.mesh.position.y+=target-min;c.mesh.updateMatrixWorld(true);c.wheelGroundError=min-target;c.groundSupport=c.mesh.position.y-target;}}
const livedUpdate=updateExpansion;updateExpansion=function(dt){livedUpdate(dt);for(const c of cars)if(c===driving||Math.hypot(c.mesh.position.x-playerPos.x,c.mesh.position.z-playerPos.z)<40)groundVehicle(c);const floor=groundAt(playerPos.x,playerPos.z),rank=campusLife.filter(a=>!courtTeams[a.lifeSpec.type]).map(a=>({a,d:(a.group.position.x-playerPos.x)**2+(a.group.position.z-playerPos.z)**2})).filter(v=>v.d<32*32&&Math.abs(v.a.lifeSpec.y-floor)<2).sort((a,b)=>a.d-b.d);const active=new Set(rank.slice(0,campusTouchDevice?4:8).map(v=>v.a));activeLifeCount=active.size;for(const a of campusLife){if(courtTeams[a.lifeSpec.type])continue;a.model.visible=active.has(a);a.bubble.visible=false;if(active.has(a)&&!a.ragdoll&&(!campusTouchDevice||time-(a.lastLifeUpdate||-1)>.065)){a.lastLifeUpdate=time;animateLifeActor(a,time);}}updateCampusCourts(time,floor);
 // Resolve stationary penetration too, including a landing inside furniture.
 updateCourtSounds();
 if(!driving&&!sitting&&!liftJourney){const y=groundAt(playerPos.x,playerPos.z)+jumpHeight;for(const c of colliders){if(!/桌|台|货架/.test(c.label||'')||c.minY>y+1.6||c.maxY<y+.1)continue;const dx=Math.abs(playerPos.x-c.x),dz=Math.abs(playerPos.z-c.z),px=c.w+.29-dx,pz=c.d+.29-dz;if(px>0&&pz>0){if(px<pz)playerPos.x+=Math.sign(playerPos.x-c.x||1)*px;else playerPos.z+=Math.sign(playerPos.z-c.z||1)*pz;}}}
};

