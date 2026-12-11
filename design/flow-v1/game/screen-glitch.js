/* 所有页面共用的视觉损坏效果。只影响显示，不参与对局状态。 */
(() => {
  'use strict';
  if (window.top !== window || window.GuobaoGlitch) return;
  const script = document.currentScript;
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('screen-glitch.css', script.src).href;
  let styled = false;
  stylesheet.addEventListener('load', () => {styled = true;refresh();});
  document.head.append(stylesheet);

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:fixed;pointer-events:none';
  function signalFilter(id, frequency) {
    return '<filter id="' + id + '" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0 ' + frequency + '" numOctaves="1" seed="1" result="noise"/>' +
      '<feComponentTransfer in="noise" result="rows"><feFuncR type="identity" tableValues="0 .2 .85 1"/><feFuncA type="linear" slope="0" intercept=".5"/></feComponentTransfer>' +
      '<feDisplacementMap in="SourceGraphic" in2="rows" scale="30" xChannelSelector="R" yChannelSelector="A" result="tear"/>' +
      '<feColorMatrix in="tear" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="red"/>' +
      '<feOffset in="red" dx="8" result="red-shift"/>' +
      '<feColorMatrix in="tear" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0" result="cyan"/>' +
      '<feOffset in="cyan" dx="-8" result="cyan-shift"/>' +
      '<feBlend in="red-shift" in2="cyan-shift" mode="screen" result="combined"/>' +
      '<feColorMatrix in="combined" type="saturate" values="1" result="tinted"/>' +
      '<feGaussianBlur in="tinted" stdDeviation="0"/></filter>';
  }
  svg.innerHTML = '<defs>' + signalFilter('guobao-signal-filter', .045) +
    signalFilter('guobao-signal-field-filter', .008) + '</defs>';
  document.body.append(svg);
  const filters = [
    {node:svg.querySelector('#guobao-signal-field-filter'), strength:.5},
    {node:svg.querySelector('#guobao-signal-filter'), strength:1}
  ];

  const layer = document.createElement('div');
  layer.className = 'screen-glitch';
  layer.setAttribute('aria-hidden', 'true');
  layer.inert = true;
  layer.hidden = true;
  const topLayer = typeof layer.showPopover === 'function';
  if (topLayer) layer.setAttribute('popover', 'manual');
  function applyFilter(node, id) {
    const filter = 'url("' + location.href.split('#')[0] + '#' + id + '")';
    if (CSS.supports('backdrop-filter', filter)) node.style.backdropFilter = filter;
  }
  document.documentElement.style.setProperty('--signal-vision',
    'url("' + location.href.split('#')[0] + '#guobao-signal-field-filter")');
  const field = document.createElement('div');
  field.className = 'screen-glitch-field';
  applyFilter(field, 'guobao-signal-field-filter');
  layer.append(field);
  const bands = Array.from({length:48}, () => {
    const band = document.createElement('div');
    band.className = 'screen-glitch-band';
    applyFilter(band, 'guobao-signal-filter');
    layer.append(band);
    return band;
  });
  document.body.append(layer);

  const modes = [
    {id:'split', offset:1.3, displacement:0, frequency:.012, blur:'0', saturation:1.3, tears:0},
    {id:'tear', offset:.02, displacement:7, frequency:.04, blur:'0', saturation:1, tears:6},
    {id:'blocks', offset:0, displacement:0, frequency:.09, blur:'0', saturation:1, tears:48},
    {id:'smear', offset:.1, displacement:2.5, frequency:.006, blur:'7 .25', saturation:.55, tears:0}
  ];
  const blockColors = ['#ff174d','#00edff','#ff00ca','#fff000','#1d5dff','#84ff00','#ff7300'];
  let timer = 0, ending = 0, lastInput = 0, pulses = [], mode = modes[0], lastMode = -1;
  function reduced() {
    if (motion.matches || document.body.classList.contains('reduce-motion')) return true;
    try {
      return JSON.parse(localStorage.getItem('guobao_three_display') || '{}')?.reducedMotion === true;
    } catch { return false; }
  }
  function stop() {
    clearTimeout(ending);
    pulses.forEach(clearTimeout);
    pulses = [];
    ending = 0;
    document.documentElement.classList.remove('signal-damaged');
    if (topLayer && layer.matches(':popover-open')) layer.hidePopover();
    layer.hidden = true;
  }
  function schedule(delay) {
    timer = window.setTimeout(tick, delay);
  }
  function distort(phase) {
    layer.dataset.phase = String(phase);
    const direction = phase % 2 ? -1 : 1;
    const amplitude = Math.min(innerWidth * .034, 36) *
      (.8 + Math.random() * .4) * [.9, 1, .7, .35][phase];
    for (const filter of filters) {
      const offset = direction * amplitude * filter.strength * mode.offset;
      const noise = filter.node.querySelector('feTurbulence');
      noise.setAttribute('seed', String(1 + Math.floor(Math.random() * 99)));
      noise.setAttribute('baseFrequency', '0 ' + mode.frequency);
      filter.node.querySelector('feFuncR').setAttribute('type', mode.id === 'tear' ? 'discrete' : 'identity');
      filter.node.querySelector('feDisplacementMap').setAttribute('scale', String(amplitude * filter.strength * mode.displacement));
      filter.node.querySelector('feColorMatrix[type="saturate"]').setAttribute('values', String(mode.saturation));
      filter.node.querySelector('feGaussianBlur').setAttribute('stdDeviation', mode.blur);
      const offsets = filter.node.querySelectorAll('feOffset');
      offsets[0].setAttribute('dx', String(offset));
      offsets[1].setAttribute('dx', String(-offset));
      offsets[0].setAttribute('dy', String(direction * filter.strength * mode.offset * 2));
      offsets[1].setAttribute('dy', String(-direction * filter.strength * mode.offset * 2));
    }
    field.style.setProperty('--signal-drift', direction * amplitude * .25 + 'px');
    const centers = [8 + Math.random() * 78, 8 + Math.random() * 78];
    bands.forEach((band, index) => {
      band.hidden = index >= mode.tears;
      if (band.hidden) return;
      band.style.top = Math.max(0, Math.min(96, centers[index % 2] + (Math.random() - .5) * 24)) + '%';
      band.style.height = (.4 + Math.pow(Math.random(), 2) * 15) + 'vh';
      band.style.left = (Math.random() * 12 - 6) + '%';
      band.style.right = (Math.random() * 22 - 8) + '%';
      if (mode.id === 'blocks') {
        band.style.top = Math.max(0, Math.min(98, centers[index % 2] + (Math.random() - .5) * 44)) + '%';
        band.style.height = (.25 + Math.random() * 1.7) + 'vh';
        band.style.left = (Math.random() * 92 - 8) + '%';
        band.style.right = 'auto';
        band.style.width = (24 + Math.random() * 66) + 'vw';
        band.style.setProperty('--signal-block-color',
          blockColors[(index + Math.floor(Math.random() * blockColors.length)) % blockColors.length]);
      } else band.style.removeProperty('width');
      band.style.setProperty('--signal-tear-opacity', .35 + Math.random() * .6);
      band.style.setProperty('--signal-tear-delay', -Math.random() * 180 + 'ms');
      band.style.setProperty('--signal-shift', direction * amplitude * (index % 2 ? -1 : 1) + 'px');
    });
  }
  function pulse() {
    // Randomly select another damage form for each burst.
    const next = Math.floor(Math.random() * (modes.length - (lastMode >= 0 ? 1 : 0)));
    lastMode = next >= lastMode && lastMode >= 0 ? next + 1 : next;
    mode = modes[lastMode];
    layer.dataset.kind = mode.id;
    const duration = 160 + Math.random() * 100;
    layer.style.setProperty('--signal-duration', duration + 'ms');
    distort(0);
    // A manual popover stays above the game's dialogs without taking input or focus.
    if (!topLayer) (document.querySelector('dialog:modal') || document.body).append(layer);
    layer.hidden = false;
    if (topLayer) layer.showPopover();
    document.documentElement.classList.add('signal-damaged');
    pulses = [.24, .62, .84].map((at, index) =>
      window.setTimeout(() => distort(index + 1), duration * at));
    ending = window.setTimeout(stop, duration);
  }
  function tick() {
    timer = 0;
    if (document.hidden || reduced()) return;
    if (performance.now() - lastInput < 700) {
      schedule(1200);
      return;
    }
    pulse();
    schedule(9000 + Math.random() * 12000);
  }
  function refresh() {
    if (!styled || document.hidden || reduced()) {
      clearTimeout(timer);
      timer = 0;
      stop();
    } else if (!timer) schedule(2500 + Math.random() * 3000);
  }
  window.GuobaoGlitch = {refresh};
  const noteInput = () => {lastInput = performance.now();};
  document.addEventListener('pointerdown', noteInput, {passive:true,capture:true});
  document.addEventListener('keydown', noteInput, true);
  motion.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('storage', refresh);
  new MutationObserver(refresh).observe(document.body, {attributes:true,attributeFilter:['class']});
  document.addEventListener('change', () => queueMicrotask(refresh));
  window.addEventListener('pagehide', () => {clearTimeout(timer);timer = 0;stop();});
  window.addEventListener('pageshow', refresh);
  refresh();
})();
