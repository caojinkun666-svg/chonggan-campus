'use strict';
// A street-facing display can be reached from the promenade or the south curb of Tianwei Road.
let openingStand, openingDisplay;
function atQuestPoint(point,range=2.05){
 if(!point||!ready||driving||sitting||liftJourney||heroActor?.ragdoll)return false;
 return Math.abs(groundAt(playerPos.x,playerPos.z)-(point.floorY??point.mesh?.position.y??.2))<1.5 &&
  Math.hypot(playerPos.x-point.x,playerPos.z-point.z)<range;
}
function questButton(parent,text,fn){
 const button=document.createElement('button');button.type='button';button.textContent=text;
 button.onclick=fn;parent.append(button);return button;
}
function followCampusLine(line){
 selectQuestLine(line);if(panel.open)panel.close();
 const target=storyTarget();if(target)toast('已追踪 · '+(target.name||target.title||target.short));
}
function openingChoices(parent){
 const actions=document.createElement('div');actions.className='actions';parent.append(actions);
 if(storyMemory.delivery!=='delivered'){
  questButton(actions,storyMemory.delivery==='carrying'?'继续送展签去开幕':'送展签去开幕 · 去美术馆展墙取件',()=>followCampusLine('delivery'));
 }
 if(!competitionState.done)questButton(actions,'去找泥韵 · 看社区里的设计',()=>followCampusLine('community'));
 if(stormStory.step<5)questButton(actions,stormStory.step?'继续筹备开幕 · 追踪维修线索':'去找风铃 · 帮忙筹备开幕',()=>followCampusLine('storm'));
 if(!actions.childElementCount)questButton(actions,'浏览创作节作品',()=>showDirectory());
}
function drawOpeningStand(){
 if(!openingDisplay)return;
 const lit=storyMemory.delivery==='delivered', texture=openingDisplay.map, canvas=texture.image, g=canvas.getContext('2d');
 g.fillStyle=lit?'#153b42':'#26383e';g.fillRect(0,0,canvas.width,canvas.height);
 g.fillStyle=lit?'#ffce87':'#82979a';g.fillRect(28,30,6,194);
 g.font='24px sans-serif';g.fillText('南苑创作节　/　开幕展墙',55,65);
 g.fillStyle=lit?'#fff5dc':'#c3d0ce';g.font='46px serif';g.fillText(lit?'庭院来信':'等待庭院来信',55,134);
 g.font='28px serif';g.fillText(lit?storyMemory.caption:'从美术馆带来一份展签，在这里与街区分享。',55,198,895);
 texture.needsUpdate=true;openingDisplay.emissiveIntensity=lit?1:.08;
}
function buildOpeningStand(){
 const x=26,z=10.6;
 box(3.35,1.12,.18,materials.wood,x,1.58,z);
 for(const dx of [-1.22,1.22])box(.12,1.17,.16,materials.darkMetal,x+dx,.65,z);
 wallCollider(x,z,3.35,.20,'街区开幕展墙',.05,2.2);
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 openingDisplay=new THREE.MeshStandardMaterial({map:texture,emissive:0xffffff,emissiveMap:texture,roughness:.82});
 const face=plane(3.17,.90,openingDisplay,x,1.58,z-.101,0);face.rotation.y=Math.PI;drawOpeningStand();
 openingStand=addHotspot('开幕展墙 · 庭院来信',x,z-1.0,openingStandTalk);
}
function atOpeningCurb(){
 if(!driving||!openingStand)return false;
 const p=driving.mesh.position;
 return Math.abs(p.x-openingStand.x)<4.5&&p.z>=1&&p.z<=8.4;
}
function canHandOverLabel(){
 return driving?atOpeningCurb()&&Math.abs(driving.speed)<.15:atQuestPoint(openingStand);
}
function openingBroadcast(){
 voiceClip=null;
 show('<small>艺术街区 / 开幕广播</small><h2>庭院来信到了</h2><p>'+storyMemory.caption+'</p><div class="choice">你的结语已在开幕展墙点亮。可以重播广播，也可以继续逛创作节。</div>');
 openingChoices(content);
}
function openingStandTalk(){
 if(storyMemory.delivery==='delivered'){openingBroadcast();return;}
 voiceClip=null;
 if(storyMemory.delivery!=='carrying'){
  show('<small>艺术街区 / 开幕展墙</small><h2>等待庭院来信</h2><p>美术馆里有一张等人填写的庭院展签。把副本送来，开幕广播就能把你的结语读给街上的人听。</p>');
  questButton(content,storyMemory.caption?'去美术馆展墙取件':'追踪庭院展签',()=>followCampusLine(storyMemory.caption?'delivery':'exhibition'));return;
 }
 if(!canHandOverLabel())return;
 show('<small>艺术街区 / 送展签去开幕</small><h2>把你的展签交给街区</h2><p>将美术馆带来的庭院展签放上开幕展墙。你选的最后一句，会成为今天的开幕广播。</p>');
 questButton(content,'挂上展签，播放开幕广播',()=>{
  if(storyMemory.delivery!=='carrying'||!canHandOverLabel())return;
  storyMemory.delivery='delivered';selectQuestLine('exhibition');drawOpeningStand();openingBroadcast();
 });
}
function collectOpeningLabel(){
 if(!storyMemory.caption||storyMemory.delivery||!atQuestPoint(galleryLabelSpot))return;
 storyMemory.delivery='carrying';followCampusLine('delivery');
 toast('展签副本已收好 · 步行或驾车送往天纬路南侧的开幕展墙');
}
function communityTask(){
 return competitionState.viewed?'去艺术街区当面找泥韵，告诉她你最关注的社区议题。':'去艺术街区找泥韵，也可以先在手册里浏览《泥韵新邻》展板。';
}
