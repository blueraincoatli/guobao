import { BoardRenderer } from './renderer';
import type { Action, Match, Preview, View } from './types';

const E = window.GuobaoEngine;
const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const paths: Record<string, string> = { unit: 'assets/parts-step.png', spell: 'assets/parts-boost.png', replace: 'assets/parts-replace.png', summon: 'assets/parts-overdrive.png' };
const cardArt = Object.fromEntries(window.FlowData.cards.map(card => [card.id, card.art || paths[card.type]]));
const hand = el('hand'), status = el('status'), wireInput = el<HTMLSelectElement>('wire'), scenarioInput = el<HTMLSelectElement>('scenario');
const confirmButton = el<HTMLButtonElement>('confirm'), cancelButton = el<HTMLButtonElement>('cancel');
let renderer: BoardRenderer, match: Match, selected = -1, tile = -1, preview: Preview | null = null, wire = '', timer = 0, generation = 0, mode = 'card', diagnosticsTimer = 0;
let inspecting = false;
const isReduced = () => el<HTMLInputElement>('motion').checked || matchMedia('(prefers-reduced-motion:reduce)').matches;
const own = () => match.view(0);
const canAct = () => { const v = own(); return v.phase === 'playing' && v.turn === 0; };
function rangeMarkup(cid: string, activeWire = '') {
  const card = E.cards[cid], y = activeWire ? [[activeWire === 'up' ? -1 : 1, 1]] : card.Y, r = card.R;
  return '<span class="hand-range" aria-hidden="true">' + Array.from({ length: 25 }, (_, i) => { const dr = Math.floor(i / 5) - 2, dc = i % 5 - 2, isY = y.some(p => p[0] === dr && p[1] === dc), isR = r.some(p => p[0] === dr && p[1] === dc);return '<i class="' + (i === 12 ? 'origin' : isY && isR ? 'both' : isY ? 'extend' : isR ? 'effect' : '') + '"></i>'; }).join('') + '</span>';
}
function legalTiles() {
  if (!canAct()) return [];
  const v = own();
  if (mode === 'ability') return E.abilityOptions(v, 0);
  if (mode === 'windup') return E.windupOptions(v, 0).map(x => x.ti);
  const cid = v.hand?.[selected]; return cid ? v.board.map((_, ti) => ti).filter(ti => E.legal(v, 0, cid, ti)) : [];
}
function resetSelection() { selected = tile = -1; preview = null; mode = 'card'; wire = ''; wireInput.value = ''; }
function paint() {
  const v = own(), lanes = preview?.lanes || v.lanes, playable = canAct();
  el('scores').innerHTML = lanes.map((lane, i) => '<b class="lane-value warm" data-row="' + i + '" data-side="0" aria-label="左方第' + (i + 1) + '路威力' + lane[0] + '">' + lane[0] + '</b><b class="lane-value cool" data-row="' + i + '" data-side="1" aria-label="右方第' + (i + 1) + '路威力' + lane[1] + '">' + lane[1] + '</b>').join('');
  layoutScores();
  renderer.sync(match.view(-1), preview, legalTiles());
  hand.innerHTML = (v.hand || []).map((cid, hi) => { const c = E.cards[cid]; return '<button class="lab-hand-card' + (hi === selected ? ' is-selected' : '') + '" data-hi="' + hi + '" aria-pressed="' + (hi === selected) + '" ' + (playable ? '' : 'disabled') + ' title="' + esc(window.CardCopy.text(c)) + '"><span class="lab-hand-art"><img src="' + esc(cardArt[cid] || paths[c.type]) + '" alt="">' + rangeMarkup(cid, hi === selected ? wire : '') + '</span><strong>' + esc(c.name) + '</strong><small>接口 ' + c.rank + ' · 威力 ' + (hi === selected && wire ? c.power - 1 : c.power) + '</small></button>'; }).join('');
  const cid = v.hand?.[selected]; wireInput.hidden = mode !== 'card' || !cid || !['c04', 'c08'].includes(cid);
  confirmButton.disabled = !playable || tile < 0; cancelButton.disabled = mode === 'card' && selected < 0;
  el<HTMLButtonElement>('ability').hidden = !!v.lesson; el<HTMLButtonElement>('windup').hidden = !!v.lesson; el<HTMLButtonElement>('pass').hidden = !!v.lesson;
  el<HTMLButtonElement>('ability').disabled = !playable || !E.abilityOptions(v, 0).length; el<HTMLButtonElement>('windup').disabled = !playable || !E.windupOptions(v, 0).length;
  el<HTMLButtonElement>('pass').disabled = !playable;
  if (v.lesson?.completed) status.textContent = v.lesson.success ? '这一手，接通了。可重开或切换局面。' : '再试一次，留意布线方向。';
  else if (v.phase === 'ended') status.textContent = '终局 ' + v.result?.total.join(' : ') + ' · 仅自由试打，不发成长奖励';
  else if (v.phase === 'animating') status.textContent = '结算中';
  else if (v.turn === 1) status.textContent = '电脑行动';
  else if (tile >= 0) status.textContent = '预演 · 再点同一格或确认部署，Esc取消';
  else if (mode === 'ability') status.textContent = '选择绝技目标 · 占整回合，不抽牌';
  else if (mode === 'windup') status.textContent = '选择起势入口';
  else status.textContent = v.lesson?.prompt || '选牌，再点棋盘预演 · 再点当前格确认';
  el('card-effect').textContent = cid ? window.CardCopy.text(E.cards[cid]) : '';
}
function layoutScores() { const rect = el('lab').getBoundingClientRect(); el('scores').querySelectorAll<HTMLElement>('[data-row]').forEach(node => { const p = renderer.laneScreen(Number(node.dataset.row), Number(node.dataset.side)); node.style.left = p.x - rect.left + 'px'; node.style.top = p.y - rect.top + 'px'; }); }
function schedule() {
  clearTimeout(timer); const token = generation, v = own();
  if (v.phase === 'animating') timer = window.setTimeout(() => { if (token !== generation) return; match.finish(); paint(); schedule(); }, isReduced() ? 150 : 950);
  else if (v.phase === 'playing' && v.turn === 1) timer = window.setTimeout(() => { if (token !== generation) return; const action = match.chooseAction(1), response = match.act(1, action, own().revision); if (response.ok) { if (response.motion) renderer.motion(response.motion); paint(); schedule(); } else status.textContent = response.error || '行动未完成'; }, 450);
}
function perform(action: Action) {
  if (!canAct()) return false;
  const response = match.act(0, action, own().revision); if (!response.ok) { status.textContent = response.error || '此操作不可用'; return false; }
  resetSelection(); if (response.motion) renderer.motion(response.motion); paint(); schedule(); return true;
}
function pick(ti: number) {
  if (!legalTiles().includes(ti)) return false;
  if (tile === ti) return commit();
  tile = ti;
  if (mode === 'ability') preview = E.previewAbility(own(), 0, ti);
  else if (mode === 'windup') preview = null;
  else preview = E.previewView(own(), 0, own().hand![selected], ti, wire);
  paint(); return true;
}
function commit() {
  if (tile < 0) return false;
  return perform(mode === 'ability' ? { type: 'ability', ti: tile } : mode === 'windup' ? { type: 'windup', ti: tile } : { type: 'place', hi: selected, ti: tile, wire });
}
function select(hi: number) {
  if (!canAct() || !Number.isInteger(hi) || hi < 0 || hi >= own().hand!.length) return false;
  resetSelection(); selected = hi; paint(); return true;
}
function start(scenario = scenarioInput.value) {
  generation++; clearTimeout(timer); renderer.reset(); resetSelection();
  scenarioInput.value = scenario; match = E.create(scenario === 'ai' ? { seed: 731, fighters: ['linjin', 'baici'] } : { practice: scenario, seed: 731 });
  if (scenario === 'ai') { match.act(0, { type: 'ready' }); match.act(1, { type: 'ready' }); }
  paint(); schedule();
}
function options() {
  document.body.classList.toggle('reduce-motion', isReduced());
  renderer.options(el<HTMLSelectElement>('quality').value, isReduced(), el<HTMLInputElement>('glow').checked);
  renderer.lighting(Number(el<HTMLInputElement>('exposure').value) / 100, Number(el<HTMLInputElement>('fx-strength').value) / 100, el<HTMLInputElement>('particles').checked);
  el('performance').hidden = !el<HTMLInputElement>('diagnostics').checked;
}
function fallback(message: string) { el('fallback-message').textContent = message; el('fallback').hidden = false; }
async function init() {
  const urls = { ...paths, ...cardArt }, loaded = new Map(await Promise.all([...new Set(Object.values(urls))].map(path => new Promise<[string, HTMLImageElement]>((resolve, reject) => { const img = new Image(); img.onload = () => resolve([path, img]); img.onerror = () => reject(Error('部件素材未能载入，请从客厅服务的HTTP地址打开此页。')); img.src = path; }))));
  await Promise.all([document.fonts.load('18px Guobao'), document.fonts.load('20px Doto')]);
  renderer = new BoardRenderer(el('viewport'), E.cards, Object.fromEntries(Object.entries(urls).map(([key, url]) => [key, loaded.get(url)!]))); renderer.onPick = pick; renderer.onFailure = fallback; renderer.onLayout = layoutScores;
  el('viewport').addEventListener('lab-restored', () => { el('fallback').hidden = true; paint(); });
  hand.addEventListener('click', event => { const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-hi]'); if (button) select(Number(button.dataset.hi)); });
  confirmButton.onclick = commit; cancelButton.onclick = () => { resetSelection(); paint(); };
  wireInput.onchange = () => { wire = wireInput.value; const old = tile; tile = -1; if (old >= 0) pick(old); else paint(); };
  scenarioInput.onchange = () => start(); el('restart').onclick = () => start();
  el('inspect').onclick = () => { inspecting = !inspecting; renderer.inspect(inspecting ? (tile >= 0 ? tile : 12) : null); document.body.classList.toggle('inspecting', inspecting); el('inspect').textContent = inspecting ? '返回全盘' : '近看接口'; };
  ['quality', 'motion', 'glow', 'diagnostics', 'exposure', 'fx-strength', 'particles'].forEach(id => el(id).onchange = options);
  ['exposure', 'fx-strength'].forEach(id => el(id).oninput = options);
  el('ability').onclick = () => { resetSelection(); mode = 'ability'; paint(); }; el('windup').onclick = () => { resetSelection(); mode = 'windup'; paint(); };
  el('pass').onclick = () => { if (confirm('轮空本回合？双方连续轮空将结算。')) perform({ type: 'pass' }); };
  el('restore-graphics').onclick = () => renderer.context()?.restoreContext();
  document.addEventListener('keydown', event => {
    if ((event.target as HTMLElement).matches('input,select') || !el('fallback').hidden) return;
    if (event.key === 'Escape') { resetSelection(); paint(); }
    if (event.key === 'Enter' && document.activeElement === el('viewport')) { event.preventDefault(); commit(); }
    if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(event.key) && document.activeElement === el('viewport')) { const legal = legalTiles(); if (!legal.length) return; event.preventDefault(); const direction = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1, index = legal.indexOf(tile), next = legal[(index + direction + legal.length) % legal.length]; tile = -1; pick(next); }
  });
  matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change', options);
  diagnosticsTimer = window.setInterval(() => { if (!el('performance').hidden) { const d = renderer.diagnostics(); el('performance').textContent = '帧间隔 ' + d.averageMs.toFixed(1) + 'ms · draw ' + d.calls + ' · 粒子 ' + d.activeParticles + '/640 · DPR ' + d.pixelRatio; } }, 500);
  window.ThreeLab = { getView: () => own(), getPublicView: () => match.view(-1), getPreview: () => preview, select, pick, commit, start, cancel: () => { resetSelection(); paint(); }, tileScreen: (ti: number) => renderer.tileScreen(ti), diagnostics: () => renderer.diagnostics(), geometryAudit: () => renderer.geometryAudit(), loseContext: () => renderer.context()?.loseContext(), restoreContext: () => renderer.context()?.restoreContext(), ready: true };
  const query = new URLSearchParams(location.search).get('scenario'); if (query && ['wiring', 'counter', 'recycle', 'ai'].includes(query)) scenarioInput.value = query;
  options(); start();
}
window.addEventListener('pagehide', () => { generation++; clearTimeout(timer); clearInterval(diagnosticsTimer); renderer?.dispose(); });
init().catch(error => fallback(error.message || '此设备暂不能创建WebGL2画面，请使用正式入口。'));
