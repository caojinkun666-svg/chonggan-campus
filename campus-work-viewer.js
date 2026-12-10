'use strict';
const campusWorkViewer = (() => {
 let active = null;
 const exhibitFrames = new Set([
  'downloads.html?file=mahjong', 'downloads.html?file=drama', 'games/town/index.html?from=campus'
 ].map(path => new URL(path, location.href).href));
 function present(url, title, opener, isFrame) {
  if (!url || !panel.open) return;
  let src;
  try { src = new URL(url, location.href); } catch { return; }
  if (src.protocol !== location.protocol || src.origin !== location.origin || (isFrame && !exhibitFrames.has(src.href))) return;
  active?.close();
  const dialog = document.createElement('dialog');
  dialog.className = 'campus-detail';
  dialog.setAttribute('aria-label', title);
  dialog.innerHTML = '<header><button type="button" data-return>← 返回作品</button><strong></strong><button type="button" data-zoom aria-pressed="false">放大细看</button></header><div class="detail-body"></div>';
  const back = dialog.querySelector('[data-return]'), zoom = dialog.querySelector('[data-zoom]');
  dialog.querySelector('strong').textContent = title;
  const body = dialog.querySelector('.detail-body'), media = document.createElement(isFrame ? 'iframe' : 'img');
  if (isFrame) {
   zoom.remove();
   media.title = title; media.allow = 'autoplay; fullscreen'; media.allowFullscreen = true;
   media.addEventListener('load', () => {
    const doc = media.contentDocument;
    doc?.addEventListener('click', e => {
     if (!e.target.closest('#backCampus, a[href="index.html"]')) return;
     e.preventDefault(); e.stopImmediatePropagation(); dialog.close();
    }, true);
    doc?.addEventListener('keydown', e => {if(e.key === 'Escape' && !doc.fullscreenElement){e.preventDefault(); dialog.close();}});
   });
  } else {
   media.alt = title;
   function toggle() {
    const enlarged = body.classList.toggle('enlarged');
    zoom.textContent = enlarged ? '适应屏幕' : '放大细看';
    zoom.setAttribute('aria-pressed', String(enlarged));
   }
   zoom.onclick = toggle; media.onclick = toggle;
   media.onerror = () => {zoom.hidden = true; body.textContent = '这张展板未能加载，请返回作品后重试。';};
  }
  back.onclick = () => dialog.close();
  const parentClosed = e => {if(e.target===panel && dialog.open) dialog.close();};
  panel.addEventListener('close', parentClosed);
  dialog.addEventListener('keydown', e => {e.stopPropagation(); if(e.key==='Escape'){e.preventDefault();dialog.close();}});
  dialog.addEventListener('close', () => {
   panel.removeEventListener('close',parentClosed);
   dialog.remove();
   if (active === dialog) {active = null; if(panel.open && opener?.isConnected) opener.focus({preventScroll:true});}
  }, {once:true});
  content.querySelectorAll('video').forEach(v=>v.pause());
  stopVoice(); body.append(media); panel.append(dialog); active = dialog;
  dialog.showModal(); back.focus(); media.src = src.href;
 }
 content.addEventListener('click', e => {
  const b = e.target.closest('[data-campus-image], [data-campus-frame]');
  if (!b) return;
  e.preventDefault();
  const frame = b.dataset.campusFrame;
  present(frame || b.dataset.campusImage, b.querySelector('img')?.alt || b.textContent.trim() || '作品大图', b, !!frame);
 });
 return { image:(url,title,opener)=>present(url,title,opener,false) };
})();
