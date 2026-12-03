'use strict';
let cameraPitch = .24, gyroActive = false, gyroBase = null;
const lookCanvas = $('#world');
let lastLookPoint = null, touchLookId = null, edgeTurn = 0, lastLookAt = -Infinity;
const finePointer = matchMedia('(any-pointer: fine)');
const lookHelp = $('#lookHelp');
let lockRequest = null, lockDenied = false, freeMouseLook = true;

function mouseLocked() {
 return document.pointerLockElement === lookCanvas;
}

function cameraMenuOpen() {
 return !ready || document.hidden || window.campusIntro?.active || panel.open ||
  document.body.classList.contains('campus-tools-open') || !!document.querySelector('#mapbox.expanded, dialog[open]');
}
function resetMouseLook() {
 lastLookPoint = null;
 edgeTurn = 0;
}
function rememberLookPoint(e) {
 lastLookPoint = {id:e.pointerId, x:e.clientX, y:e.clientY};
}
function rotateView(dx,dy,mouse) {
 const sensitivity=window.campusIntro?.lookSensitivity || 1;
 yaw += dx * (mouse ? .004 : .006)*sensitivity;
 cameraPitch = THREE.MathUtils.clamp(cameraPitch + dy * (mouse ? .0035 : .005)*sensitivity, -1.05, 1.25);
 if (dx || dy) lastLookAt = performance.now();
}
function setEdgeLook(active) {
 document.body.classList.toggle('campus-edge-look',active);
 freeMouseLook=active;
 if(!active)resetMouseLook();
}
function updateLookHelp() {
 if (!lookHelp) return;
 if (mouseLocked()) lookHelp.textContent = '鼠标环视 · Esc 释放鼠标';
 else if (!finePointer.matches) lookHelp.textContent = '触屏拖动环视';
 else if (document.body.classList.contains('campus-edge-look')) lookHelp.textContent = '移向边缘持续环视 · Esc 释放鼠标';
 else if (!lookCanvas.requestPointerLock || lockDenied) lookHelp.textContent = '点场景开启边缘环视 · Q / R 转向';
 else lookHelp.textContent = '点场景或按 WASD 锁定鼠标';
}
function lockFailed(request) {
 if (lockRequest !== request) return;
 lockRequest = null;
 if (request.cancelled) return;
 setEdgeLook(true);
 if (!lockDenied) toast('当前窗口未能锁定鼠标，可用鼠标环视或按 Q / R 转向。');
 lockDenied = true;
 updateLookHelp();
}
function requestCampusLook() {
 if (cameraMenuOpen() || touchLookId !== null || lockRequest || document.pointerLockElement) return;
 if (!lookCanvas.requestPointerLock) {setEdgeLook(true);updateLookHelp();return;}
 const request = {cancelled:false};
 lockRequest = request;
 try {
  const result = lookCanvas.requestPointerLock();
  if (result) result.catch(() => lockFailed(request));
  else request.legacy = true;
 } catch {lockFailed(request);}
}
function releaseCampusLook() {
 setEdgeLook(false);updateLookHelp();
 if (lockRequest) lockRequest.cancelled = true;
 if (mouseLocked()) document.exitPointerLock();
 resetMouseLook();
}
document.addEventListener('pointerlockerror', () => {
 if (lockRequest?.legacy) lockFailed(lockRequest);
});
document.addEventListener('pointerlockchange', () => {
 const locked = mouseLocked(), cancelled = lockRequest?.cancelled;
 lockRequest = null;
 resetMouseLook();
 if (locked && (cancelled || cameraMenuOpen())) {document.exitPointerLock();return;}
 if (locked) {
  setEdgeLook(false);
  lockDenied = false;
  lookCanvas.focus({preventScroll:true});
 } else if (document.body.classList.contains('campus-look-locked')) {
  keys = {};
 }
 freeMouseLook = false;
 gyroBase = null;
 document.body.classList.toggle('campus-look-locked',locked);
 updateLookHelp();
});
// Locked client coordinates stay fixed. Only relative motion drives the camera in this mode.
lookCanvas.addEventListener('mousemove', event => {
 if (mouseLocked() && !event.ctrlKey && !cameraMenuOpen() && touchLookId === null) {
  rotateView(event.movementX,event.movementY,true);
 }
});
function releaseForInterface() {
 if ((mouseLocked() || lockRequest || document.body.classList.contains('campus-edge-look')) && cameraMenuOpen()) releaseCampusLook();
}
const lookMenus = new MutationObserver(releaseForInterface);
lookMenus.observe(panel,{attributes:true,attributeFilter:['open']});
lookMenus.observe($('#mapbox'),{attributes:true,attributeFilter:['class']});
lookMenus.observe(document.body,{attributes:true,attributeFilter:['class'],childList:true});
document.addEventListener('focusin',event => {
 if ((mouseLocked() || lockRequest) && event.target !== lookCanvas &&
     event.target.closest?.('dialog[open],button,a[href],input,select,textarea,iframe,[tabindex]')) releaseCampusLook();
});
finePointer.addEventListener?.('change',updateLookHelp);
updateLookHelp();
function turnAtScreenEdge(dt) {
 if (!edgeTurn) return;
 if (mouseLocked() || !freeMouseLook) {edgeTurn=0;return;}
 if (keys.control || cameraMenuOpen() || (!lookCanvas.matches(':hover') && !document.body.classList.contains('campus-edge-look'))) {resetMouseLook(); return;}
 yaw += edgeTurn * dt * (window.campusIntro?.lookSensitivity || 1);
 lastLookAt = performance.now();
}
lookCanvas.onpointerenter = e => {
 if (e.pointerType === 'mouse' && e.isPrimary && freeMouseLook && !mouseLocked() && touchLookId === null && !e.ctrlKey && !cameraMenuOpen()) rememberLookPoint(e);
};
lookCanvas.onpointerdown = e => {
 if (e.pointerType === 'mouse') {
  if (e.isPrimary && e.button === 0 && !e.ctrlKey && !e.metaKey) requestCampusLook();
  return;
 }
 if (touchLookId !== null || cameraMenuOpen()) return;
 if (mouseLocked() || lockRequest) releaseCampusLook();
 touchLookId = e.pointerId; edgeTurn = 0; rememberLookPoint(e);
 lookCanvas.setPointerCapture(e.pointerId);
};
lookCanvas.onpointermove = e => {
 const mouse = e.pointerType === 'mouse';
 if (mouse ? (!e.isPrimary || touchLookId !== null || mouseLocked() || !freeMouseLook) : e.pointerId !== touchLookId) return;
 if (cameraMenuOpen() || e.ctrlKey) {resetMouseLook(); return;}
 const previous = lastLookPoint;
 rememberLookPoint(e);
 if (!previous || previous.id !== e.pointerId) return;
 const dx = e.clientX - previous.x, dy = e.clientY - previous.y;
 rotateView(dx,dy,mouse);
 if (mouse) {
  // Only the outermost canvas strip keeps turning after the mouse stops.
  const rect = lookCanvas.getBoundingClientRect();
  const band = Math.min(32, rect.width * .04);
  const left = Math.max(0, 1 - (e.clientX - rect.left) / band);
  const right = Math.max(0, 1 - (rect.right - e.clientX) / band);
  edgeTurn = 1.6 * (right * right - left * left);
 }
};
function releaseLook(e) {
 if (touchLookId === e.pointerId) {touchLookId = null; resetMouseLook();}
}
lookCanvas.onpointerup = lookCanvas.onpointercancel = lookCanvas.onlostpointercapture = releaseLook;
lookCanvas.onpointerleave = e => {
 if(e.pointerType!=='mouse'||touchLookId!==null)return;
 if(!e.relatedTarget && document.body.classList.contains('campus-edge-look')){
  if(e.clientX<2 || e.clientX>innerWidth-2)edgeTurn=e.clientX<2?-1.6:1.6;
  lastLookPoint=null;
 }else resetMouseLook();
};
function suspendLook() {touchLookId = null;releaseCampusLook();}
window.addEventListener('blur',suspendLook);
document.addEventListener('visibilitychange', () => {if (document.hidden) suspendLook();});
window.addEventListener('keydown', e => {
 if (e.key === 'Escape') {releaseCampusLook();return;}
 if (e.key === 'Control') {resetMouseLook();return;}
 if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || lockDenied || !finePointer.matches || !lookCanvas.requestPointerLock) return;
 if (e.target.closest?.('input,textarea,select,[contenteditable="true"]')) return;
 if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase())) requestCampusLook();
});
const gyroButton=document.createElement('button');gyroButton.id='campusGyro';gyroButton.textContent='陀螺仪：关';gyroButton.onclick=async()=>{try{if(!window.isSecureContext)return toast('手机陀螺仪需要HTTPS访问；当前可上下左右拖动镜头。');if(typeof DeviceOrientationEvent==='undefined')return toast('当前设备没有方向传感器');if(!gyroActive&&typeof DeviceOrientationEvent.requestPermission==='function'){const result=await DeviceOrientationEvent.requestPermission();if(result!=='granted')return toast('尚未获得陀螺仪权限');}gyroActive=!gyroActive;gyroBase=null;gyroButton.textContent=gyroActive?'陀螺仪：开':'陀螺仪：关';}catch{toast('该浏览器需要 HTTPS 才能启用陀螺仪；仍可上下左右拖动镜头。')}};$('#toolbar').append(gyroButton);
addEventListener('deviceorientation',e=>{if(!gyroActive||mouseLocked()||cameraMenuOpen()||e.beta===null||e.gamma===null)return;if(!gyroBase)gyroBase={beta:e.beta,gamma:e.gamma,yaw,pitch:cameraPitch};yaw=gyroBase.yaw+(e.gamma-gyroBase.gamma)*Math.PI/180;cameraPitch=THREE.MathUtils.clamp(gyroBase.pitch-(e.beta-gyroBase.beta)*Math.PI/180,-1.05,1.25);});
const museumExterior=buildBuilding;
buildBuilding=function(x,z,w,d,h,color,name,index){if(!name.startsWith('办公楼'))return museumExterior(x,z,w,d,h,color,name,index);
 // Actual wall opening, not a textured door. Interior layout is an exhibition study.
 const g=new THREE.Group;g.position.set(x,0,z);scene.add(g);buildings.push(g);interiors.push({x,z,w:w/2,d:d/2,name:'天津美术学院美术馆 · 室内示意',group:g});
 const stone=realisticMuseumMaterial(0);
 campusMasonry.shell(g,w,d,4.85,15,'museum');campusMasonry.museumEntry(g,w,d);box(w,.14,d,materials.stone,0,.13,0,g);box(w,.2,d,stone,0,4.9,0,g);
 for(const side of [-1,1]){box(w,4.7,.25,stone,0,2.5,side*d/2,g);wallCollider(x,z+side*d/2,w,.25,'美术馆侧墙',.2,4.7);}
 box(.25,4.7,d,stone,w/2,2.5,0,g);wallCollider(x+w/2,z,.25,d,'美术馆后墙',.2,4.7);
 const lobbyWindows=campusMasonry.museumLobbyOpenings(d);
 for(const [start,end] of [[-d/2,-1.6],[1.6,d/2]])
  wallWithWindows(g,false,-w/2,start,end,.15,4.85,.25,stone,lobbyWindows,'美术馆入口两侧');
 box(.25,1.1,3.2,stone,-w/2,4.35,0,g);wallCollider(x-w/2,z,.25,3.2,'美术馆门楣',3.8,1.1);
 for(const dz of [-5,5])box(1.1,13,1.1,stone,-w/2-1,6.5,dz,g);box(1.1,1.1,11,stone,-w/2-1,12.4,0,g);box(3.4,.10,9,new THREE.MeshStandardMaterial({color:0xacc4be,transparent:true,opacity:.32,roughness:.21,metalness:.08,depthWrite:false}),-w/2-2,4.7,0,g);
 const sign=facadeSign('天津美术学院美术馆',x-w/2-1.1,3.8,z,6,-Math.PI/2);sign.scale.y=.45;
 for(let i=0;i<4;i++){const panelZ=-9+i*6;box(.15,2.4,3,simple(0xe6e1d6),0,1.8,panelZ,g);wallCollider(x,z+panelZ,.15,3,'馆内展墙',.2,3);museumLightRail(g,panelZ,i);campusMasonry.partitionEnds(g,panelZ);const page=[4,10,16,27][i],t=new THREE.TextureLoader().load('assets/works/page-'+String(page).padStart(2,'0')+'.webp');t.colorSpace=THREE.SRGBColorSpace;const art=framedArtPlane(2.5,1.7,new THREE.MeshStandardMaterial({map:t,roughness:.85}),-.085,1.9,panelZ,0,g);art.rotation.y=-Math.PI/2;addHotspot('馆藏作品 '+(i+1),x-1.6,z+panelZ,()=>showWork([0,1,2,3][i]));}
 const light=new THREE.PointLight(0xffefdd,32,25,2);light.position.set(0,4,0);g.add(light);addHotspot('展厅说明',x-2,z+10,()=>{voiceClip=null;show('<h2>美术馆 · 校园感知展</h2><p>外立面参考作者提供的实拍；室内为展陈示意，尚无内部实拍依据。这里展示作者提供的作品，不代表美术馆现有馆藏。</p>')});return g;
};
const cherryTrees=[],grassPatches=[];let grassMaterial;
function plantCherry(x,z,height=5){const g=new THREE.Group;g.position.set(x,groundAt(x,z),z);scene.add(g);campusMasonry.floweringCherry(g,height);wallCollider(x,z,.4,.4,'樱花树干',.05,height);cherryTrees.push(g);}
function grassPatch(x,z,w,d){if(!grassMaterial){const t=new THREE.TextureLoader().load('campus-grass.webp');t.colorSpace=THREE.SRGBColorSpace;grassMaterial=new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.22,color:0x86a960,side:THREE.DoubleSide,roughness:1});grassMaterial.onBeforeCompile=shader=>{shader.uniforms.windTime={value:0};grassMaterial.userData.shader=shader;shader.vertexShader='uniform float windTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float tip=uv.y*uv.y; transformed.x+=sin(windTime*1.4+float(gl_InstanceID)*.47)*.09*tip; transformed.z+=cos(windTime+float(gl_InstanceID)*.73)*.045*tip;');};}
 const n=Math.max(40,Math.round(w*d*50)),geo=new THREE.PlaneGeometry(.32,.3,1,3),inst=new THREE.InstancedMesh(geo,grassMaterial,n),dummy=new THREE.Object3D;for(let i=0;i<n;i++){dummy.position.set(x+(Math.random()-.5)*w,((x===9||x===19)&&z< -8?.245:.56)+.15,z+(Math.random()-.5)*d);dummy.rotation.y=Math.random()*Math.PI;dummy.scale.setScalar(.65+Math.random()*.7);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);}inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();inst.boundingSphere.radius+=.15;scene.add(inst);grassPatches.push(inst);}
