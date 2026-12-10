'use strict';
// Offline-first WebGL scene. All library and exhibition files ship beside this page.
const $=s=>document.querySelector(s), panel=$('#panel'), content=$('#content');
const workDefs=[
 {title:'平武传统村落乡村景观规划设计',short:'山水村落',range:[4,9],name:'景观规划师 · 林溪',x:-8,z:-24,color:0x758e72,question:'山水村落的灵感碎片藏在景观方案里。打开作品，选择你想带到创作节的线索。',choices:['村落与自然共生','传统文化的延续','山水游览的体验']},
 {title:'金水畔花园老旧小区改造',short:'金水畔微更新',range:[10,15],name:'空间设计师 · 小筑',x:-8,z:-7,color:0xb5a484,question:'老旧小区怎样在保留日常生活的同时改善公共空间？查看金水畔花园微更新方案，选择你关注的社区议题。',choices:['全龄友好与邻里共享','人车通行与安全','社区文化的延续']},
 {title:'蓝海雕塑',short:'蓝海雕塑',range:[16,20],name:'观星人 · 星野',x:8,z:-25,color:0x748baf,question:'海浪曲线怎样转化为公园里的雕塑、标识与家具？查看蓝海公园整套方案，带回你的观察。',choices:['海浪造型与公共艺术','设施的系列设计语言','材料与日夜使用体验']},
 {title:'焕能工坊',short:'焕能工坊',range:[27,29],name:'活力召集人 · 阿焕',x:-28,z:8,color:0xd19b6e,question:'这座工坊想把活力带回街区。查看设计图，为今晚的创作节选择一种能量。',choices:['运动与活力','空间更新','社区中的相遇']},
 {title:'心之归巢',short:'心之归巢',range:[30,34],name:'空间研究员 · 予安',x:-43,z:-9,color:0xa18ca6,question:'居住空间也会随着家庭成长。查看「心之归巢」的动态适应性设计，选择一条你关注的居住线索。',choices:['动线与空间层次','材料与氛围','使用者的体验']},
 {title:'晋韵商梦馆',short:'晋韵商梦馆',range:[35,39],name:'文化讲述人 · 晋叔',x:28,z:-8,color:0x9e6f61,question:'展馆里的晋商文化，等着被重新讲述。查看方案，为创作节选择一个文化主题。',choices:['晋商文化','传统与当代','展览的叙事方式']},
 {title:'悦享时光',short:'悦享时光',range:[40,45],name:'社区组织者 · 悦姨',x:43,z:9,color:0x7d9c85,question:'怎样让长者在熟悉的街区里相聚？查看老年活动中心改造设计，选一条关怀线索。',choices:['适老与关怀','邻里交流','休闲活动的空间']},
 {title:'手绘与素描',short:'手绘与素描',range:[46,52],name:'街头画家 · 墨白',x:8,z:28,color:0x5f7f92,question:'创作从观察开始。浏览手绘与素描，选一种你愿意留下的观察方式。',choices:['空间手绘','人物素描','光影与细节']},
 {title:'青竹麻将',short:'青竹麻将',name:'青竹牌友 · 阿竹',x:-8,z:27,color:0x60896f,type:'download',file:'mahjong-complete.zip',question:'青竹茶馆今晚开门迎客。看看我设计的麻将 APP，为茶馆留下你的创作印象。',choices:['游戏与生活','界面与体验','个人应用创作']},
 {title:'我的短剧 · 完整版',short:'海风放映室',name:'放映员 · 小映',x:28,z:8,color:0xbd9479,type:'video',question:'放映室的灯亮了。打开完整短剧，为创作节带回一段影像记忆。',choices:['镜头中的故事','人物与情绪','影像的节奏']},
 {title:'好运小镇联机版',short:'好运小镇',name:'游戏设计师 · 阿运',x:8,z:43,color:0xb5a065,type:'download',file:'town.exe',question:'大富翁的棋盘也可以是一座小镇。看看我的游戏，为创作节留下你的游戏灵感。',choices:['小镇探索','联机与相遇','游戏中的创作']}
];
function readCampusSave(key) {
 try {
  const record = JSON.parse(localStorage.getItem(key));
  if (record && typeof record === 'object' && !Array.isArray(record)) return record;
 } catch {}
 return {};
}
let warnedAboutSave = false;
function writeCampusSave(key, record) {
 try {
  localStorage.setItem(key, JSON.stringify(record));
 } catch {
  if (!warnedAboutSave) {
   warnedAboutSave = true;
   setTimeout(() => toast('浏览器未能保存进度，本次打开期间仍可继续游玩。'), 0);
  }
 }
}
function savedStoryStep(value, last) {
 const step = typeof value === 'string' ? Number(value) : value;
 return Number.isFinite(step) ? Math.max(0, Math.min(last, Math.trunc(step))) : 0;
}
const validWorkId = id => Number.isInteger(id) && id >= 0 && id < workDefs.length;
function savedWorkIds(ids) {
 return new Set(Array.isArray(ids) ? ids.filter(validWorkId) : []);
}
const saved = readCampusSave('campus-portfolio-v3');
const completedWorks = savedWorkIds(saved.done);
const workNotes = workDefs.map((work,i) => {
 const note = saved.notes?.[i];
 return completedWorks.has(i) && work.choices.includes(note) ? note : null;
});
const progress = {
 started: saved.started === true || completedWorks.size > 0,
 invited: saved.invited===true || (saved.invited===undefined && (saved.started===true || completedWorks.size>0)),
 done: completedWorks,
 opened: new Set([...savedWorkIds(saved.opened), ...completedWorks]),
 ending: saved.ending === true && completedWorks.size === workDefs.length
};
let target = validWorkId(saved.target) ? saved.target : null;
function save() {
 writeCampusSave('campus-portfolio-v3', {started: progress.started, invited:progress.invited, done: [...progress.done], opened: [...progress.opened], ending: progress.ending, target, notes:workNotes});
 updateQuest();
}
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('visible'),3500)}
let keys={},near=null,yaw=0,zoom=5.2,time=0,moving=false,walkTime=0;
const playerPos={x:3,z:15};
const npcs=[{name:'校园向导 · 小屿',short:'创作节向导',x:7.4,z:8.3,color:0xd0b286,role:'guide'},...workDefs.map((w,i)=>({...w,id:i,role:'work'})),{name:'邮差 · 风铃',short:'海风邮局',x:-43,z:26,color:0x9c8479,role:'post'},{name:'海岸看守 · 阿潮',short:'海岸漫步',x:49,z:29,color:0x6d9ca4,role:'coast'}];
function show(html) {
 stopEmbeddedMedia(); keys = {}; content.innerHTML = html;
 const media = !!content.querySelector('video, iframe.mini-game');
 panel.classList.toggle('media-mode', media);
 panel.classList.toggle('exhibit-mode', !!content.querySelector('.list, .gallery, .project-reader, img, video, iframe.mini-game, [data-work-launch]'));
 if (media) {
  stopVoice();
  if (driving) {driving.speed = 0; stopEngine();}
 }
 if (!panel.open) panel.showModal();
 panel.scrollTop = 0;
 voiceControls(!media);
}
function showWork(i){voiceClip=null;currentSpeaker=i+1;const w=workDefs[i];progress.opened.add(i);save();let media='';if(w.range){media='<div class="gallery">'+Array.from({length:w.range[1]-w.range[0]+1},(_,k)=>{const n=w.range[0]+k;return '<figure><button type="button" data-campus-image="assets/works/page-'+String(n).padStart(2,'0')+'.webp"><img '+(k?'loading="lazy"':'')+' src="assets/works/page-'+String(n).padStart(2,'0')+'.webp" alt="'+w.title+' · 展板 '+(k+1)+'"></button><figcaption class="caption">'+w.title+' / '+(k+1)+' · 点击查看大图</figcaption></figure>'}).join('')+'</div>'}else if(w.type==='video'){media='<video data-drama controls playsinline preload="metadata"></video><p>完整短剧 · 约 11 分 22 秒</p><p id="dramaError"></p><p><button type="button" data-campus-frame="downloads.html?file=drama">下载完整版 MP4</button></p>'}else if(i===8){media='<p>已导入完整游戏网页文件，可以直接试玩。创建房间后，把房间号发给好友；房主请保持页面开启。</p><div class="actions"><button type="button" data-campus-frame="downloads.html?file=mahjong">下载完整 Windows 压缩包</button></div><iframe data-mahjong class="mini-game" title="青竹麻将在线试玩" src="games/mahjong/index.html" allow="fullscreen; autoplay" allowfullscreen></iframe><p>Windows 版请完整解压压缩包，再打开文件夹里的青竹麻将.exe；请勿单独移动 EXE。</p>'}else if(i===10){media='<p>网页单机试玩，由三名电脑玩家陪你进行大富翁游戏。</p><button type="button" data-work-launch data-campus-frame="games/town/index.html?from=campus">打开好运小镇 · 网页试玩</button>'}else{media='<div class="choice"><h3>'+w.title+'</h3><p>我制作的'+(i===8?'个人麻将 APP':'大富翁游戏')+'，提供原始 Windows 文件。</p><a href="assets/'+w.file+'" download>下载 '+w.title+' · Windows</a></div>'}show('<small>创作档案 / '+String(i+1).padStart(2,'0')+'</small><h2>'+w.title+'</h2><p>由 '+w.name+' 保管的灵感碎片。</p><div class="actions"><button id="backNpc">返回人物对话 →</button><button id="trackWork">追踪这位伙伴</button></div>'+media);if(i===9)attachDrama();$('#backNpc').onclick=()=>talk(npcs[i+1]);$('#trackWork').onclick=()=>track(i);}
function talk(n){voiceClip=n.role==='work'?(n.id===1||n.id===2?null:'npc-'+(n.id>=3?n.id+1:n.id)):n.role==='guide'?(progress.done.size===11?'ending':'guide'):n.role;currentSpeaker=n.role==='work'?n.id+1:0;if(n.role==='guide'){if(!progress.invited){show('<small>序章 / 创作节之约</small><h2>一封留给你的邀请函</h2><p>小屿：南苑创作节今天开幕。这封邀请函给你，第一枚印记要去美术馆领。</p><p>知微在馆里等你。她说庭院的一张展签看着没错，读起来却不像我们每天经过的地方。去听听怎么回事吧。</p><div class="actions"><button id="begin">收下邀请函 · 去找知微</button></div>');$('#begin').onclick=()=>{progress.started=true;progress.invited=true;target=null;selectQuestLine(storyMemory.step<6?'exhibition':'portfolio');save();panel.close();toast('已领取南苑创作节邀请函')}}else if(progress.done.size===11){show('<small>终章 / 南苑的灯光</small><h2>每一份创作，都在这里相遇。</h2><p>小屿：你带回了十一枚灵感徽章，也让南苑有了自己的故事。谢谢你走进这些作品。今晚的创作节，为每一种灵感而亮起。</p><div class="actions"><button id="finish">点亮创作节 ✦</button><button id="allWorks">重温所有作品</button></div>');$('#finish').onclick=()=>{progress.ending=true;selectQuestLine('portfolio');save();panel.close();toast('创作节点亮了！你可以继续自由探索。')};$('#allWorks').onclick=showDirectory}else{show('<small>主线 / 创作节之约</small><h2>还有故事等你发现。</h2><p>小屿：你已经收集 '+progress.done.size+' / 11 枚徽章。街区中的彩色标记是创作伙伴，金色菱形是正在追踪的目标。</p><div class="actions"><button id="next">继续寻找下一份灵感</button></div>');$('#next').onclick=()=>{track(workDefs.findIndex((w,i)=>!progress.done.has(i)))}}return}if(n.role==='post'){show('<small>支线 / 风带来的信</small><h2>一张送给自己的明信片</h2><p>风铃：这些设计、影像和游戏，是岛主人在不同创作方向留下的足迹。你可以不按顺序探索，每一条街都有自己的故事。</p><p>下一站想去哪？我可以把想看的作品标记在你的地图上。</p><div class="actions"><button id="postWorks">挑选下一站</button></div>');$('#postWorks').onclick=showDirectory;return}if(n.role==='coast'){show('<small>支线 / 海岸来信</small><h2>沿着海风慢慢走。</h2><p>阿潮：东边是滨海步道，西边是老街。道路通向展馆、茶馆和放映室。按住 Shift 可以跑起来，在校园里按 W 起步，移动鼠标就能回头看风景。触屏上用手指拖动就行。</p><p>不赶时间的话，也可以看看桥上的车流，等创作节的灯亮起来。</p>');return}const i=n.id,w=workDefs[i],done=progress.done.has(i);show('<small>人物任务 / '+w.short+'</small><h2>'+n.name+'</h2><p>'+w.question+'</p><div class="choice">'+(done?(workNotes[i]?'我的线索 · '+workNotes[i]:'✓ 已有徽章，可以补记一条观察。'):progress.opened.has(i)?'第二步 · 选一条你想带走的线索，即可获得徽章。':'第一步 · 查看作品。看完返回这里，告诉我你注意到了什么。')+'</div><div class="actions"><button id="view">'+(done?'再次查看作品':'查看作品 →')+'</button><button id="track">在地图上追踪</button></div>'+(progress.opened.has(i)&&!workNotes[i]?'<p>你想带走哪一条线索？（自由选择）</p><div class="actions">'+w.choices.map((c,k)=>'<button data-choice="'+k+'">'+c+'</button>').join('')+'</div>':''));$('#view').onclick=()=>showWork(i);$('#track').onclick=()=>track(i);content.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{workNotes[i]=w.choices[Number(b.dataset.choice)];if(done){save();talk(n);return;}progress.started=true;progress.done.add(i);target=workDefs.findIndex((w,k)=>!progress.done.has(k));if(target<0)target=null;selectQuestLine('portfolio');save();panel.close();toast('✦ 已收集 '+w.short+' · '+progress.done.size+' / 11')})}
function track(i) {
 target = i;
 if (i !== null) progress.started = true;
 selectQuestLine('portfolio');
 save();
 panel.close();
 toast('已在地图追踪：' + (i === null ? npcs[0].short : workDefs[i].short));
}
function showDirectory() {
 voiceClip=null;
 const mediaCovers=['mahjong','drama','town'];
 const cards=workDefs.map((work,i)=>{
  const cover = work.range ? 'campus-card-'+String(i).padStart(2,'0')+'.webp' : 'assets/works/ring-'+mediaCovers[i-8]+'.webp';
  const loading = i<6 ? 'eager' : 'lazy';
  return '<button class="card" data-work="'+i+'"><img loading="'+loading+'" decoding="sync" src="'+cover+'" alt=""><div><strong>'+work.short+'</strong><span>'+workBadgeStatus(i)+'</span></div></button>';
 }).join('');
 show('<small>作品目录 / 十一段创作故事</small><h2>沿着作品，认识创作。</h2><p>可以直接查看作品，也可以追踪创作者，在校园里完成任务。</p><div class="list">'+cards+'</div>');
 content.querySelectorAll('[data-work]').forEach(button=>button.onclick=()=>showWork(Number(button.dataset.work)));
}
function workBadgeStatus(i) {
 if (progress.done.has(i)) return '已获徽章';
 return progress.opened.has(i) ? '待交付' : '待查看';
}
function showQuests() {
 voiceClip = null;
 const rows = workDefs.map((work, i) => '<li><button data-track="' + i + '">' + work.short +
  ' · ' + workBadgeStatus(i) + ' · 追踪' + '</button>' + (workNotes[i] ? '<p>我的线索 · '+workNotes[i]+'</p>' : '') + '</li>');
 show('<small>任务手册 / 创作节之约</small><h2>' + progress.done.size + ' / ' + workDefs.length +
  ' 枚灵感徽章</h2><p>选择一份作品可在地图上追踪它的伙伴。看完作品后，向伙伴说出你关注的线索。</p>' +
  '<ul class="work-checklist" aria-label="作品徽章进度">' + rows.join('') +
  '</ul><div class="actions"><button id="returnGuide">追踪广场向导</button></div>');
 content.querySelectorAll('[data-track]').forEach(button => button.onclick = () => track(Number(button.dataset.track)));
 $('#returnGuide').onclick = () => track(null);
}
function updateQuest() {
 const total = progress.done.size, count = workDefs.length;
 $('#bar').style.width = total / count * 100 + '%';
 $('#chapter').textContent = progress.ending ? '终章 · 创作节点亮了' : !progress.started ? '序章 · 创作节的邀请' :
  total === count ? '终章 · 返回广场' : '第一章 · 寻找灵感 ' + total + '/' + count;
 const title = $('#questTitle'), text = $('#questText');
 if (progress.ending) {
  title.textContent = '自由探索'; text.textContent = '所有徽章已集齐。可以重温作品或继续探索街区。';
 } else if (!progress.started) {
  title.textContent = '创作节之约'; text.textContent = '去广场找小屿，领取南苑创作节的邀请函。';
 } else if (total === count) {
  title.textContent = '点亮创作节'; text.textContent = '十一枚徽章已集齐。返回广场找小屿，选择「点亮创作节」。';
 } else if (target === null) {
  title.textContent = '与向导交谈'; text.textContent = '到广场找小屿，或从任务手册选一位伙伴。';
 } else {
  const work = workDefs[target];
  title.textContent = work.short;
  if (progress.done.has(target)) text.textContent = '已获得徽章。可以找' + work.name + '重温作品，或在手册追踪下一位伙伴。';
  else if (progress.opened.has(target)) text.textContent = '待交付 · 找' + work.name + '交谈，选一条观察线索，领取徽章。';
  else text.textContent = '待查看 · 去找' + work.name + '交谈，打开《' + work.title + '》。';
 }
}
$('#close').onclick=()=>panel.close();panel.addEventListener('close',()=>{const v=content.querySelector('video');if(v)v.pause();keys={}});$('#overview').onclick=showDirectory;$('#quests').onclick=showQuests;$('#guide').onclick=()=>{voiceClip=null;show('<small>探索指南</small><h2>走进自己的创作世界。</h2><p>WASD 或方向键：相对镜头行走。按 K 或在锁定视角后点鼠标左键出拳，再按一次可接另一拳。触屏点「击打」。按住 Shift 奔跑，触屏可长按 ↑ 奔跑。空格：跳跃。靠近停放车辆按 F 上车，再按 F 安全下车。开车时 W 加速，S 刹停后继续按住可倒车，A/D 转向，松开方向键会回正，空格刹车。触屏可左手转向、右手踩油门。点击校园场景或按 WASD 开始移动，鼠标会隐藏，可连续向同一方向转身。按 Esc 释放鼠标，打开地图、任务或作品时也会自动释放。回到场景后可再次点击或按 WASD 恢复环视。按住 Ctrl 可暂时停住镜头。Q / R 也可转向，滚轮可拉近或拉远。触屏使用右下角方向键行走，拖动画面环视。</p><p>靠近人物按 E 或点击下方按钮交谈。J 打开任务手册，M 展开地图，Esc 关闭对话。金色菱形是追踪目标，绿点表示已完成任务。</p><p>本次故事为作品展示而创作。先查看作品，再返回人物对话，任选一条观察线索即可获得徽章。作品目录也可以直接浏览。</p><p>你的任务进度会保存在当前浏览器。角色对话会播放本地中文配音，可以在对话窗口重播或关闭，也可以使用左下角配音开关。</p>')};$('#home').onclick=()=>{if(driving)exitVehicle(true);jumpHeight=0;jumpVelocity=0;playerPos.x=3;playerPos.z=15;yaw=0;toast('已返回南苑广场')};$('#expandMap').onclick=()=>$('#mapbox').classList.toggle('expanded');function interact(){if(!driving&&near!==null&&!panel.open)talk(npcs[near])}$('#interact').onclick=interact;
addEventListener('keydown',e=>{if(panel.open)return;const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys[k]=true;if(!e.repeat){if(k==='e')interact();if(k==='f')toggleVehicle();if(k===' ')jump();if(k==='j')showQuests();if(k==='m')$('#mapbox').classList.toggle('expanded')}});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);addEventListener('blur',()=>keys={});document.querySelectorAll('[data-key]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true};b.onpointerup=b.onpointercancel=()=>keys[b.dataset.key]=false});
$('#world').addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(3.6,Math.min(8,zoom+e.deltaY*.004))},{passive:false});
// Chinese character narration, using packaged MP3 dialogue with device speech as a fallback.
let voiceEnabled=true, currentSpeaker=0, voiceClip=null, clipAudio=null;
let narratorAudio=null, narrationSession=0, narrationActive=false;
try {voiceEnabled=localStorage.getItem('dream-island-voice')!=='off';} catch {}

