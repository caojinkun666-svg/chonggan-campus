'use strict';
// Layout study from the author's marked maps. Dimensions and interiors are schematic.
const campusPopulate=populate,campusMap=drawMap;
makeStreet=async function(){await campusYield();
 // The district paving is shared by the entire campus.
 plane(120,12,pbr('asphalt',30,4),0,.215,0);
 buildCampusCrossing();
 // Main A building and two projecting wings form the courtyard silhouette.
 buildAccessibleBuilding(14,-30,28,12,13,0xded8c9,'A楼 · 主教学楼',0);
 for(const x of [-5,33]){if(campusBudgetExceeded())await campusYield();buildBuilding(x,-24,10,24,13,0xded8c9,'A楼侧翼 · 外观示意',20);}
 for(const x of [-5,14,33]){if(campusBudgetExceeded())await campusYield();const roof=mesh(new THREE.ConeGeometry(x===14?8:6,3,4),simple(0x8b5043),x,14.5,x===14?-30:-24);roof.rotation.y=Math.PI/4;}
 buildBasketCourt();
 // Art quarter is across Tianwei Road, with internal walking lanes.
 for(const x of [-36,-15,6]){if(campusBudgetExceeded())await campusYield();for(const z of [20,44]){if(campusBudgetExceeded())await campusYield();buildBuilding(x,z,15,12,7+(x===-15?2:0),0xc6ad91,'天美艺术街区 · 展坊',21);}}
 buildAccessibleBuilding(31,25,17,17,9,0xc3ad92,'艺术街区 · 作品工坊',11);
 // Arcade entrances have their own facade signage above each open doorway.
 for(const x of [-45,-25,-5,15,45]){if(campusBudgetExceeded())await campusYield();palm(x,-10,5);palm(x,10,5);streetLamp(x,7.4);}
 for(const [x,z] of [[14,-16],[-40,-23],[-15,33],[20,40]]){if(campusBudgetExceeded())await campusYield();bench(x,z);}
 addHotspot('人的感知 / 算法的解释',14,-17,()=>{voiceClip=null;show('<small>智感 / 校园感知实验</small><h2>同一处校园，你先注意到什么？</h2><p>你的选择将改变环境。算法的解释只是一种视角，你可以随时改选。</p><div class="actions"><button id="senseQuiet">安静与记忆</button><button id="senseOpen">开放与相遇</button></div>');$('#senseQuiet').onclick=()=>{weatherMode='cloudy';sun.color.setHex(0xb9d6ef);panel.close();toast('你的选择：安静。算法以冷光与云层回应；这并不等于你的全部感受。')};$('#senseOpen').onclick=()=>{weatherMode='clear';sun.color.setHex(0xffe0b0);panel.close();toast('你的选择：相遇。算法以暖光回应，你仍可以改变它的判断。')};});
};
populate=async function(){await campusYield();for(let i=0;i<npcs.length;i++){if(campusBudgetExceeded())await campusYield();const n=npcs[i];n.x=i===0?14:-43+(i%7)*13;n.z=i===0?-21:i<8?-9:i<15?9:35;}playerPos.x=14;playerPos.z=-18;yaw=0;await campusPopulate();};
groundAt=()=>.22;
drawMap=function(){map.fillStyle='#94a68f';map.fillRect(0,0,240,240);map.fillStyle='#505d60';map.fillRect(10,110,220,20);const rect=(x,z,w,d,color)=>{map.fillStyle=color;map.fillRect(120+(x-w/2)*1.65,120+(z-d/2)*1.65,w*1.65,d*1.65)};rect(14,-30,28,12,'#dfd5bd');rect(-5,-24,10,24,'#dfd5bd');rect(33,-24,10,24,'#dfd5bd');rect(-29,-23,15,24,'#527e79');for(const x of [-36,-15,6])for(const z of [20,44])rect(x,z,15,12,'#b99a7b');rect(31,25,17,17,'#b99a7b');for(const n of npcs){map.fillStyle='#fff1cf';map.beginPath();map.arc(120+n.x*1.65,120+n.z*1.65,2,0,7);map.fill()}map.fillStyle='#ffde86';map.beginPath();map.arc(120+playerPos.x*1.65,120+playerPos.z*1.65,4,0,7);map.fill();map.font='11px Microsoft YaHei';map.fillStyle='#173d41';map.fillText('A楼',136,67);map.fillText('篮球场',52,83);map.fillText('天纬路',110,124);map.fillText('艺术街区',70,180);};
const campusUpdate=updateExpansion;
updateExpansion=function(dt){campusUpdate(dt);$('#stormHud').hidden=true;$('#district').textContent=playerPos.z< -8?'南苑 · A楼与篮球场':playerPos.z>8?'天美艺术街区':'天纬路 · 两区连接';};
$('#home').onclick=()=>{if(driving)exitVehicle(true);playerPos.x=14;playerPos.z=-18;yaw=0;};
const campusQuestBook = showQuests;
showQuests = function() {
 campusQuestBook();
 const note = document.createElement('details');
 note.innerHTML = '<summary>参展原型 / 重感校园</summary><h3>从记忆出发，重新感知校园</h3><p>A楼 → 篮球场 → 穿过天纬路 → 艺术街区。靠近人物按E查看作品，在A楼前的感知互动点改变环境。</p><p>本版依据作者标注建立空间关系；尺寸、立面和室内均为待核对的示意，不代表校园完整测绘。A楼所有楼层尚待资料补齐。</p>';
 content.append(note);
};
$('#quests').onclick = () => showQuests();
const notice=document.createElement('div');notice.textContent='校园空间原型 · 非测绘复原 · 室内待实拍补齐';notice.style='position:absolute;bottom:4px;left:12px;font-size:10px;color:#fff;background:#18343dbb;padding:4px 8px;pointer-events:none';document.body.append(notice);

// On short screens the utility menu shares space with audio settings.
const compactTools = document.createElement('button');
compactTools.id = 'compactTools'; compactTools.type = 'button';
compactTools.textContent = '菜单';
compactTools.setAttribute('aria-controls', 'toolbar musicBox');
$('#toolbar').before(compactTools);
const compactHud = matchMedia('(orientation: landscape) and (max-height: 520px), (orientation: landscape) and (max-width: 1100px) and (max-height: 650px), (max-width: 600px) and (max-height: 740px), (max-width: 600px) and (orientation: portrait)');
function setToolsOpen(open) {
 document.body.classList.toggle('campus-tools-open', open);
 compactTools.setAttribute('aria-expanded', String(open));
 compactTools.textContent = open ? '收起菜单' : '菜单';
}
function resizeCampusHud() {
 document.body.classList.toggle('campus-compact', compactHud.matches || (!!driving && matchMedia('(any-pointer:coarse)').matches));
 setToolsOpen(false);
}
compactTools.onclick = () => setToolsOpen(compactTools.getAttribute('aria-expanded') !== 'true');
$('#toolbar').addEventListener('click', () => setToolsOpen(false));
document.addEventListener('pointerdown', event => {
 if (document.body.classList.contains('campus-tools-open') && !event.target.closest('#toolbar, #musicBox, #compactTools')) setToolsOpen(false);
});
document.addEventListener('keydown', event => {
 if (event.key === 'Escape' && document.body.classList.contains('campus-tools-open')) {
  setToolsOpen(false); compactTools.focus();
 }
});
compactHud.addEventListener('change', resizeCampusHud);
resizeCampusHud();
