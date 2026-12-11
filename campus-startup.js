'use strict';
// Versioned startup telemetry is available even when a later script fails.
window.campusBuild='campus-37';
window.campusLoadState={version:window.campusBuild,stage:'正在准备校园',progress:0,models:0,started:performance.now(),events:[],errors:[]};
async function resourceFetchUncached(url,kind='arrayBuffer'){const controller=new AbortController,timer=setTimeout(()=>controller.abort(),75000);try{const r=await fetch(url,{signal:controller.signal});if(!r.ok)throw Error('资源无法读取（'+r.status+'）：'+url);return await r[kind]();}catch(e){if(e.name==='AbortError')throw Error('资源下载超时，请检查网络后重试：'+url);throw e;}finally{clearTimeout(timer);}}
const campusEarlyResources=new Map();function resourceFetch(url,kind='arrayBuffer'){const key=kind+':'+url;if(!campusEarlyResources.has(key)){const pending=resourceFetchUncached(url,kind);pending.catch(()=>{});campusEarlyResources.set(key,pending);}return campusEarlyResources.get(key);}
// Start both character downloads before the renderer bundle on touch devices.
if(location.protocol.startsWith('http')&&(navigator.maxTouchPoints>1||matchMedia('(pointer:coarse)').matches)){
 for(const file of ['casual-male','casual-npc']){
  resourceFetch('assets/models/'+file+'.glb');
 }
}
let campusSliceStart=performance.now();
let campusGraphicsInterrupted=false;
function campusBudgetExceeded(){return performance.now()-campusSliceStart>8;}
function campusYield(){return new Promise(resolve=>setTimeout(()=>{campusSliceStart=performance.now();resolve();},0));}
function campusRecord(stage,progress){
 const s=window.campusLoadState;
 s.stage=stage;
 if(progress!==undefined)s.progress=progress;
 s.events.push({stage,ms:Math.round(performance.now()-s.started)});
 const label=document.querySelector('#loading');
 if(label&&progress!==undefined&&progress<1&&!label.querySelector('button'))label.textContent=stage;
 if(progress===1&&!campusGraphicsInterrupted)document.querySelector('#campusRecovery')?.remove();
 window.dispatchEvent(new CustomEvent('campus:stage',{detail:s}));
}
async function campusPhase(name,progress,work){campusRecord(name,progress);await campusYield();const start=performance.now();const result=await work();window.campusLoadState.events.push({stage:name+'完成',ms:Math.round(performance.now()-window.campusLoadState.started),duration:Math.round(performance.now()-start)});return result;}
function recordCampusError(message) {
 const errors=window.campusLoadState.errors;
 const detail=String(message).slice(0,1000);
 if (errors[errors.length-1] !== detail) {
  if (errors.length >= 50) errors.shift();
  errors.push(detail);
 }
 return detail;
}
function campusError(message) {
 const s=window.campusLoadState;
 s.error=recordCampusError(message);
 if (s.progress === 1 && !campusGraphicsInterrupted) return;
 s.stage='启动遇到问题 · 点击加载诊断';
 window.campusIntro?.close();
}
addEventListener('error',e=>{if(e.target!==window){const el=e.target;const url=el.src||el.href;if(!url)return;if(el.tagName==='SCRIPT')campusError('脚本加载失败：'+url.split('/').pop());else recordCampusError('资源加载失败：'+url.split('/').pop());}else campusError(e.message||'脚本执行失败');},true);
addEventListener('unhandledrejection',e=>campusError(e.reason?.message||e.reason||'异步任务失败'));
addEventListener('DOMContentLoaded',()=>{
 const canvas=document.querySelector('#world');
 function showRecovery(graphicsLost) {
  if (document.querySelector('#campusRecovery')) return;
  const dialog=document.createElement('dialog');
  dialog.id='campusRecovery'; dialog.style.maxWidth='min(460px,94vw)';
  dialog.setAttribute('aria-labelledby','campusRecoveryTitle');
  dialog.innerHTML='<h2 id="campusRecoveryTitle"></h2><p></p><div class="actions"></div>';
  dialog.querySelector('h2').textContent=graphicsLost?'校园画面已中断':'校园未能启动';
  dialog.querySelector('p').textContent=graphicsLost?'浏览器暂时失去了图形资源，使用流畅画质可重新进入校园。':'部分游戏文件加载失败。网络连接恢复后，可以重新加载校园。';
  function action(label, onClick) {
   const control=document.createElement('button');
   control.type='button'; control.textContent=label; control.onclick=onClick;
   dialog.querySelector('.actions').append(control);
  }
  action(graphicsLost?'使用流畅画质重试':'重新加载',()=>{
   const url=new URL(location.href);
   if (graphicsLost) url.searchParams.set('quality','low');
   if (url.href===location.href) location.reload(); else location.assign(url.href);
  });
  action('加载诊断',()=>button.click());
  dialog.addEventListener('cancel',e=>e.preventDefault());
  document.body.append(dialog); dialog.showModal();
 }
 canvas?.addEventListener('webglcontextlost',e=>{
  e.preventDefault(); campusGraphicsInterrupted=true; campusError('图形上下文丢失'); showRecovery(true);
 });
 canvas?.addEventListener('webglcontextrestored',()=>{
  campusGraphicsInterrupted=false;
  if (window.campusLoadState.readyMs) campusRecord('校园画面已恢复',1);
 });
 const button=document.createElement('button');button.type='button';button.id='campusDiagnosticsButton';button.textContent='加载诊断';
 button.style='position:fixed;right:12px;bottom:8px;z-index:10010;font-size:12px;padding:7px 10px';document.body.append(button);
 function dockDiagnostics(){
  const toolbar=document.querySelector('#toolbar');
  if(window.campusLoadState.progress!==1 || !toolbar)return;
  button.removeAttribute('style');toolbar.append(button);
  window.removeEventListener('campus:stage',dockDiagnostics);
 }
 window.addEventListener('campus:stage',dockDiagnostics);dockDiagnostics();
 button.onclick=()=>{let d=document.querySelector('#campusDiagnostics');if(!d){d=document.createElement('dialog');d.id='campusDiagnostics';d.style='max-width:90vw;max-height:80vh;background:#142a31;color:white;border:1px solid #829a98;border-radius:12px;padding:20px;z-index:10020';const pre=document.createElement('pre');pre.style='white-space:pre-wrap;font-size:12px;max-height:55vh;overflow:auto';d.append(pre);const copy=document.createElement('button');copy.textContent='复制诊断';copy.onclick=async()=>{try{await navigator.clipboard.writeText(pre.textContent);copy.textContent='已复制';}catch{const selection=getSelection(),range=document.createRange();range.selectNodeContents(pre);selection.removeAllRanges();selection.addRange(range);copy.textContent='请长按复制选中文字';}};d.append(copy);const close=document.createElement('button');close.textContent='关闭';close.onclick=()=>d.close();d.append(close);document.body.append(d);}d.querySelector('pre').textContent=JSON.stringify(window.campusLoadState,null,2);d.showModal();};
 // Normally init() handles its own failures. A missing entry script cannot run that handler.
 let sceneCreated=false;
 try { sceneCreated=typeof scene!=='undefined'&&!!scene; } catch {}
 if (window.campusLoadState.error && !sceneCreated && !document.querySelector('#loading button')) showRecovery(false);
});
