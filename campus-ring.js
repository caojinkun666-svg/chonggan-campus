'use strict';
(() => {
 const openMediaWork = showWork;
 const catalog = showDirectory;
 const wrap = (n, count) => ((n % count) + count) % count;
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const hoverInput = matchMedia('(any-hover: hover)');
 let closeGallery = null;

 function workPages(index) {
  const work = workDefs[index];
  const entry = Object.entries(projectArchive).find(([, archive]) => archive.work === index);
  const archive = entry?.[1];
  const count = archive ? archive.count : work.range[1] - work.range[0] + 1;
  const pages = Array.from({length:count}, (_, i) => {
   const n = i + 1;
   const file = String(work.range[0] + i).padStart(2, '0');
   return {title:archive?.titles[i] || work.short + ' · 展板 ' + n,
    image:entry ? projectImage(entry[0], n) : 'assets/works/page-' + file + '.webp'};
  });
  if (index===1) pages[0].title='织忆·睦隅 · 社区微更新';
  if (index===2) pages[0].title='蓝海公园室外标识家具方案';
  return {title:work.title, pages, finish:[0,5,7].includes(index)?'museum':'prism', chapters:archive?.chapters || [], credit:archive?.credit,
   description:archive?.description || work.question, subtitle:archive?.subtitle || '作品展板',
   ratio:archive ? 16/9 : 1500/1061, track:() => track(index)};
 }
 function competitionPages() {
  return {title:'泥韵新邻 · 金水畔比赛展板', subtitle:'比赛展板', finish:'museum', ratio:2400/3598, chapters:[],
   description:'天津社区微更新设计，以泥人张文化串联共享客厅、儿童空间和邻里广场。',
   pages:[1,2].map(n => ({title:'泥韵新邻 · 展板 ' + n, image:'competition-board-' + n + '.webp'})),
   film:'competition-story.mp4'};
 }
 const pagodaWork = {
  title:'塔匠墨斗', subtitle:'应县木塔古建 · 数字 IP 与 AIGC 设计', finish:'museum',
  description:'从应县木塔的塔檐、斗栱、榫卯和传统木工工具中提取造型，塑造数字角色“塔匠墨斗”。三张展板依次呈现角色的设计依据、动作与文创应用，以及山水、赛博、冰雪和海底四个场景的故事与交互。',
  ratio:3508/4961, chapters:[],
  pages:['文化溯源与数字 IP 形象','角色动作与文创衍生','四境故事与交互设计'].map((title,i)=>{
   const page=String(i+1).padStart(2,'0');
   return {title, image:'pagoda-board-'+page+'.webp', detail:'pagoda-detail-'+page+'.webp'};
  })
 };
 function openPages(work, parent, start = 0, resume = !reduced.matches) {
  closeGallery?.();
  stopEmbeddedMedia();
  stopVoice();
  keys = {}; moving = false;
  if (driving) {driving.speed = 0; stopEngine();}
  const root = document.createElement('section');
  root.className = 'ring-gallery';
  root.dataset.finish = work.finish;
  root.setAttribute('aria-label', work.title + ' · 环幕展览');
  root.innerHTML = `<div class="ring-head"><button type="button" data-parent></button><span data-work-title></span>
   <details class="ring-info"><summary>作品信息</summary><div><p data-description></p><p data-credit></p></div></details></div>
   <div class="ring-stage"><div class="ring-space"><div class="ring-rig"></div></div></div>
   <div class="ring-caption"><div class="ring-meta"><span data-count></span><i></i><span data-category></span></div><h2 data-title></h2></div>
   <div class="ring-tools"><div class="ring-transport"><button type="button" data-prev aria-label="上一页">←</button>
   <button type="button" data-play></button><button type="button" data-next aria-label="下一页">→</button></div>
   <label class="ring-picker">跳页 <select data-page-picker aria-label="选择作品原稿页"></select></label>
   <button type="button" class="ring-open" data-open>查看大图</button></div>`;
  const find = selector => root.querySelector(selector);
  const stage = find('.ring-stage'), rig = find('.ring-rig'), picker = find('[data-page-picker]');
  const play = find('[data-play]'), info = find('.ring-info'), open = find('[data-open]');
  const pages = work.pages, length = pages.length;
  const cards = new Map();
  let cursor = start, playing = resume, timer = 0, touch = null;
  let hoverTimer = 0, hoverCard = null, latchedSide = 0;
  let captionAnimation;
  const currentIndex = () => wrap(cursor, length);
  let lastReported = null;
  function reportVisiblePage() {
   if (!work.onPage || lastReported===cursor || !root.isConnected || !panel.open || document.hidden) return;
   const img=cards.get(cursor)?.firstElementChild;
   if (img?.complete && img.naturalWidth>0) {
    lastReported=cursor;
    work.onPage(currentIndex());
   }
  }
  const observer = new MutationObserver(() => {if (!root.isConnected) cleanup();});
  function leave(next) {cleanup(); next();}
  find('[data-parent]').textContent = parent.label;
  find('[data-parent]').onclick = () => leave(parent.open);
  find('[data-work-title]').textContent = work.title;
  find('[data-description]').textContent = work.description;
  if (work.credit) find('[data-credit]').textContent = work.credit;
  else find('[data-credit]').remove();
  if (work.track) {
   const trackButton = document.createElement('button');
   trackButton.type = 'button'; trackButton.textContent = '在地图上追踪';
   trackButton.onclick = () => leave(work.track);
   info.querySelector('div').append(trackButton);
  }
  if (work.switchMode) {
   const mode = document.createElement('button');
   mode.type = 'button'; mode.dataset.galleryMode = ''; mode.textContent = work.modeLabel;
   mode.onclick = () => leave(() => work.switchMode(currentIndex()));
   find('.ring-meta').append(mode);
  }
  if (work.restartTour) {
   const restart=document.createElement('button');
   restart.type='button'; restart.dataset.restartTour='';restart.textContent='从三页导览开始';
   restart.onclick=()=>leave(work.restartTour); find('.ring-meta').append(restart);
  }
  if (work.film) {
   const film = document.createElement('button');
   film.type = 'button'; film.dataset.competitionFilm = ''; film.textContent = '观看配音短片';
   film.onclick = () => {
    const page = currentIndex();
    leave(() => {
     show('<h2>泥韵新邻 · 配音短片</h2><video controls playsinline preload="metadata" style="width:100%"></video><div class="actions"><button data-back-to-pages>返回展板</button></div>');
     content.querySelector('video').src = work.film;
     content.querySelector('[data-back-to-pages]').onclick = () => openPages(work, parent, page, false);
    });
   };
   find('.ring-meta').append(film);
  }
  let section = picker;
  pages.forEach((page, i) => {
   const chapter = work.chapters.find(([, first]) => first === i + 1);
   if (chapter) {
    section = document.createElement('optgroup'); section.label = chapter[0]; picker.append(section);
   }
   section.append(new Option('第 ' + (page.originalPage || i + 1) + ' 页 · ' + page.title, String(i + 1)));
  });
  panel.classList.add('ring-mode');
  content.replaceChildren(root);
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;

  function layout() {
   const w = stage.clientWidth, h = stage.clientHeight;
   if (!w || !h) return;
   const img = cards.get(cursor)?.firstElementChild;
   const ratio = img?.naturalWidth ? img.naturalWidth / img.naturalHeight : work.ratio;
   const width = Math.min(w * (w < 680 ? .78 : .58), h * .9 * ratio);
   root.style.setProperty('--ring-w', width + 'px');
   root.style.setProperty('--ring-h', width / ratio + 'px');
   root.style.setProperty('--ring-r', width / (2 * Math.tan(Math.PI / 8) * .94) + 'px');
  }
  function updateTimer() {
   clearTimeout(timer);
   if (closeGallery !== cleanup) return;
   reportVisiblePage();
   play.textContent = playing ? '暂停' : '播放';
   play.setAttribute('aria-label', playing ? '暂停自动播放' : '自动播放各页');
   if (playing && !document.hidden && !info.open) timer = setTimeout(() => turn(1), 6000);
  }
  function draw() {
   cancelHover();
   const index = currentIndex(), page = pages[index];
   for (const [n, card] of cards) {
    if (Math.abs(cursor - n) > 2) {card.remove(); cards.delete(n);}
   }
   for (let n = cursor - 2; n <= cursor + 2; n++) {
    let card = cards.get(n);
    if (!card) {
     const i = wrap(n, length), item = pages[i];
     card = document.createElement('div'); card.className = 'ring-card'; card.dataset.position = n;
     const img = new Image();
     img.alt = work.title + ' · 第 ' + (item.originalPage || i + 1) + ' 页'; img.decoding = 'async'; img.draggable = false;
     img.onload = () => {if (n === cursor && root.isConnected) {layout();reportVisiblePage();}};
     img.src = item.image;
     const guideLight = document.createElement('span');
     guideLight.className = 'ring-guide-light'; guideLight.setAttribute('aria-hidden','true');
     card.append(img, guideLight); rig.append(card); cards.set(n, card);
    }
    const offset = cursor - n;
    card.setAttribute('aria-hidden', String(offset !== 0));
    // Keep a page ready beyond each side without projecting it through the camera.
    card.style.visibility = Math.abs(offset) > 1 ? 'hidden' : 'visible';
    const angle = Math.max(-62, Math.min(62, offset * 45));
    card.style.transform = 'perspective(var(--ring-r)) translateZ(var(--ring-r)) rotateY(' + angle + 'deg) translateZ(calc(0px - var(--ring-r)))';
   }
   const chapter = work.chapters.filter(([, first]) => first <= index + 1).pop();
   find('[data-count]').textContent = String(index + 1).padStart(2, '0') + ' / ' + String(length).padStart(2, '0');
   find('[data-category]').textContent = page.originalPage ? '三页导览 · 原稿第 '+page.originalPage+' 页' : chapter ? chapter[0] : work.subtitle;
   find('[data-title]').textContent = page.title;
   find('[data-title]').title = page.title;
   work.remember?.(index);
   picker.value = String(index + 1); open.dataset.source = page.detail || page.image;
   root.style.setProperty('--work-progress', String((index+1)/length));
   captionAnimation?.cancel();
   if (!reduced.matches && !document.hidden) captionAnimation = find('.ring-caption').animate?.(
    [{opacity:.55,transform:'translateY(5px)'}, {opacity:1,transform:'translateY(0)'}],
    {duration:280,easing:'ease-out'});
   layout(); updateTimer();
  }
  function turn(delta) {cursor += delta; draw();}
  function cancelHover() {
   clearTimeout(hoverTimer); hoverCard = null;
   delete stage.dataset.hover;
  }
  function stopTimer() {clearTimeout(timer); cancelHover();}
  function motionChanged() {if (reduced.matches) {captionAnimation?.cancel(); playing = false; updateTimer();}}
  function cleanup() {
   if (closeGallery !== cleanup) return;
   closeGallery = null; stopTimer(); captionAnimation?.cancel(); observer.disconnect();
   panel.classList.remove('ring-mode'); panel.removeEventListener('close', cleanup);
   window.removeEventListener('resize', layout); window.removeEventListener('pagehide', stopTimer);
   window.removeEventListener('pageshow', updateTimer); document.removeEventListener('visibilitychange', updateTimer);
   reduced.removeEventListener?.('change', motionChanged);
  }
  closeGallery = cleanup;
  find('[data-prev]').onclick = () => turn(-1); find('[data-next]').onclick = () => turn(1);
  play.onclick = () => {playing = !playing; updateTimer();};
  picker.onchange = () => {playing = false; turn(Number(picker.value) - 1 - currentIndex());};
  open.onclick = () => {
   playing = false; stopTimer(); updateTimer();
   campusWorkViewer.image(open.dataset.source, work.title+' · '+work.pages[currentIndex()].title, open);
  };
  info.ontoggle = updateTimer;
  root.onkeydown = e => {
   if (e.target === picker || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
   e.preventDefault(); e.stopPropagation(); turn(e.key === 'ArrowLeft' ? -1 : 1);
  };
  stage.onpointermove = e => {
   if (e.pointerType !== 'mouse' || e.buttons || touch || !hoverInput.matches) return;
   const bounds = stage.getBoundingClientRect();
   const x = e.clientX - bounds.left - bounds.width / 2;
   // Use the settled centre width so an animating card cannot re-arm a parked pointer.
   const side = Math.abs(x) > cards.get(cursor).offsetWidth / 2 ? Math.sign(x) : 0;
   if (latchedSide && side === latchedSide) return;
   latchedSide = 0;
   if (!side) {cancelHover(); return;}
   const card = e.target.closest('.ring-card');
   if (!card || Number(card.dataset.position) !== cursor + side) {cancelHover(); return;}
   if (card === hoverCard) return;
   cancelHover(); hoverCard = card; stage.dataset.hover = side < 0 ? 'prev' : 'next';
   hoverTimer = setTimeout(() => {
    if (document.hidden || !panel.open || info.open || !card.matches(':hover') || Number(card.dataset.position) !== cursor + side) {
     cancelHover(); return;
    }
    latchedSide = side; playing = false; turn(side);
   }, 420);
  };
  stage.onpointerleave = () => {latchedSide = 0; cancelHover();};
  stage.onpointerdown = e => {
   cancelHover();
   if (e.button !== 0 || touch) return;
   touch = {id:e.pointerId, x:e.clientX, y:e.clientY}; stage.setPointerCapture(e.pointerId);
  };
  stage.onpointerup = e => {
   if (touch?.id !== e.pointerId) return;
   const dx = e.clientX - touch.x, dy = e.clientY - touch.y; touch = null;
   if (Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy)) {turn(dx < 0 ? 1 : -1); return;}
   if (Math.abs(dx) + Math.abs(dy) > 20) return;
   const card = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ring-card');
   if (!card) return;
   const delta = Number(card.dataset.position) - cursor;
   if (delta) {if(e.pointerType === 'mouse') latchedSide = Math.sign(delta); turn(delta);}
   else open.click();
  };
  stage.onpointercancel = stage.onlostpointercapture = () => {touch = null;};
  observer.observe(content, {childList:true}); panel.addEventListener('close', cleanup);
  document.addEventListener('visibilitychange', updateTimer); window.addEventListener('pagehide', stopTimer);
  window.addEventListener('pageshow', updateTimer); window.addEventListener('resize', layout);
  reduced.addEventListener?.('change', motionChanged);
  draw(); play.focus({preventScroll:true});
 }

 const catalogParent = {label:'返回作品目录', open:() => showDirectory()};
 window.openPagodaExhibit=function({onPage,onBack,backLabel='返回档案员'}={}) {
  voiceClip=null;
  const parent=onBack ? {label:backLabel,open:onBack} : catalogParent;
  const track=onBack ? undefined : window.trackPagodaCommission;
  openPages({...pagodaWork,onPage,track},parent);
 };
 function fromCatalog() {return panel.open && !!content.querySelector('.list [data-work]');}
 function enterWork(i, fromList = fromCatalog()) {
  if (!workDefs[i].range) {
   const speaker = panel.open && content.querySelector('#teaGame, #screenFilm') && npcs[currentSpeaker];
   openMediaWork(i);
   const back = content.querySelector('#backNpc');
   if (fromList) {
    back.textContent = catalogParent.label; back.onclick = catalogParent.open;
   } else if (speaker) {
    back.onclick = () => talk(speaker);
   }
   return;
  }
  voiceClip = null; currentSpeaker = i + 1;
  if (!progress.opened.has(i)) {progress.opened.add(i); save();}
  const parent = fromList ? catalogParent : {label:'返回人物对话', open:() => talk(npcs[i + 1])};
  const full = workPages(i);
  const stops = {
   1:[[21,'整个小区只有一个入口，你会先给谁让路？'],[30,'从家门走到广场，哪里需要和车分开？'],[60,'坐在看护座位上，哪些地方还能看见孩子？']],
   2:[[6,'如果擦掉入口的名字，你还能从哪条线认出海浪？'],[18,'同一条曲线变成座椅，哪里适合倚靠？'],[32,'低头走路的人，怎样从地面读出方向？']]
  }[i];
  if (!stops) {openPages(full, parent);return;}
  if (i===1) full.description+=' 本展沿用提交文件名“金水畔花园老旧小区改造”，原稿封面题为“金水畔家园老旧小区微更新设计”。';
  const key='campus-reader-v1-'+i, bookmark=readCampusSave(key);
  const known=typeof bookmark.guided==='boolean'&&Number.isInteger(bookmark.page)&&bookmark.page>=1&&bookmark.page<=full.pages.length;
  const guidedIndex=stops.findIndex(([n])=>n===bookmark.page);
  let last='';
  function openTour(guided, start) {
   const pages = guided ? stops.map(([number, question]) => ({...full.pages[number-1],originalPage:number,title:question})) : full.pages;
   const modeLabel = guided ? '查看完整 '+full.pages.length+' 页' : '返回三页导览';
   openPages({...full, pages, chapters:guided?[]:full.chapters, modeLabel,
    restartTour:()=>openTour(true,0),
    remember:index=>{
     const page=guided?stops[index][0]:index+1, current=guided+'/'+page;
     if(current!==last){last=current;writeCampusSave(key,{guided,page});}
    }, switchMode:index=>{
    const next = guided ? stops[index][0]-1 : stops.reduce((best,[n],j)=>Math.abs(n-index-1)<Math.abs(stops[best][0]-index-1)?j:best,0);
    openTour(!guided,next);
   }},parent,start,false);
  }
  if(known&&(!bookmark.guided||guidedIndex>=0)){
   openTour(bookmark.guided,bookmark.guided?guidedIndex:bookmark.page-1);
   toast('继续看原稿第 '+bookmark.page+' 页');
  }else openTour(true,0);
 }
 showWork = i => enterWork(i);
 competitionView = function() {
  const parent = fromCatalog() ? catalogParent : {label:'返回策展任务', open:competitionTalk};
  voiceClip = null;
  openPages({...competitionPages(),onPage:()=>{
   if(!competitionState.viewed){competitionState.viewed=true;saveCompetition();}
  }}, parent);
 };
 showDirectory = function() {
  closeGallery?.(); catalog();
  const card=document.createElement('button');
  card.type='button';card.className='card';card.dataset.exhibit='pagoda';
  card.innerHTML='<img loading="lazy" decoding="async" src="pagoda-cover.webp" alt=""><div><strong>塔匠墨斗</strong><span>应县木塔古建 · 数字 IP 与 AIGC 设计</span></div>';
  card.onclick=()=>openPagodaExhibit();
  content.querySelector('.list').append(card);
 };
 $('#overview').textContent = '作品目录'; $('#overview').onclick = showDirectory;
 const query = new URLSearchParams(location.search);
 if (query.get('view') === 'gallery') {
  window.campusIntro?.close();
  const index = Number(query.get('work')) - 1;
  if (query.get('work')==='pagoda') openPagodaExhibit();
  else if (Number.isInteger(index) && workDefs[index]?.range) enterWork(index, true);
  else showDirectory();
 }
})();