const extendedCampusStreet=makeStreet;
makeStreet=async function(){await campusYield();await extendedCampusStreet();
 // Replace the rigid ball canopies and rectangular foliage blocks.
 for(const o of [...scene.children]){if(campusBudgetExceeded())await campusYield();if(!o.isMesh)continue;const color=o.material?.color;if(o.geometry?.type==='SphereGeometry'&&color&&[0x7b8755,0x718563].includes(color.getHex()))scene.remove(o);if(o.geometry?.type==='ConeGeometry'&&color?.getHex()===0x718563)scene.remove(o);if(o.material===landscapeMaterials.get(2))scene.remove(o);if(o.geometry?.type==='CylinderGeometry'&&o.geometry.parameters.height===2.8&&o.material===materials.wood)scene.remove(o);if(o.geometry?.type==='PlaneGeometry'&&color?.getHex()===0x6e805b)o.material=simple(0x687453);}
 for(const x of [9,19]){if(campusBudgetExceeded())await campusYield();for(const z of [-19,-12]){if(campusBudgetExceeded())await campusYield();plantCherry(x,z,4.8);grassPatch(x,z,6.5,3.5);}}
 for(const [x,z] of [[-14,9],[35,9],[-50,29],[46,43],[8,32],[-20,32]]){if(campusBudgetExceeded())await campusYield();plantCherry(x,z,4.5);}
 for(const [x,z,w,d] of [[-14,6,9,1],[32,7,11,1],[-51,32,1.5,17],[48,45,1.5,15]]){if(campusBudgetExceeded())await campusYield();grassPatch(x,z,w,d);}
 box(260,.18,250,pbr('paving',70,70,0xb8b6a9),0,-.041,0);for(const x of [-108,104]){if(campusBudgetExceeded())await campusYield();plane(13,225,pbr('asphalt',4,60),x,.071,0);for(let z=-100;z<105;z+=28){if(campusBudgetExceeded())await campusYield();const hh=14+(Math.abs(z)%4)*3;campusMasonry.outer(x+(x<0?-13:13),z,15,17,hh);wallCollider(x+(x<0?-13:13),z,15,17,'外围楼房',.05,hh);}}
 for(const z of [-98,96]){if(campusBudgetExceeded())await campusYield();for(const x of [-70,-30,15,58]){if(campusBudgetExceeded())await campusYield();const hh=15+Math.abs(x%3)*3;campusMasonry.outer(x,z,22,14,hh);wallCollider(x,z,22,14,'外围街区楼房',.05,hh);}}
};
const campusStoryNpcs=[
 ['策展助理 · 知微','展签失踪',49,-20,'curation'],['档案管理员 · 砚舟','寻找原始记录',-52,-15,'archive'],['庭院观察者 · 樱宁','花开的证据',20,-15,'garden'],['球场记录员 · 小满','听见运动',-40,-38,'court'],['街区策展人 · 闻溪','作品的原意',-14,33,'street'],['青年艺术家 · 安然','交还解释权',49,-34,'final'],['访客 · 望舒','校园记忆',30,8,'visitor'],['园丁 · 老陈','季节的尺度',-14,-12,'gardener']
 ];
