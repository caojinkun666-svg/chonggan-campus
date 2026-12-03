'use strict';
(() => {
  const campusScore = document.body.classList.contains('campus-site');
  const trackTitle = campusScore ? '晴日游园 · 原创配乐' : '海风漫游 · 原创轻音乐';
  const audio = new Audio(campusScore ? 'assets/music/campus-sunwalk.mp3' : 'assets/music/island-seabreeze.mp3');
  audio.loop = true;
  audio.preload = 'none';
  audio.volume = 0;
  let enabled = true, volume = .32, unlocked = false, starting = false, targetVolume = 0;
  try {
    const saved = JSON.parse(localStorage.getItem('dream-island-music') || '{}');
    enabled = saved.enabled !== false;
    if (Number.isFinite(saved.volume)) volume = Math.max(0, Math.min(1, saved.volume));
  } catch {}

  const fixedMediaVolume = campusScore && audio.volume > .01;
  let courtContext, courtMix, scoreGain, scoreLevel=0;
  function connectScoreGain() {
    if (!fixedMediaVolume || scoreGain || !courtContext.createMediaElementSource) return;
    const gain=courtContext.createGain();
    gain.gain.value=scoreLevel;
    try {
      const source=courtContext.createMediaElementSource(audio);
      source.connect(gain);gain.connect(courtContext.destination);scoreGain=gain;
      audio.muted=false;
    } catch {gain.disconnect();}
  }
  const courtSamples = new Map();
  function unlockCourts() {
    if (!enabled || !volume || document.hidden || typeof campusLife === 'undefined') return;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try {
      if (!courtContext) {
        courtContext = new Context();
        courtMix = courtContext.createGain();
        courtMix.gain.value = volume;
        courtMix.connect(courtContext.destination);
      }
      connectScoreGain();
      if (courtContext.state === 'suspended' || courtContext.state === 'interrupted') {
        courtContext.resume().catch(() => {});
      }
    } catch {}
  }
  // Short, locally synthesized impacts. The court sounds add no network requests.
  function courtSample(basket) {
    if (courtSamples.has(basket)) return courtSamples.get(basket);
    const rate = courtContext.sampleRate, duration = basket ? .16 : .095;
    const buffer = courtContext.createBuffer(1, Math.ceil(duration * rate), rate);
    const samples = buffer.getChannelData(0);
    let phase = 0, noise = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate;
      const hz = basket ? 94 + 85 * Math.exp(-50*t) : 410 + 170 * Math.exp(-100*t);
      phase += 2 * Math.PI * hz / rate;
      noise += .25 * (2*Math.random() - 1 - noise);
      const body = Math.sin(phase) + .22 * Math.sin(2.7 * phase);
      const attack = Math.min(1, t * 2200);
      samples[i] = attack * (.66*body*Math.exp(-(basket ? 37 : 62)*t) + .75*noise*Math.exp(-180*t));
    }
    courtSamples.set(basket, buffer);
    return buffer;
  }
  function courtsAudible() {
    return enabled && unlocked && volume > 0 && !document.hidden && !panel.open &&
      !window.campusIntro?.active && !indoor;
  }
  function playCourtHit(sport, position) {
    if (!courtContext || courtContext.state !== 'running' || !courtsAudible()) return;
    const basket = sport === 'basket', radius = basket ? 19 : 27;
    const dx = position.x - playerPos.x, dz = position.z - playerPos.z;
    const distance = Math.hypot(dx, dz);
    if (distance >= radius) return;
    const source = courtContext.createBufferSource(), gain = courtContext.createGain();
    source.buffer = courtSample(basket);
    source.playbackRate.value = .97 + .06 * Math.random();
    gain.gain.value = .85 * (1 - distance / radius) ** 2;
    source.connect(gain);
    const pan = courtContext.createStereoPanner?.();
    if (pan) {
      pan.pan.value = .8 * (dx*Math.cos(yaw) + dz*Math.sin(yaw)) / Math.max(1,distance);
      gain.connect(pan); pan.connect(courtMix);
    } else gain.connect(courtMix);
    source.onended = () => {source.disconnect(); gain.disconnect(); pan?.disconnect();};
    source.start();
  }

  // Reuse the game's unlocked context and the player's volume setting.
  const punchSamples = new Map();
  window.campusStrikeSound = impact => {
    if (!enabled || !volume || document.hidden || !courtContext || courtContext.state !== 'running') return;
    if (!punchSamples.has(impact)) {
      const rate=courtContext.sampleRate, duration=impact?.125:.10;
      const clip=courtContext.createBuffer(1,Math.ceil(duration*rate),rate), channel=clip.getChannelData(0);
      let low=0,phase=0;
      for(let i=0;i<channel.length;i++){
        const t=i/rate, r=t/duration;
        const noise=Math.random()*2-1; low+=.23*(noise-low);
        phase+=Math.PI*2*(80+120*Math.exp(-50*t))/rate;
        channel[i]=impact ? Math.min(t*1500,1)*Math.exp(-38*t)*(.58*Math.sin(phase)+.31*low) : .38*Math.pow(Math.sin(Math.PI*r),2)*(noise-low);
      }
      punchSamples.set(impact,clip);
    }
    const source=courtContext.createBufferSource(), gain=courtContext.createGain();
    source.buffer=punchSamples.get(impact);gain.gain.value=volume*.75;
    source.connect(gain);gain.connect(courtContext.destination);
    source.onended=()=>{source.disconnect();gain.disconnect();};source.start();
  };

  const box = document.createElement('section');
  box.id = 'musicBox';
  box.setAttribute('aria-label', '背景音乐控制');
  box.innerHTML = '<button id="musicToggle" type="button"></button><label for="musicVolume">音乐音量 <output id="musicLevel"></output></label><input id="musicVolume" aria-label="背景音乐音量" type="range" min="0" max="100" step="1"><small id="musicStatus" aria-live="polite"></small>';
  document.body.append(box);
  const toggle = box.querySelector('#musicToggle'), range = box.querySelector('#musicVolume');
  if (typeof campusLife !== 'undefined') {
    range.setAttribute('aria-label','音乐与游戏音效音量');
    range.title = toggle.title = '控制背景音乐、球场环境音和击打音效';
  }
  range.value = Math.round(volume * 100);

  function persist() {
    try { localStorage.setItem('dream-island-music', JSON.stringify({enabled, volume})); } catch {}
  }
  function label(status) {
    const text = !enabled ? '音乐：关' : !unlocked || audio.paused ? '点击播放音乐' : '音乐：开';
    if (toggle.textContent !== text) toggle.textContent = text;
    toggle.setAttribute('aria-pressed', String(enabled && unlocked && !audio.paused));
    box.querySelector('#musicLevel').textContent = Math.round(volume * 100) + '%';
    const statusNode = box.querySelector('#musicStatus');
    if (status && statusNode.textContent !== status) statusNode.textContent = status;
  }
  async function play() {
    if (!enabled || document.hidden || window.campusIntro?.phase==='exit' || starting) return;
    if (!audio.paused) { unlocked = true; return; }
    starting = true;
    try {
      if (audio.error) audio.load();
      await audio.play();
      unlocked = true;
      // A pending play promise must not override a later mute or tab switch.
      if (!enabled || document.hidden || window.campusIntro?.phase==='exit') audio.pause();
      label(enabled ? trackTitle : '背景音乐已关闭');
    } catch {
      label('点击音乐按钮即可播放');
    } finally { starting = false; }
  }
  function update() {
    if (courtMix) courtMix.gain.value = courtsAudible() ? volume : 0;
    const video = panel.querySelector('video');
    const frame = panel.querySelector('.campus-detail iframe, iframe[data-mahjong]');
    const embeddedPlaying = window.campusIntro?.phase==='library' || !!(panel.open && ((video && !video.paused && !video.ended) || (frame && frame.getAttribute('src') !== 'about:blank')));
    const speaking = !!((typeof narrationActive !== 'undefined' && narrationActive) || (typeof clipAudio !== 'undefined' && clipAudio && !clipAudio.paused && !clipAudio.ended) || (window.speechSynthesis?.speaking && !window.speechSynthesis.paused));
    const inRoom = typeof indoor !== 'undefined' && !!indoor;
    targetVolume = !enabled || document.hidden || window.campusIntro?.phase==='exit' || !unlocked || embeddedPlaying ? 0 : volume * (speaking ? .12 : panel.open ? .45 : inRoom ? .68 : 1);
    // Smooth ducking keeps narration clear without abruptly switching the score.
    scoreLevel += (targetVolume-scoreLevel)*(targetVolume<scoreLevel ? .62 : .16);
    if (scoreGain) scoreGain.gain.setTargetAtTime(scoreLevel,courtContext.currentTime,.035);
    else if (fixedMediaVolume) audio.muted=targetVolume===0 || speaking;
    else audio.volume=Math.max(0,Math.min(1,scoreLevel));
    if (embeddedPlaying) label('作品播放中 · 背景音乐静音');
    else if (speaking) label('角色说话中 · 音乐已降低');
    else label(enabled ? (unlocked ? trackTitle : '点击或移动后开始播放') : '背景音乐已关闭');
  }
  toggle.onclick = () => {
    if (enabled && unlocked && (!audio.paused || starting)) {
      enabled = false;
      audio.pause();
      audio.volume = 0;
    } else { enabled = true; unlockCourts(); play(); }
    persist();
    update();
  };
  range.oninput = () => {
    volume = Number(range.value) / 100;
    persist();
    if (enabled) {unlockCourts(); play();}
    update();
  };
  const unlock = event => {
    if (event.target instanceof Element && event.target.closest('#musicBox')) return;
    if (event.isTrusted) unlockCourts();
    if (enabled && (!unlocked || audio.paused)) play();
  };
  addEventListener('pointerdown', unlock, {passive: true});
  addEventListener('pointerup', unlock, {passive: true});
  addEventListener('keydown', unlock, {passive: true});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { audio.pause(); audio.volume = 0; }
    else if (enabled && unlocked) play();
    update();
  });
  addEventListener('pagehide', () => audio.pause());
  audio.addEventListener('error', () => label('音乐加载失败 · 点击按钮重试'));
  const timer = setInterval(update, 120);
  window.islandMusic = {audio, update, playCourtHit, getState: () => ({enabled, volume, unlocked, targetVolume, playing: !audio.paused, time: audio.currentTime, duration: audio.duration})};
  addEventListener('pagehide', event => { if (!event.persisted) clearInterval(timer); });
  update();
})();
