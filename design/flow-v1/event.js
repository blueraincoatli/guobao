'use strict';
(() => {
  const el = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  let eventId = params.get('event') || '', key, state, boardId = '', port, publicBase = '';
  let busy = false, timer = 0, lastScores = '', epoch = 0;
  const hostSlot = 'guobao_event_host';
  function message(text) { el('status').textContent = text; }
  function randomKey() {
    return Array.from(crypto.getRandomValues(new Uint8Array(24)), n => n.toString(16).padStart(2, '0')).join('');
  }
  try {
    if (!eventId && !params.has('new')) eventId = localStorage.getItem(hostSlot) || '';
    const slot = eventId ? 'guobao_event_' + eventId : 'guobao_event_draft';
    if (params.has('new')) sessionStorage.removeItem(slot);
    key = (eventId && localStorage.getItem(slot)) || sessionStorage.getItem(slot) || randomKey();
    sessionStorage.setItem(slot, key);
  } catch (_) { message('请允许浏览器使用会话存储，然后刷新页面。'); el('enter').disabled = true; return; }
  async function post(action, extra = {}) {
    const response = await fetch('/api/events/' + action, {method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id:eventId, key, ...extra}), cache:'no-store'});
    const body = await response.json();
    if (!response.ok) throw Error(body.error || '无法连接房间');
    return body;
  }
  function invitation() {
    const manual = el('addresses').value === 'manual';
    el('manual-label').hidden = !manual;
    const ip = (manual ? el('manual').value : el('addresses').value).trim();
    const validIP = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(ip) && ip.split('.').every(v => Number(v) < 256) && !ip.startsWith('127.') && ip !== '0.0.0.0';
    const base = publicBase || (validIP ? 'http://' + ip + ':' + port : '');
    el('qr').replaceChildren(); el('qr').hidden = !base;
    const link = el('address'); link.removeAttribute('href'); link.textContent = '';
    if (!base) return;
    const url = new URL('/event.html',base); url.searchParams.set('event',eventId);
    link.textContent = url.href;
    const qr = qrcode(0,'M'); qr.addData(url.href); qr.make();
    el('qr').innerHTML = qr.createSvgTag({cellSize:4,margin:0,scalable:true});
  }
  async function network() {
    const response = await fetch('/api/network'); const info = await response.json();
    port = info.port; publicBase = info.publicUrl ? new URL(info.publicUrl).origin : '';
    const addresses = [...new Set(info.addresses)];
    if (addresses.includes(location.hostname)) {
      addresses.splice(addresses.indexOf(location.hostname),1);
      addresses.unshift(location.hostname);
    }
    el('addresses').replaceChildren(...addresses.map(ip => new Option(ip,ip)), new Option('手动填写','manual'));
    invitation();
  }
  function render(next) {
    const first = !state; state = next; eventId = next.id;
    el('entry').hidden = true; el('lobby').hidden = false;
    const members = next.members, game = next.games[next.index];
    const name = id => members.find(m => m.id === id).name;
    const finished = next.index !== null && !game;
    el('stage').textContent = next.index === null ? '等待选手入场' : finished ? '赛事结束' : '第 ' + (next.index+1) + ' 场 · 共 ' + next.games.length + ' 场';
    el('lineup').textContent = game ? game.pair.map(name).join(' 对 ') + (next.match.viewer ? ' · 观战' : ' · 你已出场') :
      members.filter(m => m.playing).map(m => m.name).join('、') || '等待选手';
    el('start').hidden = !next.owner || next.index !== null;
    el('start').disabled = members.filter(m => m.playing).length < 2;
    el('again').hidden = !next.owner || !finished;
    if (first) {
      el('share').hidden = !next.owner; el('share').open = next.owner && next.index === null;
      el('scores').open = next.index === null || finished;
      if (next.owner) network().catch(() => message('读取网络地址失败，请刷新重试。'));
    }
    if (finished) el('scores').open = true;
    const scores = JSON.stringify([members,next.games]);
    el('withdraw').hidden = !next.owner || next.index === null || finished;
    if (scores !== lastScores) {
      const select = el('withdraw-player'), previous = select.value;
      select.replaceChildren(...members.filter(m => m.playing && !m.withdrawn).map(m => new Option(m.name, m.id)));
      if ([...select.options].some(o => o.value === previous)) select.value = previous;
      lastScores = scores; const points = new Map(members.filter(m => m.playing).map(m => [m.id,0]));
      const rows = next.games.map(g => {
        const li = document.createElement('li'); let label = g.pair.map(name).join(' 对 ');
        if (g.result) {
          label += g.withdrawn ? '　' + g.withdrawn.map(name).join('、') + '弃权' : '　' + g.result.total.join(' : ');
          g.pair.forEach((id,i) => points.set(id,points.get(id)+(g.withdrawn?.length === 2 ? 0 : g.result.winner === -1 ? 1 : g.result.winner === i ? 3 : 0)));
        }
        li.textContent = label; return li;
      });
      el('roster').textContent = [...points].sort((a,b) => b[1]-a[1]).map(([id,p]) => name(id)+' '+p+' 分').join('　');
      el('games').replaceChildren(...rows);
    }
    const match = next.match, id = match ? match.room : '';
    if (id !== boardId) {
      boardId = id; el('board').hidden = !id; el('share').open = false;
      if (!id) { el('board').removeAttribute('src'); return; }
      const url = new URL(match.viewer ? 'battle/index.html' : 'index.html', location.href);
      url.searchParams.set('room',id);
      if (match.viewer) { url.searchParams.set('role','viewer'); url.searchParams.set('token',match.viewer); }
      else {
        sessionStorage.setItem('guobao_room_resume_'+id,match.resume);
        url.searchParams.set('role','player'); url.hash = match.configured ? 'battle' : 'setup';
      }
      el('board').src = url.href;
    }
  }
  async function refresh() {
    if (busy) return;
    const request = epoch;
    try { const next = await post('state'); if (request === epoch) {render(next); message('');} }
    catch(e) { if (request === epoch) message(e.message); }
    finally { if (state && request === epoch) timer = setTimeout(refresh,1600); }
  }
  async function mutate(action, extra) {
    if (busy) return;
    busy = true; epoch++; clearTimeout(timer); el('enter').disabled = true;
    try {
      const next = await post(action,extra); eventId = next.id;
      localStorage.setItem('guobao_event_'+eventId,key);
      if (next.owner) localStorage.setItem(hostSlot,eventId);
      const url = new URL(location.href); url.search = new URLSearchParams({event:eventId}); history.replaceState(null,'',url);
      render(next); message('');
    } catch(e) { message(e.message); }
    finally { busy = false; el('enter').disabled = false; clearTimeout(timer); if (state) timer = setTimeout(refresh,1600); }
  }
  el('entry').onsubmit = e => { e.preventDefault(); mutate(eventId ? 'join' : 'create',{name:el('name').value,playing:el('role').value==='play'}); };
  el('withdraw-confirm').onclick = () => {
    const select = el('withdraw-player');
    if (select.value && confirm('确认 '+select.selectedOptions[0].text+' 退出本届比赛？剩余场次将按弃权记分。')) mutate('withdraw',{member:select.value});
  };
  el('start').onclick = () => mutate('start');
  el('addresses').onchange = invitation; el('manual').oninput = invitation;
  if (eventId) {
    el('title').textContent = '加入拳赛'; el('enter').textContent = '进入房间';
    if (localStorage.getItem('guobao_event_'+eventId) && !params.has('new')) {
      post('state').then(next => {render(next);timer=setTimeout(refresh,1600);}).catch(e => {
        if (e.message !== '请先加入赛事') {
          message(e.message);
          if (localStorage.getItem(hostSlot) === eventId) { el('again').hidden=false; el('entry').append(el('again')); }
        }
      });
    }
  }
})();
