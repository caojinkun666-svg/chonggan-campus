let activeHls=null;
function stopEmbeddedMedia(){
 const dialog=document.querySelector('#panel');
 if(typeof closeCampusCinemaViewer==='function')closeCampusCinemaViewer();
 for(const video of dialog.querySelectorAll('video')) video.pause();
 if(activeHls){activeHls.destroy();activeHls=null}
 const frame=dialog.querySelector('iframe[data-mahjong]');
 if(frame)frame.src='about:blank';
}
function connectDramaSource(video,onError) {
 if(location.protocol==='file:'){video.src='../assets-local/drama.mp4';return null;}
 const src='assets/drama/full.m3u8';
 if(video.canPlayType('application/vnd.apple.mpegurl')){video.src=src;return null;}
 if(window.Hls&&Hls.isSupported()){
  const hls=new Hls({maxBufferLength:30,maxMaxBufferLength:60});
  hls.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal)onError('播放暂时中断，可以重开作品或下载完整版。');});
  hls.loadSource(src);hls.attachMedia(video);return hls;
 }
 onError('当前浏览器不支持分段播放，请下载完整版或使用新版浏览器。');return null;
}
function attachDrama(){
 const slot=document.querySelector('video[data-drama]');
 if(!slot)return;
 if(typeof openCampusCinemaViewer==='function'){openCampusCinemaViewer(slot);return;}
 activeHls=connectDramaSource(slot,message=>{const label=document.querySelector('#dramaError');if(label)label.textContent=message;});
}
document.querySelector('#panel').addEventListener('close',stopEmbeddedMedia);