for(const [name,short,x,z,role] of campusStoryNpcs)npcs.push({name,short,x,z,role:'campus-'+role,color:0xa5b5a2});
const storyPopulate=populate;populate=async function(){await campusYield();await storyPopulate();for(const [name,short,x,z,role] of campusStoryNpcs){if(campusBudgetExceeded())await campusYield();const n=npcs.find(n=>n.role==='campus-'+role);n.x=x;n.z=z;n.mesh.position.set(x,groundAt(x,z),z);n.marker.position.set(x,3.12,z);}};
const savedExhibition = readCampusSave('campus-exhibition-story');
const storyMemory = {step: savedStoryStep(savedExhibition.step, 6), active: savedExhibition.active === true};
const storyText=[
 '知微：算法把感知展的展签重新排序，作品与解释错配了。请帮我们找回真实的观察，先去问档案管理员。',
 '砚舟：模型把校园当成统一的建筑模板。请带着自己的记忆去庭院，区分真实看到的樱花和算法生成的花。',
 '樱宁：同一棵树，有人看到季节，有人看到离别。选一条你真实感受到的线索，再去球场听听另一种节奏。',
 '小满：算法只记录次数，我们还记得等待、喘息和同伴的声音。带着这份观察去艺术街区，看看作品为什么在那里。',
 '闻溪：作品的意义不是一张自动标签。你可以查看三组雕塑的设计图，再把自己的解释带回美术馆。',
 '安然：谢谢你带回这些观察。算法可以提出解释，但最终的选择应交还给观看的人。请选择你愿意留下的展览结语。'
 ];
