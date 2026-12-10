'use strict';

// A separate commission preserves the original portfolio badges and each existing story.
(() => {
 const key='campus-pagoda-commission-v1', saved=readCampusSave(key);
 const details=['层叠的塔檐','出挑的斗栱'];
 const notes=['让塔檐轮廓成为角色的剪影','用构件修复动作讲述木作技艺','让观众在四种场景中重新辨认木塔'];
 const steps=[
  '到艺术街区找社区策展人泥韵，领取木塔展签委托。',
  '走到街区步行廊的木塔展台，观察模型并记下一处构件。',
  '到校园西侧找档案管理员砚舟，一起翻阅《塔匠墨斗》的三张设计展板。',
  '回到艺术街区，把你的展签建议交给泥韵。'
 ];
 const pagoda={
  stage:savedStoryStep(saved.stage,4),
  tracked:saved.tracked===true,
  pages:new Set(savedWorkPages(saved.pages)),
  detail:details.includes(saved.detail)?saved.detail:details[0],
  note:notes.includes(saved.note)?saved.note:'',
  previous:['portfolio','exhibition','storm','delivery','community'].includes(saved.previous)?saved.previous:'portfolio'
 };
 if(pagoda.stage===4)pagoda.tracked=false;
 const people={}, spots={};
 function savedWorkPages(list){return Array.isArray(list)?list.filter(i=>Number.isInteger(i)&&i>=0&&i<3):[];}
 function persist(){writeCampusSave(key,{...pagoda,pages:[...pagoda.pages]});}
 function archivist(){return people.archive??(people.archive=npcs.find(n=>n.role==='campus-archive'));}
 function stand(){return spots.stand??(spots.stand=hotspots.find(h=>h.id==='pagoda-stand'));}
 function destination(){return pagoda.stage===1?stand():pagoda.stage===2?archivist():competitionNpc;}
 function nearby(site,range){
  if(!site||!ready||driving||sitting||liftJourney||heroActor?.ragdoll)return false;
  const floor=site.mesh?.position.y??site.floorY??.2;
  return Math.abs(groundAt(playerPos.x,playerPos.z)-floor)<1.6 && Math.hypot(playerPos.x-site.x,playerPos.z-site.z)<range;
 }
 function pageCount(){return pagoda.pages.size+' / 3';}
 function guide(){return steps[pagoda.stage]+(pagoda.stage===2?' 已观察 '+pageCount()+' 张。':'');}
 function addAction(parent,text,action,id){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.dataset.pagoda=id;
  b.onclick=action;parent.append(b);return b;
 }
 function dialogue(name,text) {
  voiceClip=null;
  show('<small>艺术街区委托 / 木塔的新展签</small><h2></h2><p></p><div class="actions" data-pagoda-actions></div>');
  content.querySelector('h2').textContent=name;
  content.querySelector('p').textContent=text;
  return content.querySelector('[data-pagoda-actions]');
 }
 function advance(stage,message){
  pagoda.stage=stage;
  selectQuestLine('pagoda');
  panel.close();toast(message);
 }

 const originalSelect=selectQuestLine;
 selectQuestLine=function(line){
  const selecting=line==='pagoda' && pagoda.stage<4;
  if(selecting || pagoda.tracked){
   if(selecting&&!pagoda.tracked)pagoda.previous=storyMemory.follow||(storyMemory.active?'exhibition':stormStory.accepted?'storm':'portfolio');
   pagoda.tracked=selecting;persist();
  }
  originalSelect(line);
 };
 const originalTarget=storyTarget;
 storyTarget=function(){return (pagoda.tracked&&destination())||originalTarget();};
 window.trackPagodaCommission=function(){
  if(pagoda.stage===4){showQuests();return;}
  selectQuestLine('pagoda');
  if(panel.open)panel.close();
  $('#mapbox').classList.add('expanded');
  if(destination())toast('已在地图追踪：'+destination().short);
 };
 const originalHud=updateQuest;
 updateQuest=function(){
  originalHud();
  if(!pagoda.tracked)return;
  $('#questTitle').textContent='木塔的新展签';$('#questText').textContent=guide();
  $('#chapter').textContent='街区策展 · '+(pagoda.stage+1)+' / 4';
 };
 const originalInteriors=updateInteriors;
 updateInteriors=function(dt){
  originalInteriors(dt);
  const curb=storyMemory.delivery==='carrying'&&atOpeningCurb();
  document.body.classList.toggle('at-opening-curb',curb);
  if(curb){
   const parked=Math.abs(driving.speed)<.15;
   $('#hint').textContent=parked?'已到达开幕展墙 · 可直接交付':'开幕展墙就在路边 · 请停稳交付';
   $('#interact').textContent=parked?'E · 交付展签':'停稳后交付展签';$('#interact').disabled=!parked;
  }
  const goal=pagoda.tracked&&destination();
  if(!goal)return;
  const text='◆ '+(goal.name||goal.title)+' · '+Math.round(Math.hypot(playerPos.x-goal.x,playerPos.z-goal.z))+' m';
  const distance=$('#distance');
  if(distance.textContent!==text)distance.textContent=text;
 };

 function curatorTalk(){
  const accepted=pagoda.stage>0,returning=pagoda.stage===3,done=pagoda.stage===4;
  const text=done?'泥韵：这句展签已经收进创作节档案了。你的建议是“'+pagoda.note+'”。':
   returning?'泥韵：你先在展台记下了“'+pagoda.detail+'”，也看过了三张展板。如果给这件作品添一句展签，你想让观众先注意什么？':
   accepted?'泥韵：你的木塔观察手记还在这里。'+guide():
   (competitionState.done?'泥韵：上次你帮我梳理了《泥韵新邻》的展签。':'泥韵：我正在为街区的作品写展签。')+
    '这回想请你看看《塔匠墨斗》。先去步行廊辨认木塔的构件，再找档案员砚舟，对照展板看看它怎样变成一个角色。';
  const actions=dialogue('社区策展人 · 泥韵',text);
  if(!accepted)addAction(actions,'领取木塔委托',()=>{
   if(pagoda.stage!==0||!nearby(competitionNpc,3.1))return;
   advance(1,'已领取木塔委托 · 去街区步行廊观察木塔');
  },'accept');
  else if(returning)for(const note of notes)addAction(actions,note,()=>{
   if(pagoda.stage!==3||!nearby(competitionNpc,3.1))return;
   pagoda.note=note;pagoda.stage=4;
   const next=pagoda.tracked?pagoda.previous:null;
   pagoda.tracked=false;persist();
   if(next)selectQuestLine(next);else updateQuest();
   panel.close();toast('已完成「木塔的新展签」· 获得塔匠观察徽章');
  },'finish');
  else if(!done)addAction(actions,'继续追踪木塔委托',()=>{selectQuestLine('pagoda');panel.close();},'track');
  addAction(actions,'谈谈《泥韵新邻》',originalCompetition,'community');
 }
 function archiveTalk(){
  const reading=pagoda.stage===2;
  const actions=dialogue('档案管理员 · 砚舟',reading?
   '砚舟：你记下了“'+pagoda.detail+'”。三张原稿依次讲述古建构件怎样成为角色、角色怎样行动，又怎样进入四种数字场景。翻阅后，带一句自己的观察回去。已查看 '+pageCount()+' 张。':
   '砚舟：三张展板都看过了。现在回艺术街区找泥韵，替《塔匠墨斗》选一句展签。');
  addAction(actions,reading?'对照三张原稿':'重温三张原稿',()=>{
   if(!nearby(archivist(),3.1))return;
   if(reading)selectQuestLine('pagoda');
   openPagodaExhibit({onBack:()=>nearby(archivist(),3.1)?archiveTalk():panel.close(),onPage:index=>{
    if(pagoda.stage!==2||!nearby(archivist(),3.1)||!Number.isInteger(index)||index<0||index>=3||pagoda.pages.has(index))return;
    pagoda.pages.add(index);
    if(pagoda.pages.size===3)pagoda.stage=3;
    persist();updateQuest();
   }});
  },'boards');
  if(!reading)addAction(actions,'返回街区找泥韵',()=>{selectQuestLine('pagoda');panel.close();},'return');
  addAction(actions,'询问校园展签档案',()=>originalTalk(archivist()),'other-story');
 }

 window.openPagodaStand=function(){
  const observing=pagoda.stage===1 && nearby(stand(),2.05);
  const actions=dialogue('应县木塔 · 构件观察',observing?
   '泥韵想听你的第一眼印象。绕着塔身看看，让目光从底层向上移动。你想带着哪处构件去对照设计原稿？':
   '展台陈列了应县木塔的数字模型。打开《塔匠墨斗》的三张原稿，可以对照塔身、角色的动作设计与四境叙事。');
  if(observing)for(const detail of details)addAction(actions,detail,()=>{
   if(pagoda.stage!==1||!nearby(stand(),2.05))return;
   pagoda.detail=detail;advance(2,'观察手记：'+detail+' · 去找档案管理员砚舟');
  },'observe');
  addAction(actions,'自由浏览《塔匠墨斗》',()=>openPagodaExhibit({onBack:window.openPagodaStand,backLabel:'返回木塔展台'}),'browse');
 };

 const originalCompetition=competitionTalk;
 competitionTalk=function(allowHandover=true){
  if(allowHandover!==false&&nearby(competitionNpc,3.1)&&pagoda.tracked&&(pagoda.stage===0||pagoda.stage===3)){curatorTalk();return;}
  originalCompetition(allowHandover);
  const actions=content.querySelector('.actions')||content;
  if(nearby(competitionNpc,3.1))addAction(actions,'木塔的新展签'+(pagoda.stage===4?' · 已完成':''),curatorTalk,'commission');
  else if(pagoda.stage<4)addAction(actions,'在地图上追踪木塔委托',()=>{selectQuestLine('pagoda');panel.close();},'track');
 };
 const originalTalk=talk;
 talk=function(n){
  if(n===archivist() && nearby(n,3.1) && pagoda.stage===2){
   if(pagoda.tracked){archiveTalk();return;}
   originalTalk(n);addAction(content,'查阅木塔设计档案',archiveTalk,'archive');return;
  }
  originalTalk(n);
 };
 const districtInteract=interact;
 interact=function(){
  if(!panel.open&&driving&&storyMemory.delivery==='carrying'&&atOpeningCurb()){
   if(canHandOverLabel())openingStandTalk();return;
  }
  districtInteract();
 };
 $('#interact').onclick=interact;
 const originalBook=showQuests;
 showQuests=function(){
  originalBook();
  const row=document.createElement('section');
  const title=document.createElement('h3'),desc=document.createElement('p');
  title.textContent='木塔的新展签 · '+(pagoda.stage===4?'已完成':pagoda.stage===0?'待领取':'已领取');
  desc.textContent=pagoda.stage===4?'塔匠观察徽章 · '+pagoda.note:guide();row.append(title,desc);
  if(pagoda.stage<4){
   if(pagoda.tracked){
    const action=content.querySelector('[data-quest-next]');
    if(action){action.textContent='在地图上查看木塔任务目标';action.onclick=()=>{panel.close();$('#mapbox').classList.add('expanded');};}
   }
   addAction(row,pagoda.tracked?'打开地图查看目标':'追踪木塔委托',window.trackPagodaCommission,'journal');
  }
  const current=content.querySelector('[data-current-quest]');
  const extra=document.createElement('details'), heading=document.createElement('summary');
  heading.textContent='其他委托与作品线索 · '+progress.done.size+' / '+workDefs.length+' 枚徽章';
  extra.append(heading,row);
  const voice=content.querySelector('.voice-controls');
  if(voice)current.append(voice);
  for(const item of Array.from(content.children))if(item!==current)extra.append(item);
  content.append(extra);
  const invitation=document.createElement('p');
  invitation.textContent=storyMemory.caption?'南苑创作节邀请函 · 已盖章「庭院观察者」':
   storyMemory.step===6?'南苑创作节邀请函 · 原展签已归档，可找安然补写手记':
   progress.invited?'南苑创作节邀请函 · 第一枚印记等你来盖':'南苑创作节邀请函 · 等待领取';
  current.prepend(invitation);
  if(storyMemory.caption){
   const note=document.createElement('p');
   note.textContent='我的庭院展签　'+storyMemory.observation+storyMemory.caption;current.append(note);
  }
  if(competitionState.done&&competitionState.choice){
   const community=document.createElement('p');community.textContent='泥韵新邻 · 我的议题　'+competitionState.choice;current.append(community);
  }
  if(storyMemory.delivery){
   const status=document.createElement('p');status.textContent=storyMemory.delivery==='delivered'?'开幕送件 · 展签已送达，街区展墙已点亮':'开幕送件 · 展签副本随身携带';current.append(status);
  }
  if(storyMemory.caption)openingChoices(storyMemory.active?current:extra);
  if(!current.querySelector('[data-quest-next]')){
   const action=document.createElement('button');action.type='button';action.dataset.questNext='';
   if(storyTarget()){
    action.textContent=storyMemory.active&&storyMemory.caption?'在地图上查看我的展墙':'在地图上查看任务目标';action.onclick=()=>{panel.close();$('#mapbox').classList.add('expanded');};
   }else{
    action.textContent='选择下一份委托';action.onclick=()=>{extra.open=true;heading.focus();};
   }
   current.insertBefore(action,voice);
  }
 };
 if(typeof ready!=='undefined'&&ready)updateQuest();
})();

