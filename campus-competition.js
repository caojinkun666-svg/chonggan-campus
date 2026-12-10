'use strict';
const savedCompetition = readCampusSave('campus-competition-v1');
const competitionState = {
 viewed: savedCompetition.viewed === true || savedCompetition.done === true,
 done: savedCompetition.done === true,
 choice: typeof savedCompetition.choice === 'string' ? savedCompetition.choice : ''
};
let competitionNpc;
function saveCompetition(){writeCampusSave('campus-competition-v1', competitionState);}
function competitionTalk(){
 const prompts = [
  '先看比赛展板上的看护座位，从那里能看见孩子跑到哪儿吗？',
  '从楼门到活动场，孩子会在哪里遇到车？顺着展板上的步行线找找。',
  '泥人张彩塑旁边留出了什么地方，让邻居能停下来聊几句？'
 ];
 const choice=workDefs[1].choices.indexOf(workNotes[1]);
 const question=choice<0?'':('<p>泥韵：你在改造方案里记下了“'+workNotes[1]+'”。'+prompts[choice]+'</p>');
 voiceClip=null;show('<small>支线任务 / 金水畔比赛展板</small><h2>社区策展人 · 泥韵</h2><p>这次请你做一回社区策展人。查看《泥韵新邻》比赛展板，想想文化展示怎样服务老人、儿童与邻里生活。</p>'+question+'<p>'+ (competitionState.done?'✓ 已获得“泥韵新邻”支线徽章。':competitionState.viewed?'展板已查看，请选择最关注的设计议题。':'任务：查看展板，再返回这里选择一条设计线索。')+'</p><div class="actions"><button id="competitionView">查看比赛展板与短片</button></div>'+(competitionState.viewed&&!competitionState.done?'<div class="actions">'+['全龄共享与儿童看护','泥人张文化与邻里交流','可移动设施与空间复用'].map(t=>'<button data-comp-choice>'+t+'</button>').join('')+'</div>':''));$('#competitionView').onclick=competitionView;content.querySelectorAll('[data-comp-choice]').forEach(b=>b.onclick=()=>{competitionState.done=true;competitionState.choice=b.textContent;saveCompetition();panel.close();toast('已获得支线徽章：泥韵新邻 · '+competitionState.choice);});}
function competitionView(){competitionState.viewed=true;saveCompetition();voiceClip=null;show('<small>比赛作品 / 社区微更新</small><h2>泥韵新邻 · 金水畔比赛展板</h2><p>围绕天津文化下的社区微更新，展示入口、共享客厅、儿童空间、连廊、文化广场及可移动设施。以下为用户提供的比赛展板与配音短片。</p><button id="competitionReturn">返回策展任务</button><div class="gallery">'+[1,2].map(i=>'<figure><button type="button" data-campus-image="competition-board-'+i+'.webp"><img loading="lazy" src="competition-board-'+i+'.webp" alt="金水畔比赛展板 '+i+'"></button><figcaption>展板 '+i+' · 点击查看大图</figcaption></figure>').join('')+'</div><h3>泥韵新邻 · 配音短片</h3><video controls playsinline preload="none" src="competition-story.mp4" style="width:100%"></video>');$('#competitionReturn').onclick=competitionTalk;}
const compStreet=makeStreet;makeStreet=async function(){await compStreet();competitionNpc={name:'社区策展人 · 泥韵',short:'泥韵新邻 · 比赛任务',role:'district-competition',x:-20,z:31,color:0xb79270};npcs.push(competitionNpc);};
const compPopulate=populate;populate=async function(){await compPopulate();competitionNpc.x=-20;competitionNpc.z=31;competitionNpc.mesh.position.set(-20,groundAt(-20,31),31);};
const compTalk=talk;talk=function(n){if(n===competitionNpc)return competitionTalk();return compTalk(n);};
const compDirectory=showDirectory;showDirectory=function(){compDirectory();const b=document.createElement('button');b.className='card';b.innerHTML='<img loading="lazy" decoding="async" src="assets/works/ring-community.webp" alt=""><div><strong>泥韵新邻 · 金水畔比赛展板</strong><span>社区策展支线</span></div>';b.onclick=competitionView;content.querySelector('.list')?.append(b);};
const compQuests=showQuests;showQuests=function(){compQuests();const b=document.createElement('button');b.textContent=(competitionState.done?'✓':'◇')+' 支线：泥韵新邻 · 社区策展人（艺术街区 -20，31）';b.onclick=competitionTalk;content.append(b);};
init();
