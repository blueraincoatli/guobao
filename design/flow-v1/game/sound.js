/* 首页、内嵌装配台和棋盘共用同一条音频输出。 */
(() => {
  'use strict';
  const key = 'guobao_sfx_volume';
  const layers = { music: 'guobao_music', crowd: 'guobao_crowd' };
  function readLayer(name) {
    try { return localStorage.getItem(layers[name]) !== 'off'; } catch { return true; }
  }
  const defaultVolume = 50;
  function readVolume() {
    try {
      const value = localStorage.getItem(key);
      if (value !== null && /^(100|[1-9]?\d)$/.test(value)) return Number(value);
    } catch { /* 私密浏览仍能在本页调整。 */ }
    return defaultVolume;
  }

  // 用短包络、非整倍频金属泛音和带限噪声做触点与继电器。每种声音只合成一次。
  function renderSound(context, name) {
    const rate = context.sampleRate;
    const buffer = context.createBuffer(1, Math.ceil(rate * .32), rate);
    const samples = buffer.getChannelData(0);
    function ring(delay, duration, from, to, level, grit = 0) {
      const offset = Math.round(delay * rate);
      let phase = 0;
      for (let i = 0; i < duration * rate; i++) {
        const t = i / rate, u = t / duration;
        phase += 2 * Math.PI / rate * from * Math.pow(to / from, u);
        const envelope = Math.min(1, t / .0025) * Math.exp(-4 * u) * (1 - u);
        samples[offset + i] += level * envelope * (Math.sin(phase) + grit * Math.sin(2.73 * phase));
      }
    }
    function contact(delay, duration, level, flutter = 0) {
      const offset = Math.round(delay * rate);
      const high = 1 - Math.exp(-15000 / rate), low = 1 - Math.exp(-2600 / rate);
      let seed = 907, fast = 0, slow = 0;
      for (let i = 0; i < duration * rate; i++) {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        const t = i / rate, u = t / duration;
        const noise = seed / 2147483648 - 1;
        fast += (noise - fast) * high;
        slow += (noise - slow) * low;
        const gate = flutter ? .25 + .75 * Math.sin(t * flutter) ** 2 : 1;
        samples[offset + i] += (fast - slow) * level * gate * Math.min(1,t/.0015) * (1-u)**2;
      }
    }
    switch (name) {
      case 'tick':
        ring(0,.052,890,630,.14,.16); contact(0,.018,.16); break;
      case 'land':
        // 金属牌边先碰到导轨，随后槽底承重，两下紧贴成一声咔哒。
        contact(0,.014,.57);
        ring(0,.029,2110,1930,.17,.30);
        contact(.015,.020,.38);
        ring(.015,.065,645,580,.29,.31);
        ring(.016,.050,1480,1440,.12);
        break;
      case 'socket':
        contact(0,.026,.52); ring(0,.042,1050,520,.24,.46);
        contact(.038,.033,.48); ring(.038,.092,470,245,.34,.33); break;
      case 'release':
        ring(0,.074,530,285,.22,.31); contact(.026,.055,.4); break;
      case 'current':
        contact(0,.17,.48,123); ring(.008,.18,420,1470,.19,.48);
        ring(.105,.082,1310,960,.13,.19); break;
      case 'up':
      case 'down': {
        const up = name === 'up';
        ring(0,.083,up ? 510 : 770,up ? 535 : 730,.24,.13);
        ring(.065,.14,up ? 765 : 500,up ? 780 : 465,.27,.15); break;
      }
    }
    return buffer;
  }

  function mixer() {
    let volume = readVolume(), context, gain, resuming, epoch = 0, lastTick = -Infinity;
    const enabled = {music: readLayer('music'), crowd: readLayer('crowd')};
    const buffers = new Map(), voices = new Set();
    function stop() {
      epoch++;
      for (const voice of voices) voice.stop();
      voices.clear();
    }
    function unlock() {
      if (!volume || document.hidden) return;
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        if (!context) {
          context = new Audio();
          gain = context.createGain();
          gain.gain.value = volume / 100;
          gain.connect(context.destination);
          window.dispatchEvent(new Event('guobao-audio-ready'));
        }
        if (context.state !== 'running' && !resuming) {
          resuming = context.resume().catch(() => {}).finally(() => { resuming = null; });
        }
      } catch { /* 无音频设备时照常游玩。 */ }
    }
    function play(name, level = 1, delay = 0) {
      if (!context || !volume || document.hidden) return;
      const now = performance.now(), token = epoch;
      if (name === 'tick') {
        if (now - lastTick < 55) return;
        lastTick = now;
      }
      function start() {
        if (token !== epoch || !volume || document.hidden || context.state !== 'running' || performance.now()-now > 180) return;
        if (!buffers.has(name)) buffers.set(name, renderSound(context, name));
        const voice = context.createBufferSource(), trim = context.createGain();
        voice.buffer = buffers.get(name);
        trim.gain.value = level;
        voice.connect(trim).connect(gain);
        voice.onended = () => { voices.delete(voice); voice.disconnect(); trim.disconnect(); };
        voices.add(voice);
        voice.start(context.currentTime + delay);
      }
      if (context.state === 'running') start();
      else if (resuming) resuming.then(start);
    }
    function syncVideo() {
      document.querySelectorAll('#knockout video').forEach(video => {
        try { video.volume = volume / 100; } catch { /* 部分手机只支持系统音量。 */ }
        video.muted = !volume || document.hidden || video.hasAttribute('data-autoplay-muted');
      });
    }
    function setVolume(value, save) {
      volume = Math.max(0,Math.min(100,Number(value)||0));
      if (save) { try { localStorage.setItem(key, String(volume)); } catch {} }
      if (!volume) stop();
      if (gain) gain.gain.setTargetAtTime(volume / 100, context.currentTime, .008);
      syncVideo();
      window.dispatchEvent(new Event('guobao-volume'));
    }
    function setLayer(name, value, save=true) {
      if (!Object.prototype.hasOwnProperty.call(layers,name)) return;
      enabled[name] = !!value;
      if (save) { try { localStorage.setItem(layers[name], value ? 'on' : 'off'); } catch {} }
      window.dispatchEvent(new Event('guobao-mix'));
    }
    window.addEventListener('storage', event => {
      if (event.key === key || event.key === null) setVolume(readVolume(), false);
      for (const name of Object.keys(layers)) {
        if (event.key === layers[name] || event.key === null) setLayer(name,readLayer(name),false);
      }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); syncVideo(); });
    window.addEventListener('pagehide', stop);
    return { play, unlock, stop, get volume() { return volume; }, setVolume,
      get master() { return gain; }, enabled, setLayer };
  }

  let parentAudio;
  try { if (parent !== window) parentAudio = parent.GuobaoSound; } catch {}
  const output = parentAudio || mixer();
  let lastMotion = '';
  function motion(action, scoreDelay = .16) {
    const { before, after, placement, preview } = action;
    const id = after.id + ':' + after.revision;
    if (lastMotion === id) return;
    lastMotion = id;
    const connected = preview.expanded.some(i => {
      const prev = before.board[i], next = after.board[i];
      return next.owner === placement.p && (prev.owner !== next.owner || next.pawns > prev.pawns);
    });
    const delta = after.lanes.flatMap((lane, row) => lane.map((n, side) => n - before.lanes[row][side]));
    // 混合效果优先提示损失，避免新增牌的基础威力盖过削弱反馈。
    const score = delta.some(n => n < 0) ? 'down' : delta.some(n => n > 0) ? 'up' : '';
    if (placement.cid) {
      const swap = before.board[placement.ti].card && preview.placement !== null;
      output.play(swap ? 'socket' : 'land', connected ? .62 : 1);
    }
    if (connected) output.play('current', 1, placement.cid ? .045 : 0);
    if (score) output.play(score, connected ? .60 : .85, scoreDelay);
    if (!connected && !score && !placement.cid) output.play('release');
  }
  const audio = window.GuobaoSound = {
    play: output.play, unlock: output.unlock, setVolume: output.setVolume,
    enabled: output.enabled, setLayer: output.setLayer, get master() { return output.master; },
    get volume() { return output.volume; }, motion,
    reset() { lastMotion = ''; output.stop(); }, stop: output.stop
  };
  function syncControls() {
    document.querySelectorAll('[data-sound-volume]').forEach(input => {
      input.value = audio.volume;
      const text = audio.volume ? audio.volume + '%' : '静音';
      input.setAttribute('aria-valuetext', text);
      input.parentElement.querySelector('output').textContent = text;
    });
    document.querySelectorAll('[data-sound-layer]').forEach(input => {
      input.checked = audio.enabled[input.dataset.soundLayer];
    });
  }
  audio.syncControls = syncControls;
  syncControls();
  const owner = parentAudio ? parent : window;
  for (const event of ['guobao-volume','guobao-mix']) {
    owner.addEventListener(event, syncControls);
    if (parentAudio) window.addEventListener('pagehide', () => owner.removeEventListener(event,syncControls), {once:true});
  }
  for (const type of ['pointerdown','pointerup','keydown','click']) {
    document.addEventListener(type, event => { if (event.isTrusted) audio.unlock(); }, true);
  }
  document.addEventListener('input', event => {
    if (event.target.matches('[data-sound-volume]')) {
      audio.setVolume(Number(event.target.value), true);
      if (event.isTrusted) audio.unlock();
    }
  });
  document.addEventListener('change', event => {
    if (!event.target.matches('select,input[type=checkbox],input[type=radio],input[type=range]')) return;
    if (event.target.matches('[data-sound-volume]')) audio.unlock();
    if (event.target.matches('[data-sound-layer]')) audio.setLayer(event.target.dataset.soundLayer, event.target.checked);
    audio.play('tick');
  }, true);
  document.addEventListener('click', event => {
    const button = event.target.closest?.('button,a[href],summary,[role=button]');
    if (!button || button.matches(':disabled,[aria-disabled=true],#confirm,[data-ti],[data-hi],.placement-ghost') ||
        button.closest('.placement-ghost,[inert]')) return;
    if (button.matches('[data-action=add],[data-action=remove],[data-compare-swap]')) return;
    audio.play('tick');
  }, true);
})();
