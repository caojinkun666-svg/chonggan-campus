(()=>{'use strict';let timer=null,overlay=null,stopDream=null;const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const mouseHover=matchMedia('(any-hover: hover)');
function animateDream(root){if(motionPreference.matches)return ()=>{};const art=root.querySelector('.intro-art'),canvas=root.querySelector('.intro-dream'),ctx=canvas.getContext('2d');if(!ctx)return ()=>{};let w=innerWidth,h=innerHeight,frame=0,last=0,px=0,py=0,tx=0,ty=0;const petalSprite=document.createElement('canvas');petalSprite.width=petalSprite.height=40;const pc=petalSprite.getContext('2d'),pg=pc.createLinearGradient(5,5,35,35);pg.addColorStop(0,'rgba(255,228,244,.9)');pg.addColorStop(1,'rgba(239,140,192,.7)');pc.fillStyle=pg;pc.beginPath();pc.moveTo(20,2);pc.bezierCurveTo(39,4,36,30,20,38);pc.bezierCurveTo(4,28,2,4,20,2);pc.fill();const petals=Array.from({length:26},(_,i)=>({x:(i*.61803398875)%1,y:(i*.381966)%1,size:5+i%8,speed:14+i%19,phase:i*2.3,spin:.3+i%5*.2}));function size(){w=innerWidth;h=innerHeight;const d=Math.min(1,1100/w,760/h);canvas.width=w*d;canvas.height=h*d;canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(d,0,0,d,0,0);}function point(e){if(e.pointerType!=='mouse'||!mouseHover.matches)return;tx=(e.clientX/w-.5)*2;ty=(e.clientY/h-.5)*2;}function leave(){tx=ty=0;}function render(ms){frame=requestAnimationFrame(render);if(ms-last<33||document.hidden)return;const dt=Math.min((ms-last)/1000,.06);last=ms;if(Math.abs(tx-px)+Math.abs(ty-py)>.001){px+=(tx-px)*.19;py+=(ty-py)*.19;art.style.translate=(px*16).toFixed(2)+'px '+(py*10).toFixed(2)+'px';}ctx.clearRect(0,0,w,h);const t=ms*.001;ctx.globalCompositeOperation='screen';for(let line=0;line<10;line++){ctx.beginPath();for(let k=0;k<=48;k++){const x=k/48*w,y=h*(.43+line*.012)+Math.sin(k*.0975+t*.3+line*.14)*h*.12+Math.sin(k*.165-t*.4)*h*.035+px*Math.sin(k*.105)*90+py*55; if(k===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.strokeStyle=line%3?'rgba(98,201,255,.12)':'rgba(167,167,255,.28)';ctx.lineWidth=line%3?.7:1.4;ctx.stroke();}ctx.globalCompositeOperation='source-over';for(const p of petals){p.y+=dt*p.speed/h;p.x+=dt*(Math.sin(t*.5+p.phase)*9+px*19+8)/w;if(p.y>1.12){p.y=-.08;p.x=(p.x+.37)%1;}ctx.save();ctx.translate(p.x*w+Math.sin(t+p.phase)*22,p.y*h);ctx.rotate(t*p.spin+p.phase);ctx.scale(.45+Math.abs(Math.sin(t*.7+p.phase))*.55,1);ctx.drawImage(petalSprite,-p.size,-p.size,p.size*2,p.size*2);ctx.restore();}}size();root.addEventListener('pointermove',point);root.addEventListener('pointerleave',leave);addEventListener('resize',size);frame=requestAnimationFrame(render);return()=>{cancelAnimationFrame(frame);art.style.translate='';ctx.clearRect(0,0,w,h);removeEventListener('resize',size);root.removeEventListener('pointermove',point);root.removeEventListener('pointerleave',leave);};}
const screenRoot = document.documentElement;
let fullscreenBusy = false;
let lastFullscreenExit = -Infinity;



function fullscreenActive() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function refreshFullscreen() {
  const active = fullscreenActive();
  const label = active ? '退出全屏' : '进入全屏';
  for (const control of document.querySelectorAll('[data-campus-fullscreen]')) {
    if (control.tagName === 'INPUT') control.value = label;
    else control.textContent = label;
    control.setAttribute('aria-pressed', String(active));
  }
}

function fullscreenNotice(message) {
  if (overlay) {
    overlay.querySelector('.intro-fullscreen-note').textContent = message;

  } else if (typeof toast === 'function') {
    toast(message);
  }
}

async function toggleFullscreen() {
  if (fullscreenBusy) return;
  const active = fullscreenActive();
  const receiver = active ? document : screenRoot;
  const method = active ? document.exitFullscreen || document.webkitExitFullscreen :
    screenRoot.requestFullscreen || screenRoot.webkitRequestFullscreen;
  if (!method || (!active && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled) === false)) {
    fullscreenNotice('当前浏览器窗口不支持全屏，可继续浏览，或在独立浏览器中打开。');
    return;
  }
  fullscreenBusy = true;
  if (overlay) overlay.querySelector('.intro-fullscreen-note').textContent = '';
  try {
    await method.call(receiver);
  } catch {
    fullscreenNotice('浏览器未能切换全屏，可继续浏览或再试一次。');
  } finally {
    fullscreenBusy = false;
    refreshFullscreen();
  }
}

for (const name of ['fullscreenchange', 'webkitfullscreenchange']) {
  document.addEventListener(name, () => {
    if (!fullscreenActive()) lastFullscreenExit = performance.now();
    refreshFullscreen();
  });
}
for (const name of ['fullscreenerror', 'webkitfullscreenerror']) {
  document.addEventListener(name, () => fullscreenNotice('浏览器未能切换全屏，可继续浏览或再试一次。'));
}

function isReady() {
  try { return typeof ready !== 'undefined' && ready; }
  catch { return false; }
}

let phase = 'play', played = false, chosen = 'explorer';
let enterWhenReady=false;
let storyElapsed = 0, storyClock = null, chapter = -1;
const read = (key, fallback) => { try { return localStorage.getItem(key) || fallback; } catch { return fallback; } };
const save = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
const limitSensitivity = value => Math.min(1.65, Math.max(.5, Number(value) || 1));
let sensitivity = limitSensitivity(read('campus-look-speed',1));
let activeAvatar = read('campus-play-avatar','explorer') === 'mentor' ? 'mentor' : 'explorer';

const roles = [
  ['explorer','青年创作者','深色夹克 · 徒步寻访','campus-portrait-explorer.webp'],
  ['mentor','驻校艺术家','深蓝上衣 · 校园漫游','campus-portrait-mentor-v29.webp']
];
const chapters = [
  ['南苑 · 校门','今天是创作节开幕日。入口处的邀请函上，留着一行空白的署名。'],
  ['运动场 · 场边','球场上传来第一声运球。小屿捎来口信：“先来广场拿邀请函。美术馆有张展签，想请你看看。”'],
  ['创作节 · 邀请','跟随金色标记找到创作节向导。靠近后按 E，或点屏幕上的交谈按钮，领取邀请。']
];
const button = (id, label, primary = false) => '<button type="button" data-menu="'+id+'" class="menu-action'+(primary?' primary':'')+'">'+label+'</button>';
function storyTime() {
  return Math.min(12, storyElapsed + (storyClock === null ? 0 : (performance.now()-storyClock)/1000));
}
function note(text) {
  const message = overlay?.querySelector('.menu-notice');
  if (message) message.textContent = text;
}
function changePhase(next) {
  if (!overlay) return;
  const returningFromLibrary = phase === 'library';
  if (returningFromLibrary) releaseLibraryVideo();
  if (stopDream) {stopDream();stopDream=null;}
  phase = next;enterWhenReady=false;
  overlay.dataset.phase = phase;
  overlay.classList.toggle('story-live', phase === 'story' && isReady() && !!window.campusIntroCameraReady);
  document.body.classList.toggle('campus-story-live',overlay.classList.contains('story-live'));
  const content = overlay.querySelector('.menu-content');
  const book = '<p class="menu-series">南苑 / 创作节之约</p>';
  const back = button('back','返回主界面');
  if (phase === 'home') {
    content.innerHTML = book+'<h1>重感校园</h1><p class="menu-sub">从真实出发，抵达另一种感知。</p><div class="menu-nav">'+
      (played ? button('resume','继续探索',true)+button('start','选择人物') : button('start','开始游戏',true))+
      button('settings','设置')+button('exit','退出游戏')+button('library','个人知识库展示')+'</div>';
    stopDream = animateDream(overlay);
  } else if (phase === 'character') {
    chosen=activeAvatar;
    content.innerHTML=book+'<h1>选择人物</h1><div class="menu-roles" role="group" aria-label="可选人物">'+roles.map(([id,name,desc,portrait])=>
      '<button type="button" class="menu-role" data-avatar="'+id+'" aria-pressed="false"><img alt="" src="'+portrait+'"><span><b>'+name+'</b><small>'+desc+'</small></span></button>').join('')+
      '</div><p class="menu-notice" role="status"></p><div class="menu-nav">'+button('story','开启序章',true)+back+'</div>';
    syncRoles();
  } else if (phase === 'library') {
    content.innerHTML='<section class="library-screen" aria-labelledby="library-title"><h2 id="library-title">个人知识库展示</h2>'+
      '<video controls playsinline preload="metadata" aria-labelledby="library-title" src="campus-knowledge-v32.mp4"></video>'+
      '<p class="menu-notice" role="status"></p>'+back+'</section>';
    const video=content.querySelector('video');
    video.addEventListener('error',()=>note('视频加载失败，请检查网络后重新打开展示。'),{once:true});
    video.play().catch(()=>{}); // Native controls remain available when autoplay is restricted.
  } else if (phase === 'settings') {
    const volume=Number(document.querySelector('#musicVolume')?.value ?? 32);
    content.innerHTML=book+'<h1>设置</h1><div class="menu-settings">'+
      '<label>镜头灵敏度 <output id="menuLookLevel">'+sensitivity.toFixed(2)+'×</output><input data-option="look" type="range" min=".5" max="1.65" step=".05" value="'+sensitivity+'"></label>'+
      '<label>音乐与音效音量 <output id="menuVolumeLevel">'+volume+'%</output><input data-option="volume" type="range" min="0" max="100" value="'+volume+'"></label>'+
      '</div><div class="menu-nav">'+back+'</div>';
  } else if (phase === 'story') {
    storyElapsed=0;storyClock=document.hidden?null:performance.now();chapter=-1;
    content.innerHTML='<div class="story-caption" aria-live="polite" aria-atomic="true"><p class="menu-series"></p><h2></h2></div><div class="story-foot"><div class="story-bars" aria-hidden="true"><i></i><i></i><i></i></div>'+button('enter','跳过剧情，进入校园',true)+'</div>';
  } else {
    content.innerHTML=book+'<h1>已退出校园</h1><div class="menu-nav">'+button('back','返回主界面',true)+'</div>';
  }
  sync();
  const focus=returningFromLibrary && next==='home' ? content.querySelector('[data-menu="library"]') :
    content.querySelector('[data-avatar][aria-pressed="true"], button, input');
  focus?.focus({preventScroll:true});
}
function syncRoles() {
  if (!overlay || phase!=='character') return;
  for (const card of overlay.querySelectorAll('[data-avatar]')) {
    card.disabled = isReady() && window.campusAvatarAvailable?.(card.dataset.avatar) === false;
    if (card.disabled && chosen===card.dataset.avatar) chosen='explorer';
  }
  for (const card of overlay.querySelectorAll('[data-avatar]')) card.setAttribute('aria-pressed',String(chosen===card.dataset.avatar));

}
function sync() {
  if (!overlay) return;
  const state=window.campusLoadState;
  const readyNow=isReady();
  const status=overlay.querySelector('.menu-load');
  status.hidden = readyNow || phase==='exit' || phase==='story' || phase==='library';
  if (!status.hidden) {
    const text=state?.stage || '正在准备校园';
    if(status.firstChild.textContent!==text) status.firstChild.textContent=text;
    status.querySelector('progress').value=Number(state?.progress)||0;
  }
  if (phase==='character') syncRoles();
  if (phase!=='story') return;
  const live=readyNow && !!window.campusIntroCameraReady;
  overlay.classList.toggle('story-live',live);document.body.classList.toggle('campus-story-live',live);
  if(enterWhenReady){
    if(readyNow)enter(null);
    return;
  }
  const seconds=storyTime(), at=Math.min(2,Math.floor(seconds/4));
  const bars=overlay.querySelectorAll('.story-bars i');
  bars.forEach((bar,i)=>bar.style.setProperty('--progress',Math.min(1,Math.max(0,seconds/4-i))));
  if (chapter!==at) {
    chapter=at;
    const caption=overlay.querySelector('.story-caption');
    caption.querySelector('p').textContent=chapters[at][0];
    let line=chapters[at][1];
    if (at===2) {
      const quest=document.querySelector('#questTitle')?.textContent.trim(), task=document.querySelector('#questText')?.textContent.trim();
      if (quest && quest!=='创作节之约' && task) line='你的手册停在《'+quest+'》。'+task;
    }
    caption.querySelector('h2').textContent=line;
    if (!motionPreference.matches) caption.animate?.([{opacity:.85,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:260});
  }
  if (seconds>=12) overlay.querySelector('[data-menu="enter"]').textContent='进入校园';
}
function releaseLibraryVideo() {
  const video=overlay?.querySelector('.library-screen video');
  if (!video) return;
  video.pause();
  video.removeAttribute('src');
  video.load();
}
function closeIntro() {
  if (!overlay) return;
  if (phase==='library') releaseLibraryVideo();
  clearInterval(timer);stopDream?.();stopDream=null;
  overlay.remove();overlay=null;
  phase='play';storyClock=null;storyElapsed=0;
  document.body.classList.remove('campus-menu-active','campus-story-live');
}
function enter(event) {
  if(!isReady()){
    if(phase==='story'){
      enterWhenReady=true;
      const button=overlay.querySelector('[data-menu=enter]');
      button.textContent='广场准备中 · 就绪后自动进入';button.disabled=true;
    }
    return;
  }
  if(phase==='story'){
    if(!window.campusAvatarAvailable(chosen))chosen='explorer';
    if(!window.applyCampusAvatar(chosen)){changePhase('character');note('请先停稳下车或起身，再切换人物。');return;}
    activeAvatar=chosen;save('campus-play-avatar',chosen);
  }
  played=true; closeIntro();
  const music=window.islandMusic;
  if (music?.getState().enabled && music.audio.paused) music.audio.play().catch(()=>{});
  if (typeof driving!=='undefined' && driving) startEngine();
  document.querySelector('#world')?.focus({preventScroll:true});
  // Pointer Lock must be requested in the entry button's trusted activation.
  if (event && event.key!=='Escape' && (event.pointerType==='mouse' || (!event.pointerType && matchMedia('(any-pointer:fine)').matches))) window.requestCampusLook?.();
}
function menuClick(event) {
  const avatar=event.target.closest('[data-avatar]');
  if (avatar && !avatar.disabled) {chosen=avatar.dataset.avatar;syncRoles();return;}
  const action=event.target.closest('[data-menu]')?.dataset.menu;
  switch(action) {
    case 'start': changePhase('character');break;
    case 'story':
      changePhase('story');break;
    case 'resume': case 'enter': enter(event);break;
    case 'settings':changePhase('settings');break;
    case 'library':changePhase('library');break;
    case 'exit':
      changePhase('exit');
      window.islandMusic?.audio?.pause();
      if (fullscreenActive()) toggleFullscreen();
      break;
    case 'back':changePhase('home');break;
  }
}
function openIntro() {
  if (overlay) return;
  if (isReady()) {
    window.releaseCampusLook?.();
    if (typeof setToolsOpen==='function') setToolsOpen(false);
    if (typeof keys!=='undefined') keys={};
    if (typeof stopEngine==='function') stopEngine();
  }
  document.body.classList.add('campus-menu-active');
  overlay=document.createElement('section');overlay.id='campusIntro';
  overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','重感校园主界面');
  overlay.innerHTML='<div class="intro-art" aria-hidden="true"></div><canvas class="intro-dream" aria-hidden="true"></canvas><div class="intro-shade"></div>'+
    '<div class="intro-credit">TIANJIN <i></i> DIGITAL SENSIBILITY</div><div class="intro-display"><button type="button" class="intro-fullscreen" data-campus-fullscreen></button><div role="status" class="intro-fullscreen-note"></div></div>'+
    '<div class="menu-content"></div><div class="menu-load" role="status"><span>正在准备校园</span><progress max="1" value="0"></progress></div>';
  document.body.append(overlay);overlay.onclick=menuClick;
  overlay.querySelector('[data-campus-fullscreen]').onclick=toggleFullscreen;refreshFullscreen();
  overlay.oninput=e=>{
    if (e.target.dataset.option==='look'){
      sensitivity=limitSensitivity(e.target.value);save('campus-look-speed',sensitivity);
      overlay.querySelector('#menuLookLevel').textContent=sensitivity.toFixed(2)+'×';
    } else if(e.target.dataset.option==='volume'){
      const range=document.querySelector('#musicVolume');
      if (range) {range.value=e.target.value;range.dispatchEvent(new Event('input',{bubbles:true}));}
      overlay.querySelector('#menuVolumeLevel').textContent=e.target.value+'%';
    }
  };
  changePhase('home');timer=setInterval(sync,150);
}
document.addEventListener('visibilitychange',()=>{
  if (phase!=='story')return;
  if (document.hidden && storyClock!==null) {storyElapsed=storyTime();storyClock=null;}
  if (!document.hidden && storyClock===null) storyClock=performance.now();
});
addEventListener('keydown',event=>{
  if(!overlay || document.querySelector('dialog[open]'))return;
  if(event.key==='Escape'){
    event.stopImmediatePropagation();event.preventDefault();
    if(fullscreenActive()){toggleFullscreen();return;}
    if(performance.now()-lastFullscreenExit<250)return;
    if(phase!=='home')changePhase('home');
    else if(played) enter(event);
    return;
  }
  if(event.key==='Tab'){
    const controls=Array.from(overlay.querySelectorAll('button:enabled,input:enabled,video[controls]')).filter(el=>el.getClientRects().length);
    const first=controls[0],last=controls[controls.length-1];
    if(event.shiftKey && (document.activeElement===first || !overlay.contains(document.activeElement))){last?.focus();event.preventDefault();}
    else if(!event.shiftKey && (document.activeElement===last || !overlay.contains(document.activeElement))){first?.focus();event.preventDefault();}
  }
  // Keep native keyboard button/range behavior, isolate all world hotkeys.
  event.stopImmediatePropagation();
},true);
function motionChange(){
  if(!overlay||phase!=='home')return;
  stopDream?.();stopDream=animateDream(overlay);
}
if(motionPreference.addEventListener)motionPreference.addEventListener('change',motionChange);
else motionPreference.addListener?.(motionChange);
function installMenuControls() {
  const bar=document.querySelector('#toolbar'); if(!bar)return;
  const fullscreen=document.createElement('button');
  fullscreen.type='button';fullscreen.dataset.campusFullscreen='';fullscreen.onclick=toggleFullscreen;
  const home=document.createElement('button');
  home.id='campusMainMenu';home.type='button';home.textContent='主菜单';home.onclick=openIntro;
  bar.append(fullscreen,home);refreshFullscreen();
}
window.campusIntro={open:openIntro,close:closeIntro,storyTime,getAvatar:()=>activeAvatar,
  get active(){return !!overlay;},get phase(){return phase;},get lookSensitivity(){return sensitivity;}};
window.addEventListener('campus:stage',()=>{if(isReady()&&phase==='story'&&enterWhenReady)sync();});
openIntro();
if(document.readyState==='loading')addEventListener('DOMContentLoaded',installMenuControls,{once:true});
else installMenuControls();
})();
