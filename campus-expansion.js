'use strict';
const portfolioTextures=new Map(), pendingPortfolio=new Map();
let nextPortfolioCheck=0;
function warmNearbyBoards(){
 const now=performance.now();if(!pendingPortfolio.size||now<nextPortfolioCheck)return;
 nextPortfolioCheck=now+180;
 const point=new THREE.Vector3();
 for(const [page,anchors] of pendingPortfolio){
  if(!anchors.some(mesh=>{
   mesh.getWorldPosition(point);
   return Math.abs(point.y-hero.position.y)<5&&Math.hypot(point.x-playerPos.x,point.z-playerPos.z)<18;
  }))continue;
  pendingPortfolio.delete(page);
  const texture=portfolioTextures.get(page);
  new THREE.ImageLoader().load('assets/works/page-'+String(page).padStart(2,'0')+'.webp',
   image=>{texture.image=image;texture.needsUpdate=true;},undefined,
   ()=>{pendingPortfolio.set(page,anchors);nextPortfolioCheck=performance.now()+5000;});
 }
}
function portfolioPlane(page,maxWidth,maxHeight,finish,x,y,z,rx,parent){
 let map=portfolioTextures.get(page);
 if(!map){
  map=new THREE.Texture();pendingPortfolio.set(page,[]);
  map.colorSpace=THREE.SRGBColorSpace;
  portfolioTextures.set(page,map);
 }
 // Pages 10–20 are 1600×900 presentation slides. The other boards are 1500×1061.
 const aspect=page>=10&&page<=20?1600/900:1500/1061;
 const width=Math.min(maxWidth,maxHeight*aspect);
 const board=framedArtPlane(width,width/aspect,new THREE.MeshStandardMaterial({...finish,map}),x,y,z,rx,parent);
 pendingPortfolio.get(page)?.push(board);return board;
}
function framedArtPlane(w,h,material,x,y,z,rx,parent) {
 const art=plane(w,h,material,x,y,z,rx,parent);
 window.campusFrames?.mount(art,w,h,'prism');
 return art;
}
// Connected interiors, a persistent side story, model-specific collision shapes,
// constrained skeletal ragdolls, and a bounded pool of weather/impact effects.
const interiors=[],hotspots=[],modelHitboxes=[],ragdolls=[],impactParticles=[],clouds=[];
let indoor=null,nearHotspot=null,weatherMode='auto',weatherWet=0,skyDome=null,weatherClock=0,physicsTime=0,impactShake=0,physicsDebug=false;
const storySaved = readCampusSave('dream-island-storm');
const stormStory = {step: savedStoryStep(storySaved.step, 5), accepted: storySaved.accepted === true, metMechanic: storySaved.metMechanic === true};
const storySteps=[
 {title:'一封被雨打湿的邀请',task:'到天纬路南侧找邮差风铃，读一读停电通知。',object:'letter',npc:'post',text:'风铃：昨夜阵雨让放映设备停了电。邀请函已经寄出，我们不能让大家白跑。把这张维修单带给修车师傅阿衡，他在天纬路南侧等你。'},
 {title:'备用电源',task:'与维修师阿衡核对维修单，再到艺术书店一楼的青竹茶席取电源。',object:'battery',npc:'mechanic',text:'阿衡：电缆没有断，是备用电源被借去办茶会了。去书页艺术书店一楼，电源在青竹茶席的矮柜上。拿到后去 A 楼校准展灯。'},
 {title:'让展览重新发光',task:'到 A 楼一层，校准中央展台的灯光。',object:'exhibition',npc:'curator',text:'许宁：电来了，可昨夜的风吹乱了展览顺序。请在中央展台把山水、空间与人的故事重新连接。你在街上看到的作品，现在也会成为创作节的开场。'},
 {title:'最后一束光',task:'到光影短剧影院一楼，在后排检修台修复放映机。',object:'projector',npc:'projectionist',text:'阿禾：放映机终于有电了！在后排控制台按下试映，看看海风里藏着怎样的故事。完整短剧随时都能播放。'},
 {title:'把好消息送到街上',task:'到艺术街区的作品工坊一层，在电台桌发送开幕广播。',object:'radio',npc:'radio',text:'阿播：大家都还在等消息。用桌上的小岛电台发出邀请，让茶馆的朋友、设计师和海边的人一起回来。今晚，所有创作都会相遇。'}
];
const extraNpcs=[
 {name:'维修师 · 阿衡',short:'备用电源',x:-8,z:39,role:'mechanic',color:0x8d9d93},
 {name:'茶馆店主 · 阿茶',short:'茶馆里的约定',x:-16,z:22,role:'teahost',color:0x9bad83},
 {name:'夜班馆员 · 许宁',short:'重新布展',x:-16,z:-20,role:'curator',color:0x8c9aab},
 {name:'放映师 · 阿禾',short:'最后一束光',x:24,z:23,role:'projectionist',color:0xb99879},
 {name:'电台主持 · 阿播',short:'小岛广播',x:25,z:50,role:'radio',color:0xa5a182},
 {name:'气象观察员 · 云笙',short:'看云的人',x:50,z:42,role:'weather',color:0x9eb9c2}
];
npcs.push(...extraNpcs);
function saveStorm(){writeCampusSave('dream-island-storm', stormStory);updateStormHud()}
function stormAdvance(object){const s=storySteps[stormStory.step];if(!s)return toast('创作节的电台已经响起，欢迎继续探索。');if(s.object!==object){toast('当前线索：'+s.task);return false}stormStory.step++;selectQuestLine('storm');toast(stormStory.step===5?'电台传来好消息：创作节如约开场！':'线索已记录 · '+storySteps[stormStory.step].title);return true}
const baseTalk=talk;
talk=function(n){
 if(n.role==='work'||n.role==='guide'||n.role==='coast')return baseTalk(n);
 voiceClip=null;currentSpeaker=npcs.indexOf(n);if(n.role==='mechanic'&&stormStory.step===1){stormStory.metMechanic=true;saveStorm();updateQuest()}const s=storySteps[stormStory.step];let text='';
 if(n.role==='weather')text='云笙：海风从东岸吹来，云影会慢慢掠过街区。晴天、多云和阵雨轮流到访。下雨时可以进茶馆坐坐，也可以到放映室看完整短剧。';
 else if(n.role==='teahost')text='阿茶：茶桌已经擦好了，窗边还有空位。备用电源在书页艺术书店一楼的青竹茶席，取走前记得看看维修单。这里也能打开青竹麻将，约朋友坐下来玩。';
 else if(stormStory.step===5)text='电台里传来音乐：停电的风波过去了。许宁把展板摆好，阿茶烧起热水，阿禾拉开幕布。风铃带着最后一封邀请赶到。这个夜晚属于每一位认真创作的人。';
 else {const own=storySteps.find(x=>x.npc===n.role);text=own?.text||'街区的伙伴们正在准备创作节。';if(s&&s.npc!==n.role)text+=' 当前还需要：'+s.task;}
 if(stormStory.step===5)voiceClip='storm-ending';else if(n.role==='weather')voiceClip='storm-weather';else if(n.role==='teahost')voiceClip='storm-tea';else if(storySteps.findIndex(x=>x.npc===n.role)===stormStory.step)voiceClip='storm-'+stormStory.step;
 show('<small>支线故事 / 风暴前的创作节 · '+Math.min(5,stormStory.step+1)+'/5</small><h2>'+n.name+'</h2><p>'+text+'</p><div class="choice">'+(s?stormTask():'✓ 创作节已恢复供电，广播已经发出。')+'</div><div class="actions"><button id="storyTrack">追踪故事线索</button>'+(n.role==='post'&&stormStory.step===0?'<button id="readLetter">读停电通知</button>':'')+(n.role==='teahost'?'<button id="teaGame">打开青竹麻将</button>':'')+(n.role==='projectionist'?'<button id="screenFilm">观看完整短剧</button>':'')+'</div>');
 $('#storyTrack').onclick=()=>{selectQuestLine('storm');panel.close();toast(s?s.task:'创作节正在继续')};if($('#readLetter'))$('#readLetter').onclick=()=>{stormAdvance('letter');panel.close()};if($('#teaGame'))$('#teaGame').onclick=()=>showWork(8);if($('#screenFilm'))$('#screenFilm').onclick=()=>showWork(9);
};
const baseQuests=showQuests;
showQuests=function(){baseQuests();const el=document.createElement('section');el.className='storm-log';el.innerHTML='<h2>风暴前的创作节</h2><p>一场阵雨打乱了开幕准备。帮街区的伙伴恢复供电、重新布展，让放映室和小岛电台再次亮起来。</p>'+storySteps.map((s,i)=>'<p>'+(i<stormStory.step?'✓':i===stormStory.step?'◆':'◇')+' '+s.title+' · '+s.task+'</p>').join('')+'<button id="storyFollow">追踪当前线索</button>';content.prepend(el);$('#storyFollow').onclick=()=>{selectQuestLine('storm');panel.close()}};
function storyTarget(){if(!stormStory.accepted||stormStory.step===5)return null;const s=storySteps[stormStory.step];if(stormStory.step===0)return npcs.find(n=>n.role==='post');if(stormStory.step===1&&!stormStory.metMechanic)return npcs.find(n=>n.role==='mechanic');return hotspots.find(h=>h.story===s.object)||npcs.find(n=>n.role===s.npc)}
function stormTask(){
 if(stormStory.step===1)return stormStory.metMechanic?'到书页艺术书店一楼，在青竹茶席的矮柜取备用电源。':'在天纬路南侧找维修师阿衡，核对维修单。';
 return storySteps[stormStory.step]?.task||'开幕广播已送达。';
}
function updateStormHud(){const el=$('#stormHud');if(el)el.innerHTML='<span>风暴前的创作节</span><strong>'+(stormStory.step===5?'开幕广播已送达':storySteps[stormStory.step].title)+'</strong><small>'+(stormStory.step===5?'街区重获光亮 · 支线完成':storySteps[stormStory.step].task)+'</small>'}
function wallCollider(x,z,w,d,label='建筑墙体',y=.2,h=4){const c={x,z,w:w/2,d:d/2,minY:y,maxY:y+h,kind:'static',label};colliders.push(c);return c}
function interiorFurniture(w,h,d,mat,x,y,z,group,kind){const m=box(w,h,d,mat,x,y,z,group);if(kind)wallCollider(group.position.x+x,group.position.z+z,w,d,kind,y-h/2,h);return m}
function hotspotAccessible(h){
 return !h.wallFace||(playerPos.x-h.wallFace.x)*h.wallFace.normal>.075;
}
function hotspotPrompt(title){return (campusTouchDevice?'轻点 · ':'E · ')+title;}
function addHotspot(title,x,z,callback,story){const mark=label(hotspotPrompt(title));mark.position.set(x,1.8,z);mark.scale.set(1.8,.45,1);scene.add(mark);const h={title,short:title,x,z,callback,story,mark};hotspots.push(h);return h}
function buildAccessibleBuilding(x,z,w,d,h,color,name,index){
 const group=new THREE.Group;group.position.set(x,0,z);scene.add(group);const room={x,z,w:w/2,d:d/2,name,index,group};interiors.push(room);buildings.push(group);
 const wall=pbr('plaster',3,2,color),floor=pbr('paving',4,4,0xc8bda8),wood=materials.wood,half=(w-3)/2;
 // The upper masonry sits above the glazed, open ground-floor frontage.
 campusMasonry.shell(group,w,d,4.3,h,index===11?'brick':'limestone');
 box(w,.12,d,floor,0,.14,0,group);box(w,.18,d,materials.concrete,0,4.1,0,group);
 for(const side of [-1,1]){box(.3,4,d,wall,side*w/2,2.1,0,group);wallCollider(x+side*w/2,z,.3,d,name+'侧墙');const wx=side*(1.5+half/2);box(half,1.05,.3,wall,wx,.68,d/2,group);box(half,.55,.3,wall,wx,3.83,d/2,group);box(half-.15,2.3,.045,new THREE.MeshPhysicalMaterial({color:0xa5c3c0,transparent:true,opacity:.19,metalness:.15,roughness:.13,side:THREE.DoubleSide}),wx,2.37,d/2,group);for(const dx of [-half/2,0,half/2])box(.055,2.4,.1,materials.darkMetal,wx+dx,2.37,d/2,group);for(const yy of [1.2,3.56])box(half,.06,.13,wood,wx,yy,d/2,group);wallCollider(x+wx,z+d/2,half,.3,name+'门边玻璃窗');}
 box(w,4,.3,wall,0,2.1,-d/2,group);wallCollider(x,z-d/2,w,.3,name+'后墙');box(3,.65,.3,wall,0,3.85,d/2,group);wallCollider(x,z+d/2,3,.3,'门楣',3.5,.7);
 if(index!==0)facadeSign(name+' · 开放中',x,3.35,z+d/2+.21,Math.min(w-1,7));
 // Flush threshold, metal frame and open glass door panels.
 for(const side of [-1,1]){box(.08,3,.1,materials.lightMetal,side*1.5,1.65,d/2+.08,group);const glass=box(.08,2.7,1.35,new THREE.MeshPhysicalMaterial({color:0xa8cbc5,transparent:true,opacity:.22,roughness:.12,metalness:.1}),side*1.48,1.58,d/2-.66,group);wallCollider(x+side*1.48,z+d/2-.66,.08,1.35,'敞开的玻璃门',.2,2.7);}
 const light=new THREE.PointLight(0xffecd1,18,25,2);light.position.set(x,3.35,z);scene.add(light);for(const dx of [-w*.28,w*.28]){box(1.5,.035,.55,new THREE.MeshStandardMaterial({color:0xfff5d8,emissive:0xfff0c1,emissiveIntensity:1.5}),dx,3.99,0,group,false);cyl(.018,.018,.65,materials.darkMetal,dx,3.65,-d*.2,group);cyl(.28,.45,.25,materials.darkMetal,dx,3.2,-d*.2,group);cyl(.31,.31,.02,new THREE.MeshStandardMaterial({color:0xffe6a6,emissive:0xffc56e,emissiveIntensity:1}),dx,3.06,-d*.2,group);}
 for(let slat=0;slat<Math.floor(w/.45);slat++)box(.05,1.05,.09,wood,-w/2+.25+slat*.45,.75,-d/2+.19,group);
 // Skirting, framed art and wall ribs use the existing PBR and portfolio textures.
 for(const side of [-1,1]){box(.06,.14,d-.3,wood,side*(w/2-.18),.3,0,group);for(let k=0;k<3;k++){const page=(index===0?4:index===2?27:index===3?16:46)+k;box(.08,1.55,2.1,wood,side*(w/2-.2),2.05,-d*.28+k*d*.25,group);const art=portfolioPlane(page,2,1.4,{roughness:.8},side*(w/2-.25),2.05,-d*.28+k*d*.25,0,group);art.rotation.y=-side*Math.PI/2;}}
 if(index===0){
  interiorFurniture(3,.85,2,wood,-2,.64,-1,group,'中央展台');portfolioPlane(4,2.8,1.8,{roughness:.7},-2,1.08,-1,-Math.PI/2,group);
  addHotspot('校准展览灯光',x-2,z+1,()=>storyObject('exhibition','山水与人的故事','三张展板沿着参观动线重新排列，暖光依次亮起。展览的开场已经准备好。'), 'exhibition');
  addHotspot('浏览馆藏作品',x+3,z-3,()=>showWork(0));
 }else if(index===2){
  for(const dx of [-w*.29,w*.29])for(const dz of [-d*.17,d*.17]){cyl(.75,.75,.1,wood,dx,1,dz,group);cyl(.12,.2,.8,materials.darkMetal,dx,.57,dz,group);wallCollider(x+dx,z+dz,1.5,1.5,'茶桌',.2,.9);for(const side of [-1,1]){cyl(.32,.36,.12,wood,dx+side*1.05,.65,dz,group);cyl(.07,.08,.43,materials.darkMetal,dx+side*1.05,.38,dz,group);wallCollider(x+dx+side*1.05,z+dz,.62,.62,'茶凳',.2,.55)}cyl(.13,.14,.18,simple(0xdbd9bf),dx,1.14,dz,group);}
  interiorFurniture(w-2,1.3,.9,wood,0,.85,-d/2+1,group,'储物木柜');box(.65,.42,.42,materials.darkMetal,0,1.7,-d/2+1,group);facadeSign('备用电源',x,2.35,z-d/2+1.5,2.5);
  addHotspot('取备用电源',x,z-d/2+2.3,()=>storyObject('battery','借来的备用电源','阿茶把电源交给你：别忘了开幕的时候喊我们！接下来前往山水设计馆，帮许宁重新布展。'),'battery');
  addHotspot('入座玩青竹麻将',x-w*.29,z+d*.17+1.3,()=>showWork(8));
 }else if(index===3){
  const screen=framedArtPlane(w-3,2.2,new THREE.MeshStandardMaterial({color:0xd7dfcd,emissive:0x7e9692,emissiveIntensity:.3}),0,2,-d/2+.2,0,group);screen.material.map=textTexture('海风放映室 / 完整短剧','#253e45','#f0e3bb');
  for(let row=0;row<3;row++)for(const side of [-1,1])for(let k=0;k<3;k++){const dx=side*(2+k*1.25),dz=-d/2+4+row*2;interiorFurniture(.8,.18,.8,simple(0x46635e),dx,.7,dz,group,'影院座椅');box(.85,.9,.15,simple(0x46635e),dx,1,dz+.4,group);}
  interiorFurniture(2.1,.8,.8,wood,-3,.6,d/2-2,group,'放映控制台');box(.7,.24,.5,materials.darkMetal,-3,1.15,d/2-2,group);cyl(.25,.25,.04,materials.lightMetal,-3,1.28,d/2-2,group);
  addHotspot('启动放映机',x-3,z+d/2-3.2,()=>storyObject('projector','第一帧亮起来了','幕布重新亮起，最后一束光照进放映室。你可以在这里观看完整短剧。'),'projector');
  addHotspot('观看完整短剧',x,z-d/2+2,()=>showWork(9));
 }else{
  interiorFurniture(3,.85,1.8,wood,-3,.64,0,group,'大富翁游戏桌');for(let k=0;k<12;k++){const a=k*Math.PI/6;box(.23,.025,.22,simple([0x769d88,0xc3a56e,0x9b869c][k%3]),-3+Math.cos(a)*1.1,1.08,Math.sin(a)*.6,group,false)}
  interiorFurniture(2,.85,.8,wood,3,.64,-1,group,'小岛电台桌');box(.7,.4,.3,materials.darkMetal,3,1.27,-1,group);cyl(.025,.025,.55,materials.lightMetal,3.3,1.7,-1,group);
  addHotspot('发送开幕广播',x+3,z+.3,()=>storyObject('radio','此刻，小岛同频','阿播把话筒递给你：沿着灯光来到广场，让我们一起宣布开幕！阵雨会过去，每一种创作都值得被看见。'),'radio');
  addHotspot('查看好运小镇',x-3,z+1.4,()=>showWork(10));
 }
 return group;
}
function storyObject(object,title,text){voiceClip=null;currentSpeaker=stormStory.step;const s=storySteps[stormStory.step],allowed=s?.object===object&&(object!=='battery'||stormStory.metMechanic);show('<small>室内互动 / 风暴前的创作节</small><h2>'+title+'</h2><p>'+text+'</p><div class="choice">'+(allowed?'找到当前故事线索。':stormStory.step===5?'支线已完成，可以继续使用这里的设施。':object==='battery'&&!stormStory.metMechanic?'先去天纬路南侧找维修师阿衡确认维修单。':'先完成上一条线索：'+s.task)+'</div><div class="actions">'+(allowed?'<button id="completeStory">'+(object==='radio'?'发送广播 · 完成支线':'完成这一步')+'</button>':'')+'<button id="leaveObject">继续探索</button></div>');if($('#completeStory'))$('#completeStory').onclick=()=>{stormAdvance(object);panel.close()};$('#leaveObject').onclick=()=>panel.close()}
function shapeFromObject(object,kind,labelText){object.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(object,true);if(!Number.isFinite(b.min.x))return null;const size=b.getSize(new THREE.Vector3),center=b.getCenter(new THREE.Vector3);return{object,kind,label:labelText,box:b,x:center.x,z:center.z,w:size.x/2,d:size.z/2,minY:b.min.y,maxY:b.max.y}}
function registerCampusVehicle(c){const b=shapeFromObject(c.model,'vehicle','跑车车身');const size=b.box.getSize(new THREE.Vector3);c.hitbox={kind:'oriented-box',halfX:size.x/2,halfZ:size.z/2,height:size.y};c.bodyVelocity=new THREE.Vector3;c.bounce=0;c.pitch=0;c.roll=0;c.lastImpact=-10;c.impactCount=0;c.rigidBody={mass:1250,pitchVelocity:0,rollVelocity:0,liftVelocity:0,yawVelocity:0};c.suspension=c.wheels.map(w=>({wheel:w,rest:w.position.y,offset:0,velocity:0}));modelHitboxes.push({kind:'vehicle',car:c});}
async function initModelHitboxes(){await campusYield();
 for(const a of actors){if(campusBudgetExceeded())await campusYield();const bones=[];a.model.updateMatrixWorld(true);a.model.traverse(b=>{if(b.isBone&&/^(Hips|Spine\d*|Head|neck|Neck|LeftShoulder|RightShoulder|LeftToeBase|RightToeBase|LeftArm|RightArm|LeftForeArm|RightForeArm|LeftHand|RightHand|LeftUpLeg|RightUpLeg|LeftLeg|RightLeg|LeftFoot|RightFoot)$/.test(b.name))bones.push(b)});const segments=[];for(const bone of bones){if(campusBudgetExceeded())await campusYield();let parent=bone.parent;while(parent&&!bones.includes(parent)){if(campusBudgetExceeded())await campusYield();parent=parent.parent;}if(parent)segments.push({a:parent,b:bone,radius:/Arm|Hand/.test(bone.name)?.11:/Leg|Foot/.test(bone.name)?.13:.19});}a.hitbox={kind:'skeletal-capsules',bones,segments,radius:.26,height:1.85};modelHitboxes.push({kind:'character',actor:a});}
 for(const c of colliders){if(campusBudgetExceeded())await campusYield();modelHitboxes.push({...c,kind:'architecture'});}
 // Register solid street props by their rendered bounds; horizontal pavement,
 // signs, vegetation fronds and overhead wires do not block ground movement.
 for(const child of scene.children){if(campusBudgetExceeded())await campusYield();if(child.userData.noAutoCollision||buildings.includes(child)||actors.some(a=>a.group===child)||cars.some(c=>c.mesh===child))continue;let s=shapeFromObject(child,'prop','街道物件');if(!s||s.maxY<.65||s.minY>2.5||s.w>6||s.d>6||s.w<.04||s.d<.04||child.isSprite)continue;if(child.isGroup&&s.maxY>5&&s.w>1){s=shapeFromObject(child.children[0],'prop','棕榈树干');s.w+=.03;s.d+=.03;}if(child.isGroup||child.isMesh){if(child.isMesh&&!child.castShadow)continue;colliders.push(s);modelHitboxes.push(s)}}
}
function overlapsOBB(a,b){const axes=[[Math.cos(a.angle),Math.sin(a.angle)],[-Math.sin(a.angle),Math.cos(a.angle)],[Math.cos(b.angle),Math.sin(b.angle)],[-Math.sin(b.angle),Math.cos(b.angle)]];let min=Infinity,normal=null;for(const [nx,nz] of axes){const ar=a.w*Math.abs(nx*Math.cos(a.angle)+nz*Math.sin(a.angle))+a.d*Math.abs(-nx*Math.sin(a.angle)+nz*Math.cos(a.angle)),br=b.w*Math.abs(nx*Math.cos(b.angle)+nz*Math.sin(b.angle))+b.d*Math.abs(-nx*Math.sin(b.angle)+nz*Math.cos(b.angle));const dist=(a.x-b.x)*nx+(a.z-b.z)*nz,depth=ar+br-Math.abs(dist);if(depth<=0)return null;if(depth<min){min=depth;const sign=dist<0?-1:1;normal={x:nx*sign,z:nz*sign}}}return{depth:min,normal}}
function carShape(c,x=c.mesh.position.x,z=c.mesh.position.z,angle=c.heading){return{x,z,angle,w:c.hitbox?.halfX||1,d:c.hitbox?.halfZ||2.23}}
function queryVehicleCollision(c,x,z,heading) {
 const car=carShape(c,x,z,heading), cos=Math.abs(Math.cos(heading)), sin=Math.abs(Math.sin(heading));
 const reachX=cos*car.w+sin*car.d, reachZ=sin*car.w+cos*car.d;
 if (x-reachX < -worldBound || x+reachX > worldBound) return {normal:{x:x<0?1:-1,z:0},depth:.1};
 if (z-reachZ < -120 || z+reachZ > 120) return {normal:{x:0,z:z<0?1:-1},depth:.1};
 for (const obstacle of colliders) {
  if (obstacle.minY>1.6 || obstacle.maxY<.3 || Math.abs(x-obstacle.x)>=reachX+obstacle.w ||
      Math.abs(z-obstacle.z)>=reachZ+obstacle.d) continue;
  const hit=overlapsOBB(car,{...obstacle,angle:0});
  if (hit) return {...hit,obstacle};
 }
 for (const other of cars) {
  if (other===c) continue;
  const shape=carShape(other), radius=shape.w+shape.d;
  if (Math.abs(x-shape.x)>reachX+radius || Math.abs(z-shape.z)>reachZ+radius) continue;
  const hit=overlapsOBB(car,shape);
  if (hit) return {...hit,other};
 }
 return null;
}
function hitCapsuleActor(a,x,z,radius=.3){if(a===driverActor||a.ragdoll||!a.group.visible)return false;const p=a.group.position;return Math.hypot(p.x-x,p.z-z)<radius+(a.hitbox?.radius||.26)}
function vehicleHitsActor(c,a){const shape=carShape(c),co=Math.cos(c.heading),si=Math.sin(c.heading),minY=c.mesh.position.y,maxY=minY+c.hitbox.height;for(const part of a.hitbox.segments){const start=part.a.getWorldPosition(new THREE.Vector3),end=part.b.getWorldPosition(new THREE.Vector3);for(let j=0;j<=2;j++){const p=start.clone().lerp(end,j/2);if(p.y+part.radius<minY||p.y-part.radius>maxY)continue;const dx=p.x-shape.x,dz=p.z-shape.z,lx=co*dx+si*dz,lz=-si*dx+co*dz;if(Math.abs(lx)<shape.w+part.radius&&Math.abs(lz)<shape.d+part.radius)return true}}return false}
function characterCanWalk(x,z){if(!canMove(x,z,.28)||cars.some(c=>c!==driving&&insideCar(x,z,c,.25)))return false;if(jumpHeight>1.3)return true;return !actors.some(a=>a!==heroActor&&hitCapsuleActor(a,x,z,.28))}
function beginRagdoll(actor,velocity){
 if(actor.ragdoll||actor===driverActor||!actor.hitbox)return;actor.model.updateMatrixWorld(true);const bones=actor.hitbox.bones;if(bones.length<5)return;actor.mixer.stopAllAction();
 const savedPose=[];actor.model.traverse(b=>{if(b.isBone)savedPose.push({b,p:b.position.clone(),q:b.quaternion.clone()})});
 const center=actor.group.position.clone().add(new THREE.Vector3(0,.9,0)),spin=new THREE.Vector3(-velocity.z*.5,.3,velocity.x*.5);
 const particles=bones.map(b=>{const p=b.getWorldPosition(new THREE.Vector3),v=velocity.clone().add(new THREE.Vector3().crossVectors(spin,p.clone().sub(center)));return{bone:b,p,old:p.clone().addScaledVector(v,-1/60),radius:/Head/.test(b.name)?.16:/Hips|Spine/.test(b.name)?.18:.09}}),links=[];
 for(const p of particles){let parent=p.bone.parent;while(parent&&!particles.some(v=>v.bone===parent))parent=parent.parent;const q=particles.find(v=>v.bone===parent);if(q)links.push({a:q,b:p,length:q.p.distanceTo(p.p)})}
 // Cross-braces limit the hips/shoulders to a human torso instead of stretching a skin.
 for(const [left,right] of [['LeftArm','RightArm'],['LeftUpLeg','RightUpLeg'],['LeftArm','RightUpLeg'],['RightArm','LeftUpLeg']]){const a=particles.find(p=>p.bone.name===left),b=particles.find(p=>p.bone.name===right);if(a&&b)links.push({a,b,length:a.p.distanceTo(b.p),brace:true})}
 const r={actor,particles,links,savedPose,start:actor.group.position.clone(),age:0,accumulator:0,initialWorld:new Map(particles.map(p=>[p.bone,{p:p.p.clone(),q:p.bone.getWorldQuaternion(new THREE.Quaternion)}]))};actor.ragdoll=r;ragdolls.push(r);if(actor===heroActor){keys={};jumpHeight=jumpVelocity=0;grounded=true;toast('受到碰撞 · 稍后自动起身')}
}
function finishRagdoll(r){
 const a=r.actor;
 for(const p of r.savedPose){p.b.position.copy(p.p);p.b.quaternion.copy(p.q);}
 a.ragdoll=null;a.current='';setAction(a,'Idle');
 a.group.position.copy(r.start);
 if(a===heroActor){playerPos.x=r.start.x;playerPos.z=r.start.z;}
 ragdolls.splice(ragdolls.indexOf(r),1);
}
function simulateRagdolls(dt){for(let ri=ragdolls.length-1;ri>=0;ri--){const r=ragdolls[ri];r.age+=dt;r.accumulator+=dt;const step=1/60;while(r.accumulator>=step){r.accumulator-=step;for(const p of r.particles){const v=p.p.clone().sub(p.old).multiplyScalar(.98);p.old.copy(p.p);p.p.add(v);p.p.y-=9.8*step*step;}
  for(let it=0;it<8;it++){for(const link of r.links){const delta=link.b.p.clone().sub(link.a.p),len=delta.length();if(len>1e-5){delta.multiplyScalar((len-link.length)/len*.5);link.a.p.add(delta);link.b.p.sub(delta)}}for(const p of r.particles){const y=groundAt(p.p.x,p.p.z)+p.radius;if(p.p.y<y){p.p.y=y;p.old.x=THREE.MathUtils.lerp(p.old.x,p.p.x,.16);p.old.z=THREE.MathUtils.lerp(p.old.z,p.p.z,.16)}for(const c of colliders){if(c.minY>p.p.y+p.radius||c.maxY<p.p.y-p.radius)continue;if(Math.abs(p.p.x-c.x)<c.w+p.radius&&Math.abs(p.p.z-c.z)<c.d+p.radius){const dx=c.w+p.radius-Math.abs(p.p.x-c.x),dz=c.d+p.radius-Math.abs(p.p.z-c.z);if(dx<dz)p.p.x+=Math.sign(p.p.x-c.x||1)*dx;else p.p.z+=Math.sign(p.p.z-c.z||1)*dz;}}for(const car of cars){const sh=carShape(car);if(p.p.y-p.radius>car.mesh.position.y+car.hitbox.height||p.p.y+p.radius<car.mesh.position.y)continue;const co=Math.cos(car.heading),si=Math.sin(car.heading),dx=p.p.x-sh.x,dz=p.p.z-sh.z,lx=co*dx+si*dz,lz=-si*dx+co*dz,px=sh.w+p.radius-Math.abs(lx),pz=sh.d+p.radius-Math.abs(lz),py=car.mesh.position.y+car.hitbox.height+p.radius-p.p.y;if(px>0&&pz>0){if(py<px&&py<pz)p.p.y+=py;else if(px<pz){p.p.x+=co*Math.sign(lx||1)*px;p.p.z+=si*Math.sign(lx||1)*px}else{p.p.x-=si*Math.sign(lz||1)*pz;p.p.z+=co*Math.sign(lz||1)*pz}}}}}
 }
 // Rotate the existing skinned skeleton; no substitute primitive mannequin.
 r.actor.group.updateMatrixWorld(true);for(const p of r.particles){const child=r.links.find(l=>l.a===p&&!l.brace&&l.b.bone.parent===p.bone);const initial=r.initialWorld.get(p.bone);let worldQ=initial.q.clone();if(child){const from=r.initialWorld.get(child.b.bone).p.clone().sub(initial.p).normalize(),to=child.b.p.clone().sub(p.p).normalize();worldQ.premultiply(new THREE.Quaternion().setFromUnitVectors(from,to));}const parentQ=p.bone.parent.getWorldQuaternion(new THREE.Quaternion).invert();p.bone.quaternion.copy(parentQ.multiply(worldQ));p.bone.position.copy(p.bone.parent.worldToLocal(p.p.clone()));p.bone.updateMatrixWorld(true);}
 if(r.age>3.8)finishRagdoll(r);
}}
let particleGeometry;
function collisionFx(x,y,z,strength=5){impactShake=Math.min(.18,strength*.008);if(!particleGeometry)particleGeometry=new THREE.SphereGeometry(.035,5,4);for(let i=0;i<Math.min(22,8+Math.floor(strength));i++){if(impactParticles.length>=100){const old=impactParticles.shift();scene.remove(old.mesh);old.mesh.material.dispose()}const m=new THREE.Mesh(particleGeometry,new THREE.MeshBasicMaterial({color:i%3?0xd4c29b:0xffd28b,transparent:true,opacity:.9}));m.position.set(x,y,z);scene.add(m);impactParticles.push({mesh:m,v:new THREE.Vector3((Math.random()-.5)*strength*.55,1+Math.random()*strength*.3,(Math.random()-.5)*strength*.55),life:.45+Math.random()*.45,max:1})}impactSound(strength)}
function impactSound(strength){try{const ctx=engineAudio?.context||impactSound.context||(impactSound.context=new(window.AudioContext||window.webkitAudioContext));ctx.resume();const length=Math.floor(ctx.sampleRate*.12),buffer=ctx.createBuffer(1,length,ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(1-i/length);const src=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();src.buffer=buffer;filter.type='lowpass';filter.frequency.value=450;gain.gain.value=Math.min(.12,.025+strength*.003);src.connect(filter).connect(gain).connect(ctx.destination);src.start()}catch{}}
function vehicleImpact(c,hit,speed){if(physicsTime-c.lastImpact<.25)return;c.lastImpact=physicsTime;c.impactCount++;const n=new THREE.Vector3(hit.normal.x,0,hit.normal.z).normalize();c.bodyVelocity.addScaledVector(n,Math.min(3,Math.abs(speed)*.2));c.pitch=Math.min(.12,Math.abs(speed)*.008);c.roll=(hit.normal.x||.3)*Math.min(.15,Math.abs(speed)*.009);c.bounce=Math.min(.12,Math.abs(speed)*.006);c.rigidBody.liftVelocity=Math.min(1.1,Math.abs(speed)*.05);c.rigidBody.pitchVelocity+=Math.abs(speed)*.035;c.rigidBody.rollVelocity+=(hit.normal.x||.3)*Math.abs(speed)*.05;c.rigidBody.yawVelocity+=(hit.normal.x||0)*Math.abs(speed)*.018;if(hit.other){hit.other.bodyVelocity.addScaledVector(n,-Math.min(3.5,Math.abs(speed)*.22));hit.other.roll=-c.roll;hit.other.pitch=-c.pitch*.5;hit.other.bounce=c.bounce;hit.other.speed=0;hit.other.impactCount++;hit.other.lastImpact=physicsTime;hit.other.rigidBody.rollVelocity-=c.rigidBody.rollVelocity*.65;hit.other.rigidBody.liftVelocity=c.rigidBody.liftVelocity*.6;}
 collisionFx(c.mesh.position.x-n.x,c.mesh.position.y+.5,c.mesh.position.z-n.z,Math.abs(speed));if(Math.abs(speed)>7)toast('车辆发生碰撞 · 减速通过街区');}
function updatePhysics(dt){physicsTime+=dt;simulateRagdolls(dt);for(const c of cars){if(!c.bodyVelocity)continue;if(c.parked&&c!==driving&&c.lastImpact===-10&&c.speed===0)continue;const vx=c.bodyVelocity.x*dt,vz=c.bodyVelocity.z*dt;if(Math.abs(vx)+Math.abs(vz)>.0001&&!queryVehicleCollision(c,c.mesh.position.x+vx,c.mesh.position.z+vz,c.heading)){c.mesh.position.x+=vx;c.mesh.position.z+=vz;}c.bodyVelocity.multiplyScalar(Math.exp(-dt*4));const body=c.rigidBody;body.pitchVelocity+=(-c.pitch*65-body.pitchVelocity*9)*dt;body.rollVelocity+=(-c.roll*55-body.rollVelocity*8)*dt;body.liftVelocity+=(-c.bounce*90-body.liftVelocity*9)*dt;c.pitch=THREE.MathUtils.clamp(c.pitch+body.pitchVelocity*dt,-.24,.24);c.roll=THREE.MathUtils.clamp(c.roll+body.rollVelocity*dt,-.3,.3);c.bounce=Math.max(0,c.bounce+body.liftVelocity*dt);if(Math.abs(body.yawVelocity)>.001){const heading=c.heading+body.yawVelocity*dt;if(!queryVehicleCollision(c,c.mesh.position.x,c.mesh.position.z,heading)){c.heading=heading;c.mesh.rotation.y=-heading}body.yawVelocity*=Math.exp(-dt*5)}c.model.rotation.x=c.pitch;c.model.rotation.z=c.roll;c.mesh.position.y=baseLevelGround(c.mesh.position.x,c.mesh.position.z)+(c.groundSupport||0)+c.bounce;if(c===driving&&driverActor){driverActor.group.rotation.set(c.pitch,0,c.roll);driverActor.group.position.copy(new THREE.Vector3(-.37,-.50,.05).applyEuler(new THREE.Euler(c.pitch,0,c.roll)));}for(let wi=0;wi<c.suspension.length;wi++){const suspension=c.suspension[wi],target=((wi<2?1:-1)*c.pitch*.12+(wi%2?1:-1)*c.roll*.1)/c.model.scale.x;suspension.velocity+=(target-suspension.offset)*80*dt-suspension.velocity*10*dt;suspension.offset+=suspension.velocity*dt;suspension.wheel.position.y=suspension.rest+suspension.offset;}
 if(Math.abs(c.speed)>2&&!panel.open){const shape=carShape(c);for(const a of actors){if(a===driverActor||a.ragdoll||!a.group.visible||(a===heroActor&&driving))continue;const p=a.group.position;if(Math.hypot(p.x-shape.x,p.z-shape.z)>4)continue;const co=Math.cos(c.heading),si=Math.sin(c.heading),dx=p.x-shape.x,dz=p.z-shape.z,lx=co*dx+si*dz,lz=-si*dx+co*dz;if(vehicleHitsActor(c,a)){beginRagdoll(a,new THREE.Vector3(Math.sin(c.heading)*c.speed*.5,3.2,-Math.cos(c.heading)*c.speed*.5));collisionFx(p.x,p.y+.8,p.z,Math.abs(c.speed));c.speed*=.65;}}}
 }for(let i=impactParticles.length-1;i>=0;i--){const p=impactParticles[i];p.life-=dt;p.v.y-=7*dt;p.mesh.position.addScaledVector(p.v,dt);p.mesh.material.opacity=Math.max(0,p.life);if(p.life<=0){scene.remove(p.mesh);p.mesh.material.dispose();impactParticles.splice(i,1)}}
 impactShake*=Math.exp(-dt*10);if(impactShake>.002){camera.position.x+=Math.sin(time*70)*impactShake;camera.position.y+=Math.cos(time*57)*impactShake*.6;}
 if(physicsDebug)for(const h of debugBoxes){h.helper.update();}
}
const debugBoxes=[];
function toggleHitboxes(){physicsDebug=!physicsDebug;if(physicsDebug&&!debugBoxes.length){for(const a of actors){if(a===driverActor)continue;const helper=new THREE.BoxHelper(a.model,0x8cfaab);scene.add(helper);debugBoxes.push({helper})}for(const c of cars){const helper=new THREE.BoxHelper(c.model,0xf4cb75);scene.add(helper);debugBoxes.push({helper})}}for(const h of debugBoxes)h.helper.visible=physicsDebug;toast(physicsDebug?'显示人物及车辆模型包围盒':'已关闭碰撞框显示')}
function makeWeather(){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const ctx=canvas.getContext('2d');for(let i=0;i<16;i++){const x=35+(i%6)*35,y=45+Math.sin(i*7)*20,r=26+(i%4)*7,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}const texture=new THREE.CanvasTexture(canvas);
 for(let i=0;i<18;i++){const m=new THREE.SpriteMaterial({map:texture,transparent:true,opacity:.72,depthWrite:false,fog:false});const s=new THREE.Sprite(m);s.position.set(-160+(i%6)*65,42+(i%3)*8,-150+Math.floor(i/6)*120);s.scale.set(75+(i%3)*12,30,1);s.renderOrder=-1;scene.add(s);clouds.push(s)}
 const positions=new Float32Array(240*6);const geometry=new THREE.BufferGeometry;geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));const rain=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:0xbfd6dd,transparent:true,opacity:.28,depthWrite:false}));rain.frustumCulled=false;scene.add(rain);makeWeather.rain=rain;makeWeather.drops=Array.from({length:240},()=>({x:Math.random()*26-13,y:Math.random()*14,z:Math.random()*26-13}));
 const badge=document.createElement('button');badge.id='weather';badge.title='点击切换自动 / 晴朗 / 多云 / 阵雨';badge.onclick=()=>{const modes=['auto','clear','cloudy','rain'];weatherMode=modes[(modes.indexOf(weatherMode)+1)%4];toast('天气：'+{auto:'自动变化',clear:'晴朗',cloudy:'多云',rain:'阵雨'}[weatherMode])};$('#mapbox').append(badge);
 const hud=document.createElement('section');hud.id='stormHud';hud.onclick=()=>showQuests();hud.tabIndex=0;hud.setAttribute('role','button');hud.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')showQuests()};$('#quest').after(hud);updateStormHud();
 const b=document.createElement('button');b.id='hitboxButton';b.textContent='碰撞框 H';b.onclick=toggleHitboxes;$('#toolbar').append(b);addEventListener('keydown',e=>{if(!panel.open&&!e.repeat&&e.key.toLowerCase()==='h')toggleHitboxes()});
 const log=document.createElement('div');log.id='roomBadge';document.body.append(log);
}
function updateWeather(dt){weatherClock+=dt;const cycle=weatherClock%180,targetWet=weatherMode==='rain'?1:weatherMode==='clear'||weatherMode==='cloudy'?0:cycle>100&&cycle<145?1:0;weatherWet=THREE.MathUtils.damp(weatherWet,targetWet,.4,dt);const overcast=weatherMode==='cloudy'?.7:weatherMode==='rain'?1:weatherMode==='clear'?0:(.5+.5*Math.sin(weatherClock/33));for(let i=0;i<clouds.length;i++){const s=clouds[i];s.position.x+=dt*(1.7+i%3*.25);if(s.position.x>210)s.position.x=-210;s.material.opacity=.35+overcast*.38;s.material.color.setScalar(1-weatherWet*.3);}
 if(skyDome)skyDome.rotation.y+=dt*.001;sun.intensity=3-overcast*.8-weatherWet*.7;scene.fog.color.setHex(weatherWet>.5?0x9baeb5:0xb3c4c6);scene.fog.near=70-weatherWet*20;
 const rain=makeWeather.rain,attr=rain.geometry.attributes.position;rain.visible=weatherWet>.02&&!indoor;rain.material.opacity=weatherWet*.32;for(let i=0;i<makeWeather.drops.length;i++){const d=makeWeather.drops[i];d.y-=dt*12;if(d.y<0)d.y=14;const x=playerPos.x+d.x,z=playerPos.z+d.z;attr.setXYZ(i*2,x,d.y,z);attr.setXYZ(i*2+1,x-.08,d.y+.5,z+.03)}attr.needsUpdate=true;$('#weather').textContent=(weatherMode==='auto'?'自动 · ':'')+(weatherWet>.4?'阵雨':overcast>.5?'多云':'晴朗')+' / 海风';
}
function updateInteriors(dt){indoor=interiors.find(r=>Math.abs(playerPos.x-r.x)<r.w-.22&&Math.abs(playerPos.z-r.z)<r.d-.18)||null;nearHotspot=null;let distance=2;for(const h of hotspots){const d=Math.hypot(playerPos.x-h.x,playerPos.z-h.z);h.mark.visible=d<8;h.mark.material.color.setHex(storyTarget()===h?0xffd27f:0xe3e9d8);if(!driving&&d<distance&&hotspotAccessible(h)){distance=d;nearHotspot=h}}
 const roomBadge=$('#roomBadge');roomBadge.hidden=!indoor;roomBadge.textContent=indoor?'室内 / '+indoor.name+' · 从敞开的门走回街道':'';
 if(indoor)$('#district').textContent=indoor.name+' · 室内';if(nearHotspot&&!driving&&!heroActor.ragdoll){$('#hint').textContent=hotspotPrompt(nearHotspot.title);$('#interact').textContent=hotspotPrompt(nearHotspot.title);$('#interact').disabled=false;}
 const s=storyTarget();if(s){$('#distance').textContent='◆ '+s.short+' · '+Math.round(Math.hypot(playerPos.x-s.x,playerPos.z-s.z))+' m';}
}
const baseInteract=interact;
interact=function(){if(heroActor?.ragdoll)return;if(!driving&&!panel.open&&nearHotspot&&hotspotAccessible(nearHotspot)){nearHotspot.callback();return}baseInteract()};$('#interact').onclick=interact;
function updateExpansion(dt){if(!panel.open)stepCampusPhysics(dt,updatePhysics);updateWeather(dt);updateInteriors(dt);warmNearbyBoards();}
async function initExpansion(){await campusYield();await initModelHitboxes();makeWeather();const baseGuide=$('#guide').onclick;$('#guide').onclick=()=>{baseGuide();const p=document.createElement('p');p.textContent='新增探索：四处标有“开放中”的建筑可直接从门口走入，靠近设备按 E 互动。新增支线“风暴前的创作节”从天纬路南侧的邮差风铃开始。车辆撞击会触发角色布娃娃、车身与悬挂反馈，人物稍后自动起身。H 切换碰撞框；右上角天气按钮可切换自动、晴朗、多云或阵雨。';content.append(p)};}
