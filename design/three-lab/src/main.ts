import { BoardRenderer } from './renderer';
import { ConsoleRenderer } from './console-renderer';
import { CARD_ART } from './card-art';
import type { Action, Match, Preview, View, Motion } from './types';

const E = window.GuobaoEngine;
const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const paths: Record<string, string> = { unit: 'assets/parts-step.png', spell: 'assets/parts-boost.png', replace: 'assets/parts-replace.png', summon: 'assets/parts-overdrive.png' };
const cardArt = Object.fromEntries(window.FlowData.cards.map(card => [card.id, CARD_ART[card.id] || card.art || paths[card.type]]));
const hand = el('hand'), status = el('status'), wireInput = el<HTMLSelectElement>('wire'), scenarioInput = el<HTMLSelectElement>('scenario');
const confirmButton = el<HTMLButtonElement>('confirm'), cancelButton = el<HTMLButtonElement>('cancel');
let renderer: BoardRenderer, consoleRenderer:ConsoleRenderer, match: Match, selected = -1, tile = -1, preview: Preview | null = null, wire = '', timer = 0, generation = 0, mode = 'card', diagnosticsTimer = 0;
let consoleArt:Record<string,HTMLImageElement>={};
let inspecting = false;
let replay: { id: string; title: string; motion: Motion } | null = null, replayView: View | null = null;
let endingKey = '', reactionTimers: number[] = [];
const isReduced = () => el<HTMLInputElement>('motion').checked || matchMedia('(prefers-reduced-motion:reduce)').matches;
const own = () => replayView || match.view(0);
const publicView = () => replayView || match.view(-1);
const canAct = () => { const v = own(); return !replay && v.phase === 'playing' && v.turn === 0; };
function rangeMarkup(cid: string, activeWire = '',facing=1) {
  const card = E.cards[cid], y = activeWire ? [[activeWire === 'up' ? -1 : 1, 1]] : card.Y, r = card.R;
  return '<span class="hand-range" aria-hidden="true">' + Array.from({ length: 25 }, (_, i) => { const dr = Math.floor(i / 5) - 2, dc = i % 5 - 2, isY = y.some(p => p[0] === dr && p[1]*facing === dc), isR = r.some(p => p[0] === dr && p[1]*facing === dc);return '<i class="' + (i === 12 ? 'origin' : isY && isR ? 'both' : isY ? 'extend' : isR ? 'effect' : '') + '"></i>'; }).join('') + '</span>';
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
  const inspector=el<HTMLDialogElement>('card-inspector');if(inspector.open&&inspector.dataset.snapshot!==v.id+':'+v.revision)inspector.close();
  el('scores').innerHTML = '<svg class="score-spines" aria-hidden="true"><path/><path/></svg>' + lanes.map((lane, row) => lane.map((value, side) => {
    const base=v.lanes[row][side],delta=value-base,comparison=value===lane[1-side]?'平分':value>lane[1-side]?'领先':'落后';
    return '<b class="lane-value '+(side===0?'warm':'cool')+(value>lane[1-side]?' winning':'')+'" data-row="'+row+'" data-side="'+side+'" data-value="'+value+'" data-base="'+base+'" aria-label="'+(side===0?'左':'右')+'方第'+(row+1)+'路威力'+value+'，'+comparison+(delta?'，当前'+base+'，预演'+(delta>0?'增加':'减少')+Math.abs(delta):'')+'"><span class="lane-number">'+value+'</span><span class="lane-delta"'+(delta?'':' hidden')+'>'+base+'<span aria-hidden="true"> → </span>'+value+'</span><i class="lane-indicator" aria-hidden="true"></i></b>';
  }).join('')).join('');
  const phase=replay?'公开回放':v.phase==='ended'?'终局':preview?'预演':v.phase==='animating'?'结算中':v.lesson?'训练':v.turn===0?'你的回合':'电脑回合';
  el('lab-phase').textContent=phase;el('lab').dataset.preview=String(!!preview);
  layoutScores();
  renderer.sync(publicView(), preview, legalTiles());
  paintFighters(publicView());
  hand.innerHTML = (v.hand || []).map((cid, hi) => { const c = E.cards[cid]; return '<button class="lab-hand-card' + (hi === selected ? ' is-selected' : '') + '" data-hi="' + hi + '" aria-pressed="' + (hi === selected) + '" ' + (playable ? '' : 'disabled') + ' title="' + esc(window.CardCopy.text(c)) + '"><span class="lab-hand-art"><img src="' + esc(cardArt[cid] || paths[c.type]) + '" alt="">' + rangeMarkup(cid, hi === selected ? wire : '') + '</span><strong>' + esc(c.name) + '</strong><small>接口 ' + c.rank + ' · 威力 ' + (hi === selected && wire ? c.power - 1 : c.power) + '</small></button>'; }).join('');
  const cid = v.hand?.[selected]; wireInput.hidden = mode !== 'card' || !cid || !['c04', 'c08'].includes(cid);
  confirmButton.disabled = !playable || tile < 0; cancelButton.disabled = mode === 'card' && selected < 0;
  confirmButton.textContent=mode==='ability'?'确认绝技':mode==='windup'?'确认起势':'确认部署';
  el<HTMLButtonElement>('ability').hidden = !!v.lesson; el<HTMLButtonElement>('windup').hidden = !!v.lesson; el<HTMLButtonElement>('pass').hidden = !!v.lesson;
  el<HTMLButtonElement>('ability').disabled = !playable || !E.abilityOptions(v, 0).length; el<HTMLButtonElement>('windup').disabled = !playable || !E.windupOptions(v, 0).length;
  el<HTMLButtonElement>('pass').disabled = !playable;
  el('ability').textContent=v.abilitySpent?.[0]?'绝技已用':'绝技';el('windup').textContent=v.windupSpent?.[0]?'起势已用':'起势';el('ability').setAttribute('aria-pressed',String(mode==='ability'));el('windup').setAttribute('aria-pressed',String(mode==='windup'));
  if (replay) status.textContent = '公开动作回放 · ' + replay.title + ' · 可从场景设置重播';
  else if (v.lesson?.completed) status.textContent = v.lesson.success ? '这一手，接通了。可重开或切换局面。' : '再试一次，留意布线方向。';
  else if (v.phase === 'ended') status.textContent = '终局 ' + v.result?.total.join(' : ') + ' · 仅自由试打，不发成长奖励';
  else if (v.phase === 'animating') status.textContent = '结算中';
  else if (v.turn === 1) status.textContent = '电脑行动';
  else if (tile >= 0) status.textContent = '预演 · 再点同一格或确认部署，Esc取消';
  else if (mode === 'ability') status.textContent = '选择绝技目标 · 占整回合，不抽牌';
  else if (mode === 'windup') status.textContent = '选择起势入口';
  else status.textContent = v.lesson?.prompt || '选牌，再点棋盘预演 · 再点当前格确认';
  el('hand-count').textContent=String(v.hand?.length||0).padStart(2,'0')+' 张';
  el('selected-name').textContent=cid?E.cards[cid].name:mode==='ability'?'角色绝技':mode==='windup'?'起势':replay?'公开动作回放':v.phase==='ended'?'对局结束':'待选部件';
  el('selected-stats').textContent=cid?'接口 '+E.cards[cid].rank+' / 威力 '+(wire?E.cards[cid].power-1:E.cards[cid].power):'';
  el('card-effect').textContent = cid ? window.CardCopy.text(E.cards[cid]) : mode==='ability'?'选择可用目标，预演绝技结果后确认。':mode==='windup'?'选择起势入口，预演后确认。':replay?replay.title:v.phase==='ended'?'三路威力已结算，可再来一局或从设置切换局面。':'选中左侧手牌，查看部件功能与作用范围。';
  syncConsole();
  if (!replay && v.phase === 'ended' && v.result && endingKey !== v.id) showEnding(v);
}
function syncConsole(){
  if(!consoleRenderer||!match&&!replayView)return;
  consoleRenderer.fighterLighting(publicView().fighters);
  const tone=el<HTMLSelectElement>('screen-tone').value;document.body.dataset.screenTone=tone;
  consoleRenderer.sync((own().hand||[]).map((cid,hi)=>({card:E.cards[cid],image:consoleArt[cid]||consoleArt[E.cards[cid].type],selected:hi===selected,wire:hi===selected?wire:''})),{tone,opacity:Number(el<HTMLInputElement>('screen-opacity').value)/100,quality:el<HTMLSelectElement>('quality').value,reduced:isReduced()});
}
function layoutScores() {
  const rect=el('lab').getBoundingClientRect(),anchors:[number,number][][]=[[],[]];
  el('scores').querySelectorAll<HTMLElement>('[data-row]').forEach(node=>{
    const row=Number(node.dataset.row),side=Number(node.dataset.side),p=renderer.laneScreen(row,side),x=p.x-rect.left,y=p.y-rect.top;
    node.style.left=x+'px';node.style.top=y+'px';anchors[side][row]=[x,y];
  });
  // 只沿两侧仪表背面连接装配脊梁，不跨越任何棋格。
  el('scores').querySelectorAll('path').forEach((path,side)=>{
    const points=anchors[side];if(points.length!==3)return;
    let d='M '+points.map(([x,y])=>x+' '+y).join(' L ');
    points.forEach(([x,y],row)=>{const edge=renderer.tileScreen(row*5+(side===0?0:4)),next=renderer.tileScreen(row*5+(side===0?1:3)),rim=edge.x+(edge.x-next.x)*.68;d+=' M '+x+' '+y+' L '+(rim-rect.left)+' '+y;});
    path.setAttribute('d',d);
  });
  layoutFeet();
}
function layoutFeet(){
  const feet:Record<string,number[][]>={linjin:[[14.16,96.16],[84.86,99.67]],baici:[[26.66,97.92],[76.76,92.77]],youzhun:[[19.43,98.24],[81.84,99.15]],lishan:[[21.78,98.70],[75.34,98.37]]};
  document.querySelectorAll<HTMLElement>('.lab-fighter').forEach(figure=>{if(figure.dataset.model==='ready')return;const image=figure.querySelector('img')!,points=feet[figure.dataset.fighter||'linjin'];if(!image.naturalWidth||!figure.clientWidth)return;const scale=Math.min(figure.clientWidth/image.naturalWidth,figure.clientHeight/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale,mirror=image.style.getPropertyValue('--facing')==='-1';
    points.forEach((point,i)=>{let shadow=figure.querySelector<HTMLElement>('[data-foot="'+i+'"]');if(!shadow){shadow=document.createElement('i');shadow.className='lab-foot';shadow.dataset.foot=String(i);figure.appendChild(shadow);}shadow.style.left=(figure.clientWidth-w)/2+(mirror?100-point[0]:point[0])/100*w+'px';shadow.style.top=(figure.clientHeight-h)/2+point[1]/100*h+'px';shadow.style.width=w*.17+'px';shadow.style.height=Math.max(6,w*.035)+'px';});
  });
}
function schedule() {
  clearTimeout(timer); const token = generation, v = own();
  if (v.phase === 'animating') timer = window.setTimeout(() => { if (token !== generation) return; match.finish(); paint(); schedule(); }, isReduced() ? 150 : 950);
  else if (v.phase === 'playing' && v.turn === 1) timer = window.setTimeout(() => { if (token !== generation) return; const action = match.chooseAction(1), response = match.act(1, action, own().revision); if (response.ok) { if (response.motion) {renderer.motion(response.motion);characterMotion(response.motion);} paint(); schedule(); } else status.textContent = response.error || '行动未完成'; }, 450);
}
function perform(action: Action) {
  if (!canAct()) return false;
  const response = match.act(0, action, own().revision); if (!response.ok) { status.textContent = response.error || '此操作不可用'; return false; }
  resetSelection(); if (response.motion) {renderer.motion(response.motion);characterMotion(response.motion);} paint(); schedule(); return true;
}
function pick(ti: number) {
  if (!legalTiles().includes(ti)) {const view=publicView(),entry=view.board[ti];if(entry?.card){const c=E.cards[entry.card.cid];el('inspector-title').textContent=c.name;el('inspector-body').innerHTML='<div class="lab-hand-art inspector-art"><img src="'+esc(cardArt[c.id]||paths[c.type])+'" alt="">'+rangeMarkup(c.id,entry.card.wire||'',entry.card.owner===0?1:-1)+'</div><p>牌主：'+(entry.card.owner===0?'左方':'右方')+' · 威力 '+entry.card.power+'</p><p>接口：'+(entry.owner<0?'中立':entry.owner===0?'左方':'右方')+' '+entry.pawns+'级</p><p>'+esc(window.CardCopy.text(c))+'</p><a href="help.html#card-'+c.id+'" target="_blank">完整规则</a>';const dialog=el<HTMLDialogElement>('card-inspector');dialog.dataset.snapshot=view.id+':'+view.revision;dialog.showModal();}return false;}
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
  resetSelection(); selected = hi; paint();
  const button=hand.querySelector<HTMLElement>('.is-selected');
  if(button){
    const tray=hand.getBoundingClientRect(),card=button.getBoundingClientRect();
    if(card.left<tray.left)hand.scrollLeft+=card.left-tray.left;
    else if(card.right>tray.right)hand.scrollLeft+=card.right-tray.right;
  }
  el('viewport').focus({preventScroll:true}); return true;
}
function paintFighters(view: View) {
  const facings: Record<string,number> = {linjin:1,baici:-1,youzhun:1,lishan:-1};
  const installed = window.GuobaoPresentation.installed(view,E.cards);
  ['.lab-left','.lab-right'].forEach((selector,side) => { const figure = document.querySelector<HTMLElement>(selector)!,fighter=window.FlowData.fighters.find(f=>f.id===view.fighters[side])||window.FlowData.fighters[side],image=figure.querySelector('img')!;
    if(image.getAttribute('src')!==fighter.art){image.onload=layoutFeet;image.src=fighter.art;}
    image.style.setProperty('--facing',String((side===0?1:-1)===facings[fighter.id]?1:-1));
    el(side===0?'fighter-name-left':'fighter-name-right').textContent=fighter.name;
    figure.dataset.fighter=fighter.id;figure.style.setProperty('--recoil',(side===0?-5:5)+'px');figure.style.setProperty('--strike',(side===0?4:-4)+'px');let rig=document.getElementById('fighter-rig-'+side);if(!rig){rig=document.createElement('span');rig.id='fighter-rig-'+side;rig.className='avatar-rig';rig.setAttribute('aria-hidden','true');el(side===0?'fighter-name-left':'fighter-name-right').parentElement!.appendChild(rig);}
    rig.innerHTML=installed[side].lanes.map(n=>'<i class="'+(n?'lit':'')+'" style="--installed:'+n+'"></i>').join('')+'<b class="'+(installed[side].cores?'lit':'')+'"></b>';
  });
  layoutFeet();
  syncFighterModels();
}
function syncFighterModels(){
  if(!renderer)return;
  renderer.fighterStatus().forEach((slot,side)=>{
    const figure=document.querySelector<HTMLElement>(side===0?'.lab-left':'.lab-right')!;
    if(figure.dataset.model===slot.status&&figure.dataset.modelId===slot.id)return;
    figure.dataset.modelId=slot.id;
    figure.dataset.model=slot.status;
    const name=el(side===0?'fighter-name-left':'fighter-name-right').parentElement!;
    let badge=name.querySelector<HTMLElement>('.fighter-model-status');
    if(!badge){badge=document.createElement('small');badge.className='fighter-model-status';name.appendChild(badge);}
    badge.textContent=slot.status==='ready'?'':slot.status==='failed'?'立绘回退':'模型载入中';
    badge.hidden=slot.status==='ready';
    name.dataset.model=slot.status;
    if(slot.status==='ready')figure.querySelectorAll('.lab-foot').forEach(foot=>foot.remove());
  });
}
function characterMotion(motion: Motion) {
  const token=generation;window.GuobaoPresentation.reactions(motion,E.cards).forEach((reaction,side)=>{const figure=document.querySelector<HTMLElement>(side===0?'.lab-left':'.lab-right')!;figure.dataset.action=reaction;reactionTimers.push(window.setTimeout(()=>{if(token===generation)delete figure.dataset.action;},900));});
}
function showEnding(view: View) {
  endingKey=view.id;const finale=window.GuobaoPresentation.finale(view),panel=el('ending');panel.hidden=false;panel.dataset.variant=String(finale.variant);el('ending-score').textContent=view.result!.total.join(' : ');el('ending-title').textContent=view.result!.winner<0?'不分胜负':view.result!.winner===0?'左方胜出':'右方胜出';
  document.querySelectorAll<HTMLElement>('.lab-fighter').forEach((f,i)=>f.dataset.finale=finale.poses[i]);
}
function inspectBay(ti:number|null){
  inspecting=ti!==null;renderer.inspect(ti);
  document.body.classList.toggle('inspecting',inspecting);
  el('inspect').textContent=inspecting?'返回全盘':'近看接口';
}
function start(scenario = scenarioInput.value) {
  if(inspecting)inspectBay(null);
  generation++; clearTimeout(timer); renderer.reset(); resetSelection();
  reactionTimers.forEach(clearTimeout);reactionTimers=[];endingKey='';el('ending').hidden=true;document.querySelectorAll<HTMLElement>('.lab-fighter').forEach(f=>{delete f.dataset.action;delete f.dataset.finale;});
  replay = null; replayView = null;
  if (scenario.startsWith('replay:')) {
    replay = window.ThreeLabReplays.find(x => x.id === scenario.slice(7)) || null;
    if (replay) { const item = replay, token = generation; scenarioInput.value = scenario; replayView = JSON.parse(JSON.stringify(item.motion.before)); paint();
      timer = window.setTimeout(() => { if (token !== generation) return; replayView = JSON.parse(JSON.stringify(item.motion.after)); renderer.motion(item.motion); characterMotion(item.motion); paint(); }, 350); return; }
  }
  scenarioInput.value = scenario;
  const showHandPorts=scenario==='hand-ports',ai=scenario==='ai'||showHandPorts;
  // 740 的正常起手包含三级牌「三叉接口」。
  match = E.create(ai ? { seed: showHandPorts?740:731, fighters: [el<HTMLSelectElement>('fighter-left').value,el<HTMLSelectElement>('fighter-right').value] } : { practice: scenario, seed: 731 });
  if (ai) { match.act(0, { type: 'ready' }); match.act(1, { type: 'ready' }); }
  if(!showHandPorts||!select(own().hand?.findIndex(id=>E.cards[id].rank===3)??-1))paint();
  schedule();
}
function options() {
  document.body.classList.toggle('reduce-motion', isReduced());
  renderer.options(el<HTMLSelectElement>('quality').value, isReduced(), el<HTMLInputElement>('glow').checked);
  renderer.lighting(Number(el<HTMLInputElement>('exposure').value) / 100, Number(el<HTMLInputElement>('fx-strength').value) / 100, el<HTMLInputElement>('particles').checked);
  const background=el<HTMLSelectElement>('background').value;document.body.dataset.background=background;renderer.lightPreset(background);
  syncConsole();
  el('performance').hidden = !el<HTMLInputElement>('diagnostics').checked;
}
function fallback(message: string) { el('fallback-message').textContent = message; el('fallback').hidden = false;el('restore-graphics').hidden=!renderer; }
async function init() {
  const urls = { ...paths, ...cardArt }, loaded = new Map(await Promise.all([...new Set(Object.values(urls))].map(path => new Promise<[string, HTMLImageElement]>((resolve, reject) => { const img = new Image(); img.onload = () => resolve([path, img]); img.onerror = () => reject(Error('部件素材未能载入，请从客厅服务的HTTP地址打开此页。')); img.src = path; }))));
  await Promise.all([document.fonts.load('18px Guobao'), document.fonts.load('20px Doto')]);
  renderer = new BoardRenderer(el('viewport'), E.cards, Object.fromEntries(Object.entries(urls).map(([key, url]) => [key, loaded.get(url)!]))); renderer.onPick = pick; renderer.onFailure = fallback; renderer.onLayout = layoutScores;
  consoleArt=Object.fromEntries(Object.entries(urls).map(([key,url])=>[key,loaded.get(url)!]));
  consoleRenderer=new ConsoleRenderer(document.querySelector<HTMLElement>('.lab-dock')!);
  consoleRenderer.onFailure=()=>fallback('控制台图形中断，可恢复图形继续当前对局。');
  consoleRenderer.onRestored=()=>{el('fallback').hidden=true;syncConsole();};
  el('viewport').addEventListener('lab-restored', () => { el('fallback').hidden = true; paint(); });
  hand.addEventListener('click', event => { const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-hi]'); if (button) select(Number(button.dataset.hi)); });
  confirmButton.onclick = commit; cancelButton.onclick = () => { resetSelection(); paint(); };
  wireInput.onchange = () => { wire = wireInput.value; const old = tile; tile = -1; if (old >= 0) pick(old); else paint(); };
  scenarioInput.onchange = () => start(); el('restart').onclick = () => start();
  const settings=el<HTMLDetailsElement>('lab-settings'),quickSettings=el('quick-settings');
  quickSettings.onclick=()=>{settings.open=!settings.open;if(settings.open)settings.querySelector('summary')!.focus();};
  settings.ontoggle=()=>quickSettings.setAttribute('aria-expanded',String(settings.open));
  ['fighter-left','fighter-right'].forEach(id=>el(id).onchange=()=>start('ai'));
  el('ending-again').onclick=()=>start('ai');el('ending-skip').onclick=()=>{document.querySelectorAll<HTMLElement>('.lab-fighter').forEach(f=>delete f.dataset.finale);};
  el('inspect').onclick = () => {
    if(inspecting){inspectBay(null);return;}
    const board=preview?.board??publicView().board;
    let best=12,level=0;
    board.forEach((cell,i)=>{if(!cell.card&&cell.pawns>level){best=i;level=cell.pawns;}});
    inspectBay(tile>=0?tile:best);
  };
  ['quality', 'motion', 'glow', 'diagnostics', 'exposure', 'fx-strength', 'particles','background','screen-tone','screen-opacity'].forEach(id => el(id).onchange = options);
  ['exposure', 'fx-strength','screen-opacity'].forEach(id => el(id).oninput = options);
  el('ability').onclick = () => { resetSelection(); mode = 'ability'; paint(); }; el('windup').onclick = () => { resetSelection(); mode = 'windup'; paint(); };
  el('pass').onclick = () => { if (confirm('轮空本回合？双方连续轮空将结算。')) perform({ type: 'pass' }); };
  el('inspector-close').onclick=()=>el<HTMLDialogElement>('card-inspector').close();
  el('restore-graphics').onclick = () => {if(renderer.isContextLost())renderer.context()?.restoreContext();if(consoleRenderer.audit().contextLost)consoleRenderer.context()?.restoreContext();};
  document.addEventListener('keydown', event => {
    if ((event.target as HTMLElement).matches('input,select') || !el('fallback').hidden || el<HTMLDialogElement>('card-inspector').open) return;
    if (event.key === 'Escape') { resetSelection(); paint(); }
    if (event.key === 'Enter' && document.activeElement === el('viewport')) { event.preventDefault(); commit(); }
    if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(event.key) && document.activeElement === el('viewport')) { const legal = legalTiles(); if (!legal.length) return; event.preventDefault(); const direction = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1, index = legal.indexOf(tile), next = legal[(index + direction + legal.length) % legal.length]; tile = -1; pick(next); }
  });
  matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change', options);
  diagnosticsTimer = window.setInterval(() => { syncFighterModels(); if (!el('performance').hidden) { const d = renderer.diagnostics(); el('performance').textContent = '帧间隔 ' + d.averageMs.toFixed(1) + 'ms · draw ' + d.calls + ' · 粒子 ' + d.activeParticles + '/640 · DPR ' + d.pixelRatio; } }, 250);
  window.ThreeLab = { getView: () => own(), getPublicView: () => publicView(), getPreview: () => preview, select, pick, commit, start, cancel: () => { resetSelection(); paint(); }, tileScreen: (ti: number) => renderer.tileScreen(ti), tileCorners: (ti: number) => renderer.tileCorners(ti), diagnostics: () => renderer.diagnostics(), geometryAudit: () => renderer.geometryAudit(), surfaceAudit: () => renderer.surfaceAudit(), interfaceAudit: () => renderer.interfaceAudit(), feedbackAudit: () => renderer.feedbackAudit(), consoleAudit: () => consoleRenderer.audit(), fighterAudit: () => renderer.fighterAudit(), loseConsoleContext: () => consoleRenderer.context()?.loseContext(), loseContext: () => renderer.context()?.loseContext(), restoreContext: () => renderer.context()?.restoreContext(), get ready() { return renderer.surfaceAudit().markings.loaded === 5 && consoleRenderer.audit().faceTextureLoaded && consoleRenderer.audit().glassPanes > 0; } };
  const params=new URLSearchParams(location.search),scenario=params.get('scenario');
  window.ThreeLab.energyAudit=()=>({board:renderer.energyAudit(),console:consoleRenderer.energyAudit()});
  window.ThreeLab.cardDeviceAudit=()=>renderer.cardDeviceAudit();
  if(scenario&&[...scenarioInput.options].some(option=>option.value===scenario))scenarioInput.value=scenario;
  options();start();
  const bay=params.get('bay');
  if(bay!==null&&/^(?:[0-9]|1[0-4])$/.test(bay))inspectBay(Number(bay));
}
window.addEventListener('pagehide', () => { generation++; clearTimeout(timer); reactionTimers.forEach(clearTimeout); clearInterval(diagnosticsTimer); renderer?.dispose();consoleRenderer?.dispose(); });
init().catch(error => fallback(error.message || '此设备暂不能创建WebGL2画面，请使用正式入口。'));