function saveCampusStory(){writeCampusSave('campus-exhibition-story', storyMemory);}
const campusStoryTalk=talk;
talk=function(n){if(!n.role.startsWith('campus-'))return campusStoryTalk(n);voiceClip=null;const index=campusStoryNpcs.findIndex(d=>d[4]===n.role.slice(7));if(index>=6){show('<h2>'+n.name+'</h2><p>'+ (index===6?'望舒：我记得的校园与屏幕里的校园并不完全相同。可以坐下来想想，哪些细节让你认出了这里？':'老陈：真正的季节不会整齐地同时开花。让每一棵树有一点不同，才更接近记忆中的庭院。')+'</p>');return;}
 const current=storyMemory.step;show('<small>连续剧情 / 消失的展签 · '+Math.min(current+1,6)+'/6</small><h2>'+n.name+'</h2><p>'+(current===6?'展签已归位。观众的判断与算法的解释并列呈现，校园感知展继续开放。':index===current?storyText[index]:'请先找到当前线索的保管人：'+campusStoryNpcs[current][0])+'</p><div class="actions">'+(index===current&&current<6?'<button id="campusAdvance">'+(current===0?'接受委托':current===5?'把解释权留给观众':'记录我的观察，继续下一站')+'</button>':'')+'<button id="campusTrack">追踪当前故事</button></div>');if($('#campusAdvance'))$('#campusAdvance').onclick=()=>{storyMemory.step++;selectQuestLine('exhibition');panel.close();toast(storyMemory.step===6?'展签归位 · 校园感知展已完成':'新线索：'+campusStoryNpcs[storyMemory.step][0]);};$('#campusTrack').onclick=()=>{selectQuestLine('exhibition');panel.close();};};
