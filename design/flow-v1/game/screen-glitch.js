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
  const corruption = document.createElement('canvas');
  corruption.className = 'screen-glitch-corruption';
  corruption.width = corruption.height = 1;
  corruption.hidden = true;
  layer.append(corruption);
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
    {id:'blocks', offset:0, displacement:0, frequency:.09, blur:'0', saturation:1, tears:0},
    {id:'smear', offset:.1, displacement:2.5, frequency:.006, blur:'7 .25', saturation:.55, tears:0}
  ];
  const blockColors = [[255,0,166],[0,235,255],[255,0,47],[25,50,255],
    [40,255,0],[255,235,0],[255,255,255],[0,94,80]];
  let corruptionRegions = [];
  // Generate damaged data tiles only during a burst; no idle rendering or screen capture.
  function drawCorruption(phase) {
    const width = Math.max(192, Math.min(960, Math.ceil(innerWidth / 2)));
    const height = Math.max(1, Math.min(600, Math.round(width * innerHeight / innerWidth)));
    if (corruption.width !== width || corruption.height !== height) {
      corruption.width = width;
      corruption.height = height;
    }
    const context = corruption.getContext('2d');
    if (!context) return;
    let seed = (Math.floor(Math.random() * 4294967296) ^ Math.imul(phase + 1, 2654435761)) >>> 0;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    if (phase === 0) {
      // Keep the same damaged regions throughout a burst, covering one third in total.
      corruptionRegions = Array.from({length:3}, (_, index) => {
        const regionWidth = .55 + random() * .4;
        const regionHeight = 1 / (9 * regionWidth);
        return {x:random() * (1 - regionWidth),
          y:index / 3 + random() * (1 / 3 - regionHeight),
          width:regionWidth,height:regionHeight};
      });
    }
    const tileWidth = 16 + Math.floor(random() * 14);
    const tileHeight = 8 + Math.floor(random() * 9);
    const stripeTop = Math.floor(height * (.16 + random() * .28));
    const stripeHeight = Math.floor(height * (.12 + random() * .18));
    const redTop = Math.floor(height * (.65 + random() * .18));
    const image = context.createImageData(width, height);
    const pixels = image.data;
    for (let top = 0; top < height; top += tileHeight) {
      for (let left = 0; left < width; left += tileWidth) {
        const pick = random();
        // Broad broken stripe regions, mixed with diagonal dither and flat macroblocks.
        let kind = pick < .14 ? 'gap' : pick < .4 ? 'gray' : pick < .73 ? 'dither' : 'color';
        if (top >= stripeTop && top < stripeTop + stripeHeight && random() > .12) kind = 'stripe';
        if (top >= redTop && top < redTop + tileHeight * 2 && random() > .2) kind = 'red';
        if (kind === 'gap') continue;
        const color = blockColors[Math.floor(random() * blockColors.length)];
        const shade = 35 + Math.floor(random() * 65);
        const tint = random() > .5;
        const slope = Math.floor(random() * tileWidth);
        const period = 3 + Math.floor(random() * 4);
        for (let y = 0; y < tileHeight && top + y < height; y++) {
          for (let x = 0; x < tileWidth && left + x < width; x++) {
            const diagonal = (x + y * 2 + slope) % (tileWidth + 6);
            const checker = (x + y) % 2;
            let rgb, alpha = 255;
            if (kind === 'stripe' || kind === 'red') {
              const bar = (left + x) % period;
              const value = bar === 0 ? 12 : bar === 1 ? 245 : 105 + ((y * 37) % 110);
              rgb = kind === 'red' ? [value,0,Math.floor(value * .18)] : [value,value,value];
              if (diagonal < tileWidth * .3 && checker) rgb = color;
            } else if (kind === 'gray') {
              rgb = [shade,shade,shade];
              alpha = 225;
            } else {
              const value = Math.min(220, shade + diagonal * 4 + checker * 32);
              rgb = kind === 'color' || tint ? color.map(channel =>
                Math.round(channel * (checker ? .95 : .42))) : [value,value,value];
              if (diagonal > tileWidth * .65) rgb = [shade,shade,shade];
              if (x >= tileWidth - 2 && y >= tileHeight - 3) rgb = color;
            }
            const index = ((top + y) * width + left + x) * 4;
            pixels[index] = rgb[0];
            pixels[index + 1] = rgb[1];
            pixels[index + 2] = rgb[2];
            pixels[index + 3] = alpha;
          }
        }
      }
    }
    context.putImageData(image, 0, 0);
    context.globalCompositeOperation = 'destination-in';
    context.beginPath();
    for (const region of corruptionRegions) {
      context.rect(region.x * width, region.y * height,
        region.width * width, region.height * height);
    }
    context.fill();
    context.globalCompositeOperation = 'source-over';
  }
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
    corruption.hidden = true;
  }
  function schedule(delay) {
    timer = window.setTimeout(tick, delay);
  }
  function nextDelay() {
    // A bounded exponential wait keeps the average near 15 seconds without a steady beat.
    const minimum = 4000, span = 61000, mean = 12000;
    return minimum - mean * Math.log(1 - Math.random() * (1 - Math.exp(-span / mean)));
  }
  function distort(phase) {
    layer.dataset.phase = String(phase);
    corruption.hidden = mode.id !== 'blocks';
    if (!corruption.hidden) drawCorruption(phase);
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
      schedule(700 + Math.random() * 2300);
      return;
    }
    pulse();
    schedule(nextDelay());
  }
  function refresh() {
    if (!styled || document.hidden || reduced()) {
      clearTimeout(timer);
      timer = 0;
      stop();
    } else if (!timer) schedule(nextDelay());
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