function voiceStatus(message) {
 const label=document.getElementById('voiceState');
 if(label)label.textContent=message;
}
function stopVoice() {
 ++narrationSession;
 narrationActive=false;
 if(clipAudio) {
  clipAudio.onplaying=clipAudio.onended=clipAudio.onerror=null;
  clipAudio.pause();
  clipAudio.removeAttribute('src');
  clipAudio.load();
  clipAudio=null;
 }
 window.speechSynthesis?.cancel();
 voiceStatus(voiceEnabled?'配音已开启':'配音已关闭');
}
function speakDialogue() {
 stopVoice();
 if(!voiceEnabled||!panel.open||document.hidden)return;
 const reading=content.querySelector('[data-current-quest]')||content;
 const paragraphs=Array.from(reading.querySelectorAll(':scope > p')).slice(0,3).map(p=>p.textContent.trim()).filter(Boolean);
 const lines=(paragraphs.length?paragraphs:[content.querySelector('h2')?.textContent||''])
  .flatMap(p=>p.split(/(?=当前还需要：)/u)).map(s=>s.trim()).filter(Boolean);
 if(!lines.length)return;
 const session=narrationSession;
 let index=0;
 const current=()=>session===narrationSession&&voiceEnabled&&panel.open&&!document.hidden;
 function finish(message){
  if(!current())return;
  narrationActive=false;
  voiceStatus(message);
 }
 function useDevice(text){
  const synth=window.speechSynthesis;
  if(!synth||!window.SpeechSynthesisUtterance){finish('可阅读对白字幕，或重播配音');return;}
  const utterance=new SpeechSynthesisUtterance(text.replace(/重感校园/g,'崇感校园'));
  const voices=synth.getVoices().filter(v=>/^zh[-_]/i.test(v.lang));
  const mainland=voices.filter(v=>/^zh[-_](?:CN|Hans)/i.test(v.lang));
  const preferred=/Xiaoyi|晓伊|Xiaoxiao|晓晓|Ting[ -]?Ting|婷婷|Lili|莉莉|Xiaochen|晓辰/i;
  const selected=mainland.find(v=>preferred.test(v.name))||voices.find(v=>preferred.test(v.name))||mainland[0]||voices[0];
  utterance.lang='zh-CN';if(selected)utterance.voice=selected;
  utterance.rate=.96;utterance.pitch=1;
  utterance.onstart=()=>{if(current())voiceStatus('正在朗读对白');};
  utterance.onend=next;
  utterance.onerror=()=>finish('语音暂不可用，可重播或阅读字幕');
  synth.speak(utterance);
 }
 function next(){
  if(!current())return;
  if(index===lines.length){finish('对白结束 · 可重播');return;}
  const text=lines[index++],id=window.campusNarrationBank?.[text];
  if(!id){useDevice(text);return;}
  const audio=narratorAudio||(narratorAudio=new Audio());
  clipAudio=audio;
  let settled=false;
  const valid=()=>!settled&&current();
  function fallback(){if(valid()){settled=true;audio.onended=audio.onerror=null;useDevice(text);}}
  audio.onplaying=()=>{if(valid())voiceStatus('正在播放女声配音');};
  audio.onended=()=>{if(valid()){settled=true;next();}};
  audio.onerror=fallback;
  audio.src='assets/voices/lumen-'+id+'.mp3';
  audio.play().catch(err=>{
   if(!valid())return;
   if(err.name==='NotAllowedError'){settled=true;finish('点击「重播配音」收听');}
   else fallback();
  });
 }
 narrationActive=true;
 next();
}
function voiceControls(autoplay=true) {
 stopVoice();
 const row=document.createElement('div');
 row.className='voice-controls';
 row.innerHTML='<span id="voiceState" aria-live="polite"></span><button id="voiceReplay">▷ 重播配音</button><button id="voiceToggle"></button>';
 const title=content.querySelector('h2');
 if(title)title.after(row);else content.prepend(row);
 const toggle=row.querySelector('#voiceToggle');
 const sync=()=>{toggle.textContent=voiceEnabled?'关闭配音':'开启配音';};
 sync();voiceStatus(voiceEnabled?'女声配音已开启':'配音已关闭');
 row.querySelector('#voiceReplay').onclick=()=>{voiceEnabled=true;persistVoice();sync();speakDialogue();};
 toggle.onclick=()=>{voiceEnabled=!voiceEnabled;persistVoice();sync();if(voiceEnabled)speakDialogue();else stopVoice();};
 const session=narrationSession;
 if(autoplay&&voiceEnabled)queueMicrotask(()=>{
  if(session===narrationSession&&row.isConnected)speakDialogue();
 });
}
function persistVoice(){try{localStorage.setItem('dream-island-voice',voiceEnabled?'on':'off')}catch{}$('#voiceButton').textContent=voiceEnabled?'配音：开':'配音：关'}
const voiceButton=document.createElement('button');voiceButton.id='voiceButton';voiceButton.textContent=voiceEnabled?'配音：开':'配音：关';voiceButton.onclick=()=>{voiceEnabled=!voiceEnabled;persistVoice();if(voiceEnabled&&panel.open)speakDialogue();else stopVoice();if($('#voiceToggle'))$('#voiceToggle').textContent=voiceEnabled?'关闭配音':'开启配音';toast(voiceEnabled?'角色配音已开启':'角色配音已关闭')};$('#toolbar').append(voiceButton);panel.addEventListener('close',()=>{if(!panel.open)stopVoice();});addEventListener('pagehide',stopVoice);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()});

