'use strict';
const communityChoices=[
 ['全龄共享与儿童看护','泥韵：我会把看护座位画进展签。下次站到儿童角，你可以试着用坐着的视线找一找入口。'],
 ['泥人张文化与邻里交流','泥韵：我们把彩塑旁边留给居民摆一张手作桌。有人坐下聊天，文化就成了街坊每天会遇到的事。'],
 ['可移动设施与空间复用','泥韵：同一块空地，早晨摆棋桌，下午留给孩子。你的建议提醒我把收纳和推行的路线也画出来。']
];
const savedCompetition = readCampusSave('campus-competition-v1');
const competitionState = {
 viewed: savedCompetition.viewed === true || savedCompetition.done === true,
 done: savedCompetition.done === true,
 choice: communityChoices.some(([choice])=>choice===savedCompetition.choice)?savedCompetition.choice:''
};
let competitionNpc;
function saveCompetition(){writeCampusSave('campus-competition-v1', competitionState);}
let competitionTalk=showCommunityBrief;
function showCommunityBrief(allowHandover=true){
 const prompts=['从看护座位能看见孩子跑到哪儿吗？','从楼门到活动场，孩子会在哪里遇到车？','彩塑旁边哪里能让邻居停下来聊天？'];
 const focus=workDefs[1].choices.indexOf(workNotes[1]);
 const question=focus<0?'':('<p>你在改造方案里记下了“'+workNotes[1]+'”。'+prompts[focus]+'</p>');
 const savedChoice=communityChoices.find(([name])=>name===competitionState.choice);
 const inPerson=allowHandover!==false&&atQuestPoint(competitionNpc,3.1);
 const reply=savedChoice?'<p>'+savedChoice[1]+'</p><div class="choice">我的议题 · '+savedChoice[0]+'</div>':'';
 voiceClip=null;
 show('<small>艺术街区 / 泥韵新邻</small><h2>社区策展人 · 泥韵</h2>'+question+
  (competitionState.done?reply+'<p>邀请函已收录「泥韵新邻」支线徽章。</p>':'<p>'+communityTask()+'</p>')+
  '<div class="actions"><button id="competitionView">查看比赛展板与短片</button></div>');
 $('#competitionView').onclick=competitionView;
 const actions=content.querySelector('.actions');
 if(!competitionState.done&&!inPerson){
  questButton(actions,'在地图上追踪泥韵',()=>followCampusLine('community'));
 }
 if(inPerson&&competitionState.viewed&&!competitionState.done){
  for(const [choice] of communityChoices){
   const b=questButton(actions,choice,()=>{
    if(competitionState.done||!atQuestPoint(competitionNpc,3.1))return;
    competitionState.done=true;competitionState.choice=choice;saveCompetition();
    if(storyMemory.follow==='community')selectQuestLine(storyMemory.caption?'exhibition':'portfolio');
    showCommunityBrief();toast('邀请函已收录 · '+choice);
   });b.dataset.compChoice='';
  }
 }
}
function competitionView(){competitionState.viewed=true;saveCompetition();voiceClip=null;show('<small>比赛作品 / 社区微更新</small><h2>泥韵新邻 · 金水畔比赛展板</h2><p>围绕天津文化下的社区微更新，展示入口、共享客厅、儿童空间、连廊、文化广场及可移动设施。以下为用户提供的比赛展板与配音短片。</p><button id="competitionReturn">返回策展任务</button><div class="gallery">'+[1,2].map(i=>'<figure><button type="button" data-campus-image="competition-board-'+i+'.webp"><img loading="lazy" src="competition-board-'+i+'.webp" alt="金水畔比赛展板 '+i+'"></button><figcaption>展板 '+i+' · 点击查看大图</figcaption></figure>').join('')+'</div><h3>泥韵新邻 · 配音短片</h3><video controls playsinline preload="none" src="competition-story.mp4" style="width:100%"></video>');$('#competitionReturn').onclick=competitionTalk;}
const compStreet=makeStreet;makeStreet=async function(){await compStreet();buildOpeningStand();competitionNpc={name:'社区策展人 · 泥韵',short:'泥韵新邻 · 比赛任务',role:'district-competition',x:-20,z:31,color:0xb79270};npcs.push(competitionNpc);};
const compPopulate=populate;populate=async function(){await compPopulate();competitionNpc.x=-20;competitionNpc.z=31;competitionNpc.mesh.position.set(-20,groundAt(-20,31),31);};
const compTalk=talk;talk=function(n){if(n===competitionNpc)return competitionTalk();return compTalk(n);};
const compDirectory=showDirectory;showDirectory=function(){compDirectory();const b=document.createElement('button');b.className='card';b.innerHTML='<img loading="lazy" decoding="async" src="assets/works/ring-community.webp" alt=""><div><strong>泥韵新邻 · 金水畔比赛展板</strong><span>社区策展支线</span></div>';b.onclick=competitionView;content.querySelector('.list')?.append(b);};
const compQuests=showQuests;showQuests=function(){compQuests();const b=document.createElement('button');b.textContent=(competitionState.done?'✓':'◇')+' 支线：泥韵新邻 · 社区策展人（艺术街区 -20，31）';b.onclick=()=>competitionTalk(false);content.append(b);};
init();
