let activeHls=null;
function stopEmbeddedMedia(){
 const dialog=document.querySelector('#panel');
 for(const video of dialog.querySelectorAll('video')) video.pause();
 if(activeHls){activeHls.destroy();activeHls=null}
 const frame=dialog.querySelector('iframe[data-mahjong]');
 if(frame)frame.src='about:blank';
}
function attachDrama(){const v=document.querySelector('video[data-drama]');if(!v)return;if(location.protocol==='file:'){v.src='../assets-local/drama.mp4';return}const source='assets/drama/full.m3u8';if(v.canPlayType('application/vnd.apple.mpegurl'))v.src=source;else if(window.Hls&&Hls.isSupported()){activeHls=new Hls({maxBufferLength:30,maxMaxBufferLength:60});activeHls.loadSource(source);activeHls.attachMedia(v);activeHls.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal){const p=document.querySelector('#dramaError');if(p)p.textContent='播放暂时中断，可以重开作品或下载完整版。'}})}else $('#dramaError').textContent='当前浏览器不支持分段播放，请下载完整版或使用新版 Chrome / Edge。'}
document.querySelector('#panel').addEventListener('close',stopEmbeddedMedia);