const previousStoryTarget=storyTarget;storyTarget=function(){if(storyMemory.active&&storyMemory.step<6)return npcs.find(n=>n.role==='campus-'+campusStoryNpcs[storyMemory.step][4]);return previousStoryTarget()};
// Keep the tracked story, HUD and navigator in agreement after every explicit choice.
function selectQuestLine(line) {
 if (stormStory.accepted || line === 'storm') {
  stormStory.accepted = line === 'storm';
  saveStorm();
 }
 if (storyMemory.active || line === 'exhibition') {
  storyMemory.active = line === 'exhibition';
  saveCampusStory();
 }
 updateQuest();
}
const portfolioQuestHud = updateQuest;
updateQuest = function() {
 portfolioQuestHud();
 if (storyMemory.active) {
  const step = storyMemory.step;
  $('#questTitle').textContent = step < 6 ? '消失的展签' : '校园感知展 · 展签归位';
  $('#questText').textContent = step < 6 ? '寻找 ' + campusStoryNpcs[step][0] + '，继续校园感知展的线索。' : '六条观察已收集。可以重温作品、休息，或继续探索外围街区。';
  $('#chapter').textContent = step < 6 ? '校园故事 · ' + (step + 1) + '/6' : '校园故事 · 已完成';
 } else if (stormStory.accepted) {
  const step = storySteps[stormStory.step];
  $('#questTitle').textContent = step ? step.title : '开幕广播已送达';
  $('#questText').textContent = step ? step.task : '街区重获光亮 · 支线完成';
  $('#chapter').textContent = step ? '风暴前的创作节 · ' + (stormStory.step + 1) + '/5' : '风暴前的创作节 · 已完成';
 }
};
const newExhibitionUpdate = updateExpansion;
updateExpansion = function(dt) {
 newExhibitionUpdate(dt);
 if (grassMaterial?.userData.shader) grassMaterial.userData.shader.uniforms.windTime.value = time;
};
const exhibitionQuestBook = showQuests;
showQuests = function() {
 exhibitionQuestBook();
 const button = document.createElement('button');
 button.textContent = '追踪新剧情：消失的展签';
 button.onclick = () => { selectQuestLine('exhibition'); panel.close(); };
 const current = document.createElement('section');
 const label = document.createElement('small'), title = document.createElement('h2'), task = document.createElement('p');
 label.textContent = '当前任务'; title.textContent = $('#questTitle').textContent; task.textContent = $('#questText').textContent;
 current.append(label, title, task);
 if (!storyMemory.active && !stormStory.accepted && !progress.ending) {
  const next = targetNpc();
  const canTalk = () => npcs[near] === next && !driving && !sitting && !liftJourney && !heroActor?.ragdoll && !nearHotspot && !nearSeat;
  const atPartner = canTalk(), name = next.name.split(' · ').pop();
  const action = document.createElement('button');
  action.type = 'button'; action.dataset.questNext = '';
  action.textContent = atPartner ? '与' + name + '交谈' : '在地图上找' + name;
  action.onclick = () => {
   if (atPartner && canTalk()) {
    talk(next);
    return;
   }
   panel.close();
   $('#mapbox').classList.add('expanded');
  };
  current.append(action);
 }
 content.prepend(current, button);
};
