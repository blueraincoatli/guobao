import { inRing } from './fighter-sound';
import { createWireDrag } from './wire-drag';
import { BoardRenderer } from './renderer';
import { AiTurn } from './ai-turn';
import { ConsoleRenderer } from './console-renderer';
import { CARD_ART } from './card-art';
import { FighterLight } from './fighter-light';
import { Knockout } from './knockout';
import { renderScores } from './score-count';
import { FighterMoves, idleOutlines, staticFeet } from './fighter-moves';
import { streetBout, streetResult, fighterInfo, abilityInfo, fightPortrait } from './street';
import type { Move } from './fighter-duel';
import { readSolo, soloMatch, forgetSolo } from './solo-save';
import { showLogs } from './match-log';
import { openingControls, showInitiative } from './opening';
import { lineup, reviewHand, type Encounter, type Lineup, type PlayMode } from './setup';
import type { RoomSession } from './room';
import { gameAssets, prepareBattleAssets, loadStage, finishLoading, nextPaint } from './battle-loading';
import type { Launch } from './entry';
import type { Side, Action, Match, Preview, View, Motion } from './types';

const E = window.GuobaoEngine;
const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const paths: Record<string, string> = { unit: 'assets/parts-step.png', spell: 'assets/parts-boost.png', replace: 'assets/parts-replace.png', summon: 'assets/parts-overdrive.png' };
const cardArt = Object.fromEntries(window.FlowData.cards.map(card => [card.id, CARD_ART[card.id] || card.art || paths[card.type]]));
let battleAssets:Awaited<ReturnType<typeof prepareBattleAssets>>;
const wireDrag=createWireDrag(i=>renderer.tileScreen(i),direction=>{
  if(!canAct()||tile<0)return;
  wireInput.value=direction;
  wireInput.dispatchEvent(new Event('change'));
});
const hand = el('hand'), status = el('status'), wireInput = el<HTMLSelectElement>('wire'), scenarioInput = el<HTMLSelectElement>('scenario');
const confirmButton = el<HTMLButtonElement>('confirm'), cancelButton = el<HTMLButtonElement>('cancel');
let renderer: BoardRenderer, consoleRenderer:ConsoleRenderer, match: Match, selected = -1, tile = -1, preview: Preview | null = null, wire = '', timer = 0, generation = 0, mode = 'card', diagnosticsTimer = 0;
let consoleArt:Record<string,HTMLImageElement>={};
let inspecting = false, keyboardTile = -1;
let scoreMotion:Motion|null=null, scoreTimer=0;
let aiTurn:AiTurn;
let shieldMotion:Motion|null=null;
function playMotion(motion:Motion, landed=false){
  shieldMotion=motion.preview.blocked?.length?motion:null;
  window.GuobaoSound.motion(motion, isReduced() ? .10 : .31);
  renderer.motion(motion,landed);characterMotion(motion);
  clearTimeout(scoreTimer);scoreMotion=isReduced()?null:motion;
  if(scoreMotion)scoreTimer=window.setTimeout(()=>{
    scoreMotion=null;
    if(publicView().id!==motion.after.id || publicView().revision!==motion.after.revision)return;
    for(const gauge of el('scores').querySelectorAll<HTMLElement>('[data-row]')){
      const row=Number(gauge.dataset.row),side=Number(gauge.dataset.side);
      if(motion.before.lanes[row][side]===motion.after.lanes[row][side])continue;
      const number=gauge.querySelector('.lane-number')!;
      number.textContent=String(motion.after.lanes[row][side]);
      number.toggleAttribute('data-long',number.textContent.length>2);
      gauge.classList.add('settled');
    }
  },310);
}
let replay: { id: string; title: string; motion: Motion } | null = null, replayView: View | null = null;
let endingKey = '', reactionTimers: number[] = [];
const isReduced = () => el<HTMLInputElement>('motion').checked || matchMedia('(prefers-reduced-motion:reduce)').matches;
const fighterLight = new FighterLight(el('viewport'));
const knockout = new Knockout(fighterLight, el('viewport'));
const fighterMoves = new FighterMoves();
document.addEventListener('visibilitychange', () => fighterLight.wake());
let resume:ReturnType<typeof readSolo>=null;
let playMode: PlayMode | 'scenario' = 'scenario';
let teams: Lineup[] = [];
let encounter: Encounter | undefined;
let seat: Side = 0, passingDevice = false;
let room: RoomSession | undefined;
const own = () => room?.view || replayView || match.view(passingDevice ? -1 : seat);
const publicView = () => room?.publicView || replayView || match.view(-1);
const canAct = () => {
  const v = own();
  return !passingDevice && !replay && (!room || room.player && room.connected) && v.phase === 'playing' && v.turn === seat;
};
function turnLabel(v: View) {
  if (v.paused || (room && room.client.status !== 'connected')) return '等待重连';
  if (v.phase === 'swap') return '等待出阵';
  if (passingDevice) return '交接中';
  if (room && !room.connected) return '提交中';
  if(room && !room.player)return (v.turn?'右席':'左席')+' · '+v.names[v.turn]+'行动';
  if (playMode === 'shared') return (v.turn ? '右席' : '左席') + '行动';
  if (v.turn === seat) return '你的回合';
  return room ? '对手回合' : '电脑回合';
}
// 按公开回合显示行动方。自己的席位、起手顺序和上次出拳方都不能代表当前回合。
function actingSide(v: View) {
  return v.phase==='playing' && !replay && !passingDevice && !v.paused && (!room || room.connected)
    ? v.turn : undefined;
}
function rangeMarkup(cid: string, activeWire = '',facing=1) {
  const card = E.cards[cid], y = activeWire ? [[activeWire === 'up' ? -1 : 1, 1]] : card.Y, r = card.R;
  return '<span class="hand-range" aria-hidden="true">' + Array.from({ length: 25 }, (_, i) => { const dr = Math.floor(i / 5) - 2, dc = i % 5 - 2, isY = y.some(p => p[0] === dr && p[1]*facing === dc), isR = r.some(p => p[0] === dr && p[1]*facing === dc);return '<i class="' + (i === 12 ? 'origin' : isY && isR ? 'both' : isY ? 'extend' : isR ? 'effect' : '') + '"></i>'; }).join('') + '</span>';
}
function legalTiles() {
  if (!canAct()) return [];
  const v = own();
  if (mode === 'ability') return E.abilityOptions(v, seat);
  if (mode === 'reconnect') return E.reconnectOptions(v, seat);
  const cid = v.hand?.[selected]; return cid ? v.board.map((_, ti) => ti).filter(ti => E.legal(v, seat, cid, ti)) : [];
}
function resetSelection() { keyboardTile = selected = tile = -1; el('board-cursor').hidden=true; preview = null; mode = 'card'; wire = ''; wireInput.value = ''; }
function paint() {
  const v = own(), lanes = preview?.lanes || v.lanes, playable = canAct();
  const inspector=el<HTMLDialogElement>('card-inspector');if(inspector.open&&inspector.dataset.snapshot!==v.id+':'+v.revision)inspector.close();
  el('scores').innerHTML = '<svg class="score-spines" aria-hidden="true"><path/><path/></svg>' + lanes.map((lane, row) => lane.map((value, side) => {
    const base=v.lanes[row][side],delta=value-base,comparison=value===lane[1-side]?'平分':value>lane[1-side]?'领先':'落后';
    const shown=scoreMotion?.after.id===v.id && scoreMotion.after.revision===v.revision?scoreMotion.before.lanes[row][side]:base;
    return '<b class="lane-value '+(side===0?'warm':'cool')+(base>v.lanes[row][1-side]?' winning':'')+(delta?' projected':'')+'" data-row="'+row+'" data-side="'+side+'" data-value="'+value+'" data-base="'+base+'" aria-label="'+(side===0?'左':'右')+'方第'+(row+1)+'路威力'+value+'，'+comparison+(delta?'，当前'+base+'，预演'+(delta>0?'增加':'减少')+Math.abs(delta):'')+'"><span class="lane-number"'+(String(shown).length>2?' data-long':'')+'>'+shown+'</span><i class="lane-indicator" aria-hidden="true"></i></b>';
  }).join('')).join('');
  const actor=actingSide(v), lab=el('lab'), phase=el('lab-phase');
  const title=replay?'公开回放':v.phase==='ended'?'终局':v.phase==='animating'?'结算中':turnLabel(v);
  if(phase.textContent!==title)phase.textContent=title;
  const context=actor===undefined?'':preview?'预演':v.lesson?'训练':'';
  if(context)phase.dataset.context=context;
  else delete phase.dataset.context;
  if(actor===undefined)delete lab.dataset.turn;
  else lab.dataset.turn=String(actor);
  lab.dataset.preview=String(!!preview);
  const blocked=preview ? preview.blocked :
    shieldMotion?.after.id===v.id && shieldMotion.after.revision===v.revision ? shieldMotion.preview.blocked : undefined;
  el('protected-interfaces').innerHTML = (preview?.board || v.board).map((cell, i) =>
    cell.reconnectGuard === undefined ? '' : '<span class="interface-guard" data-guard-tile="' + i + '" aria-label="应急接口保护">护</span>'
  ).join('') + (blocked||[]).map(hit=>{
    const label=hit.kind==='destroy'?'免疫摧毁':'抵挡 '+hit.amount;
    const phase=preview?'preview':'commit';
    return '<span class="shield-block" data-block-tile="'+hit.ti+'" data-phase="'+phase+'" aria-label="'+'上中下'[Math.floor(hit.ti/5)]+'路屏蔽生效，'+label+'">'+
      '<svg viewBox="0 0 20 22" aria-hidden="true"><path d="M10 1 18 4V10Q18 16 10 21Q2 16 2 10V4Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 5 14 6.5V10Q14 14 10 16Z" fill="currentColor"/></svg>'+label+'</span>';
  }).join('');
  battleAssets.request([...(v.hand || []), ...(preview?.board || v.board).flatMap(cell=>cell.card?[cell.card.cid]:[])]);
  renderer.sync(publicView(), preview, legalTiles());
  paintFighters(publicView());
  layoutScores();
  hand.innerHTML = (v.hand || []).map((cid, hi) => {
    const card = E.cards[cid], active = hi === selected, wiring = active ? wire : '';
    const power = wiring ? card.power - 1 : card.power;
    const gauge = card.type === 'spell' ? 'I/O' : String(power);
    return `<button class="lab-hand-card${active ? ' is-selected' : ''}" data-hi="${hi}" aria-pressed="${active}"
      ${playable ? '' : 'disabled'} title="${esc(window.CardCopy.text(card))}">
      <span class="lab-hand-art"><img src="${esc(cardArt[cid] || paths[card.type])}" alt="">${rangeMarkup(cid, wiring, seat ? -1 : 1)}</span>
      <strong style="--name-length:${card.name.length}">${esc(card.name)}</strong>
      <span class="hand-gauge" aria-hidden="true" style="--gauge-length:${gauge.length}">${esc(gauge)}</span>
      <small>接口 ${card.rank} · 威力 ${power}</small></button>`;
  }).join('');
  const cid = v.hand?.[selected]; const canWire = playable && mode==='card' && !!cid && ['c04','c08'].includes(cid);
  wireInput.hidden = !canWire || tile>=0;
  const targets = canWire && tile>=0 ? [{index:tile,direction:''}] : [];
  if(targets.length && cid){
    for(const direction of ['up','down']){
      const index=E.previewView(v,seat,cid,tile,direction)?.expanded[0];
      if(index!==undefined)targets.push({index,direction});
    }
  }
  wireDrag.show(targets,wire);
  confirmButton.disabled = !playable || tile < 0; cancelButton.disabled = mode === 'card' && selected < 0;
  const ability = abilityInfo(v.fighters[seat]);
  const remaining = E.reconnectLimit - (v.reconnectSpent?.[seat] ?? 0);
  const abilityAvailable = playable && E.abilityOptions(v, seat).length > 0;
  const reconnectAvailable = playable && E.reconnectOptions(v, seat).length > 0;
  const actionState = (used: boolean, available: boolean, active: boolean, unavailable: string) => {
    if (used) return '本局已用尽';
    if (v.phase === 'ended') return '对局结束';
    if (replay) return '回放中';
    if (!playable) return '等待己方回合';
    if (active) return '选择目标 · 再点取消';
    return available ? '点击选择目标' : unavailable;
  };
  el('tactical-actions').hidden = !!v.lesson;
  el('tactical-owner').textContent = (window.FlowData.fighters.find(f => f.id === v.fighters[seat])?.name ?? '己方') + ' · 回合操作';
  const watching = !!room && !room.player;
  document.body.classList.toggle('public-projection',watching);
  for(const [side,id] of ['fighter-name-left','fighter-name-right'].entries()){
    const badge=el(id).parentElement!.querySelector('small')!;
    const named=!!room || playMode!=='scenario';
    badge.classList.toggle('player-badge',named);
    badge.title=badge.textContent=named?v.names[side]:(side?'02':'01');
    el(id).parentElement!.classList.toggle('acting-seat',actor===side);
  }
  el('spectator-skills').hidden = !watching;
  el('tactical-actions').querySelector<HTMLElement>('.tactical-buttons')!.hidden = watching;
  if (watching) {
    el('tactical-owner').textContent = '公共观战屏';
    el('spectator-skills').replaceChildren(...v.fighters.map((id, i) => {
      const line = document.createElement('div');
      const name = fighterInfo(id)!.name;
      line.textContent = (i ? '右席 ' : '左席 ') + name + ' · ' + abilityInfo(id).name + (v.abilitySpent?.[i] ? ' 0/1' : ' 1/1') + ' · 接入 ' + (E.reconnectLimit - (v.reconnectSpent?.[i] || 0)) + '/' + E.reconnectLimit;
      return line;
    }));
  }
  const reconnectButton = el<HTMLButtonElement>('reconnect');
  reconnectButton.hidden = !!v.lesson;
  reconnectButton.disabled = !reconnectAvailable;
  const reconnectCount = remaining + '/' + E.reconnectLimit;
  const reconnectState = actionState(remaining <= 0, reconnectAvailable, mode === 'reconnect', '无部署落点时可用');
  reconnectButton.dataset.spent = String(remaining <= 0);
  reconnectButton.setAttribute('aria-pressed', String(mode === 'reconnect'));
  reconnectButton.title = '剩余 ' + reconnectCount + ' · ' + reconnectState + '。有己方在场牌及部署手牌，但无合法部署或换装落点时可用；空接口等级不足也可用。可选中立或敌方未受保护的空格，建立己方二级接口。占一回合，不抽牌。';
  confirmButton.textContent=mode==='ability'?'确认绝技':mode==='reconnect'?'确认接入':'确认部署';
  el<HTMLButtonElement>('ability').hidden = !!v.lesson; el<HTMLButtonElement>('pass').hidden = !!v.lesson;
  el<HTMLButtonElement>('ability').disabled = !abilityAvailable;
  el<HTMLButtonElement>('pass').disabled = !playable;
  const abilityCount = v.abilitySpent?.[seat] ? '0/1' : '1/1';
  const abilityState = actionState(!!v.abilitySpent?.[seat], abilityAvailable, mode === 'ability', '暂无可用目标');
  el('ability').textContent = ability.name;
  el('ability').dataset.spent = String(!!v.abilitySpent?.[seat]);
  el('ability').title = '绝技剩余 ' + abilityCount + ' · ' + abilityState + '。' + ability.text + ' 占一回合，不抽牌。';
  el('ability').setAttribute('aria-pressed',String(mode==='ability'));
  if (replay) status.textContent = '公开动作回放 · ' + replay.title + ' · 可从场景设置重播';
  else if (v.lesson?.completed) status.textContent = v.lesson.success ? '训练完成' : '再试一次';
  else if (v.phase === 'ended') status.textContent = '终局 ' + v.result?.total.join(' : ') + (playMode==='challenge'?' · 街区对战':'');
  else if (v.phase === 'animating') status.textContent = '结算中';
  else if (!playable) status.textContent = turnLabel(v);
  else if (tile >= 0 && blocked?.length) {
    const hit=blocked[0], name=E.cards[v.board[hit.ti].card!.cid].name;
    status.textContent=blocked.length>1?blocked.length+' 张牌触发屏蔽，威力不变':
      '上中下'[Math.floor(hit.ti/5)]+'路'+name+(hit.kind==='destroy'?'免疫摧毁':'抵挡 '+hit.amount+' 点伤害');
  }
  else if (tile >= 0) status.textContent = '预演';
  else if (mode === 'ability') status.textContent = '选择绝技目标 · 占整回合，不抽牌';
  else if (mode === 'reconnect') status.textContent = '选择空格预演接入 · 占一回合，不抽牌';
  else if (selected < 0 && !reconnectButton.disabled) status.textContent = '已无部署落点，可使用应急接入';
  else status.textContent = v.lesson?.prompt || (v.trainingMap && v.trainingMap.title+' · 你的回合') || '选牌，再点棋盘预演 · 再点当前格确认';
  el('selected-name').textContent=cid?E.cards[cid].name:mode==='ability'?ability.name:mode==='reconnect'?'应急接入':replay?'公开动作回放':v.phase==='ended'?'对局结束':'待选部件';
  el('selected-stats').textContent=cid?'接口 '+E.cards[cid].rank+' / 威力 '+(wire?E.cards[cid].power-1:E.cards[cid].power):mode==='ability'?'剩余 '+abilityCount:mode==='reconnect'?'剩余 '+reconnectCount:'';
  el('card-effect').textContent = cid ? window.CardCopy.text(E.cards[cid]) : mode==='ability'?ability.text:mode==='reconnect'?'恢复己方 '+E.reconnectLevel+' 级接口，保护至你下次行动结束。':replay?replay.title:v.phase==='ended'?'三路威力已结算，可再来一局或从设置切换局面。':'选中左侧手牌，查看部件功能与作用范围。';
  const last=playable && !cid && mode==='card' ? aiTurn.last : undefined;
  el('selected-name').classList.toggle('last-action',!!last);
  if(last){
    el('selected-name').textContent='电脑'+last.verb+' · '+last.name;
    el('selected-stats').textContent=last.location;
    el('card-effect').textContent=last.detail;
  }
  syncConsole();
  if (!replay && v.phase === 'ended' && (v.result || v.lesson?.completed) && endingKey !== v.id) showEnding(v);
  // 先由计分接过背景声，再释放对局。避免同一帧先停播、再从第一小节重放。
  inRing(!v.paused&&(v.phase==='playing'||v.phase==='animating'));
  if(v.online && v.phase==='ended'){
    room?.updateRematch(v);
    const note=el('ending-record'),rank=v.ladder?.ranks?.[v.seat!];
    note.hidden=false;
    note.textContent=rank?'在线天梯 · '+rank.score+' 分（'+(rank.delta>0?'+':'')+rank.delta+'）':
      v.ladder?.message || (v.ranked?'天梯结算中…':'友谊赛 · 不计排名');
  }
}
function syncConsole(){
  if(!consoleRenderer||!match&&!replayView&&!room?.publicView)return;
  consoleRenderer.fighterLighting(publicView().fighters);
  const tone=el<HTMLSelectElement>('screen-tone').value;document.body.dataset.screenTone=tone;
  consoleRenderer.sync((own().hand||[]).map((cid,hi)=>({card:E.cards[cid],owner:seat,facing:seat ? -1 : 1,image:consoleArt[cid]||consoleArt[E.cards[cid].type],selected:hi===selected,wire:hi===selected?wire:''})),{tone,opacity:Number(el<HTMLInputElement>('screen-opacity').value)/100,quality:el<HTMLSelectElement>('quality').value,reduced:isReduced()});
}
function layoutScores() {
  wireDrag.layout();
  aiTurn.layout();
  const rect=el('lab').getBoundingClientRect(),anchors:[number,number][][]=[[],[]];
  const scores = el('scores'), rail = el('protected-interfaces').parentElement!;
  const zoomed = el('viewport').dataset.zoomed === 'true';
  el('board-reset-zoom').hidden = !zoomed;
  const viewport = el('viewport').getBoundingClientRect();
  const actor = document.querySelector<HTMLElement>('.lab-fighter')!.getBoundingClientRect();
  rail.style.clipPath = zoomed ? 'inset('+Math.max(0,actor.bottom-rect.top+4)+'px 0 '+Math.max(0,rect.bottom-viewport.bottom)+'px 0)' : '';
  const dimensions = getComputedStyle(rail);
  rail.querySelectorAll<HTMLElement>('[data-block-tile]').forEach(badge=>{
    const ti=Number(badge.dataset.blockTile),point=renderer.tileScreen(ti);
    const [a,b,,d]=renderer.tileCorners(ti);
    badge.style.left=point.x-rect.left+'px';
    badge.style.top=point.y-rect.top-(d.y-a.y)*.16+'px';
    badge.style.fontSize=Math.max(10,Math.min(18,(b.x-a.x)*.15))+'px';
  });
  const halfWidth = parseFloat(dimensions.getPropertyValue('--gauge-width')) / 2;
  const halfHeight = parseFloat(dimensions.getPropertyValue('--gauge-height')) / 2;
  el('protected-interfaces').querySelectorAll<HTMLElement>('[data-guard-tile]').forEach(badge => {
    const point = renderer.tileScreen(Number(badge.dataset.guardTile));
    badge.style.left = point.x - rect.left + 'px';
    badge.style.top = point.y - rect.top + 'px';
  });
  scores.querySelectorAll<HTMLElement>('[data-row]').forEach(node=>{
    const row=Number(node.dataset.row),side=Number(node.dataset.side),p=renderer.laneScreen(row,side,halfWidth),x=p.x-rect.left,y=p.y-rect.top;
    node.style.left=x+'px';node.style.top=y+'px';anchors[side][row]=[x,y];
  });
  // 只沿两侧仪表背面连接装配脊梁，不跨越任何棋格。
  el('scores').querySelectorAll('path').forEach((path,side)=>{
    const points=anchors[side];if(points.length!==3)return;
    let d='M '+points.map(([x,y])=>x+' '+y).join(' L ');
    points.forEach(([x,y],row)=>{const edge=renderer.tileScreen(row*5+(side===0?0:4)),next=renderer.tileScreen(row*5+(side===0?1:3)),rim=edge.x+(edge.x-next.x)*.68;d+=' M '+x+' '+y+' L '+(rim-rect.left)+' '+y;});
    path.setAttribute('d',d);
  });
  // 横屏按待机轮廓让开两侧仪表，竖屏人物在棋盘上方独立排列。
  document.querySelectorAll<HTMLElement>('.lab-fighter').forEach((figure, side) => {
    if (!anchors[side].length || !figure.clientHeight) return;
    if (matchMedia('(orientation:portrait)').matches) {
      figure.style.removeProperty('--fighter-width-limit');
      figure.style.removeProperty('left');
      figure.style.removeProperty('right');
      return;
    }
    const box = figure.getBoundingClientRect(), floor = box.bottom - rect.top;
    const outline = idleOutlines[figure.dataset.fighter || 'linjin'];
    const facing = figure.querySelector('img')!.style.getPropertyValue('--facing') !== '-1';
    const inward = (side===0)===facing ? outline.right : outline.left;
    const outward = (side===0)===facing ? outline.left : outline.right;
    // 静态立绘与待机姿势共用站姿轮廓；透明画布边缘无需给仪表让位。
    const outerReach = Math.max(...outward);
    const edges = anchors[side].map(([x,y]) => ({
      edge: (side === 0 ? x : rect.width-x) - halfWidth - 4,
      top: y-halfHeight,
      bottom: y+halfHeight,
    }));
    const maxCenter = (height:number) => Math.min(...edges.map(({edge,top,bottom}) => {
      let reach = 0;
      inward.forEach((width,band) => {
        const low = band/inward.length, high = band===inward.length-1 ? 1.04 : (band+1)/inward.length;
        if (floor-high*height < bottom && floor-low*height > top) reach = Math.max(reach,width);
      });
      return reach ? edge-reach*height : rect.width;
    }));
    // 双方使用共同的目标比例；宽肩、窄腰、抬手等轮廓分别按实际高度避让。
    const targetReach = .22;
    let heightLimit = Math.min(box.height, ...edges.map(({edge,bottom}) =>
      Math.max((edge-8)/(2*targetReach), (floor-bottom-4)/1.04)));
    while (heightLimit > 1 && outerReach*heightLimit+8 > maxCenter(heightLimit)) heightLimit--;
    const widthLimit = heightLimit >= box.height ? rect.width : Math.max(1, Math.floor(heightLimit/1.5));
    figure.style.setProperty('--fighter-width-limit', widthLimit+'px');
    const width = figure.getBoundingClientRect().width, height = Math.min(width*1.5,box.height);
    const center = Math.max(outerReach*height+8, Math.min(width/2,maxCenter(height)));
    figure.style.setProperty(side===0?'left':'right', (center-width/2)+'px');
  });
  if (!matchMedia('(orientation:portrait)').matches) {
    const figures = Array.from(document.querySelectorAll<HTMLElement>('.lab-fighter'));
    const white = figures.find(figure => figure.dataset.fighter === 'baici');
    const opponent = figures.find(figure => figure !== white);
    if (white && opponent && opponent.dataset.fighter !== 'baici') {
      const box = white.getBoundingClientRect(), other = opponent.getBoundingClientRect();
      const height = Math.min(box.width*1.5,box.height), otherHeight = Math.min(other.width*1.5,other.height);
      const targetHeight = otherHeight*.92;
      if (height > targetHeight+2) {
        // 白瓷比男性对手略矮，保持脚底位置与站姿中心。
        white.style.setProperty('--fighter-width-limit', targetHeight/1.5+'px');
        const side = white.classList.contains('lab-left') ? 'left' : 'right';
        const width = white.getBoundingClientRect().width;
        white.style.setProperty(side, (parseFloat(white.style.getPropertyValue(side))+(box.width-width)/2)+'px');
      }
    }
  }
  layoutFeet();
}
function layoutFeet(){
  const feet=staticFeet;
  document.querySelectorAll<HTMLElement>('.lab-fighter').forEach(figure=>{const image=figure.querySelector('img')!,points=feet[figure.dataset.fighter||'linjin'];if(!image.naturalWidth||!figure.clientWidth)return;const scale=Math.min(figure.clientWidth/image.naturalWidth,figure.clientHeight/image.naturalHeight)*(Number.parseFloat(getComputedStyle(image).scale)||1),w=image.naturalWidth*scale,h=image.naturalHeight*scale,mirror=image.style.getPropertyValue('--facing')==='-1';
    points.forEach((point,i)=>{let shadow=figure.querySelector<HTMLElement>('[data-foot="'+i+'"]');if(!shadow){shadow=document.createElement('i');shadow.className='lab-foot';shadow.dataset.foot=String(i);figure.appendChild(shadow);}shadow.style.left=(figure.clientWidth-w)/2+(mirror?100-point[0]:point[0])/100*w+'px';shadow.style.top=figure.clientHeight-h+point[1]/100*h+'px';shadow.style.width=w*.17+'px';shadow.style.height=Math.max(6,w*.035)+'px';});
  });
}
function schedule() {
  clearTimeout(timer);
  const token=generation, v=publicView();
  if(v.phase==='animating'){
    timer=window.setTimeout(()=>{
      if(token!==generation)return;
      aiTurn.hide();
      match.finish(); updateSeat(); paint(); schedule();
    },isReduced()?150:950);
  }else if(playMode!=='shared' && v.phase==='playing' && v.turn===1){
    const stage=playMode==='challenge'?streetBout(encounter,v.fighters):null;
    const action=stage?window.GuobaoStreet.choose(match,stage.index)!:match.chooseAction(1);
    if(action.cid)battleAssets.warm([action.cid]);
    timer=window.setTimeout(()=>{
      if(token!==generation)return;
      aiTurn.play(v,action,()=>{
        if(token!==generation)return;
        const response=match.act(1,action,v.revision);
        if(!response.motion)aiTurn.hide();
        if(!response.ok){status.textContent=response.error||'行动未完成';return;}
        if(response.motion)playMotion(response.motion,action.type==='place');
        paint(); schedule();
      });
    },isReduced()?300:600);
  }
}
function showOpening(){
  const dialog=el<HTMLDialogElement>('local-opening');
  const apply=(action:Action)=>{
    const result=match.act(seat,action);
    if(!result.ok)return;
    dialog.close();dialog.replaceChildren();
    if(action.type==='ready')nextOpening();else {paint();showOpening();}
  };
  dialog.replaceChildren(openingControls(own(),apply));
  const ready=document.createElement('button');ready.textContent='确认出阵';ready.onclick=()=>apply({type:'ready'});
  dialog.append(ready);dialog.oncancel=e=>e.preventDefault();dialog.showModal();
}
function nextOpening(initial=false){
  const v=publicView();
  if(v.phase!=='swap'){updateSeat();paint();schedule();return;}
  const first=v.initiative?.first ?? 0;
  const next:Side=v.swapDone?.[first] ? (first===0 ? 1 : 0) : first;
  if(playMode==='shared' && (next!==seat || initial)){
    seat=next;hidePrivateHand();
  }else {seat=next;paint();showOpening();}
}
function hidePrivateHand(){
  passingDevice=true;resetSelection();
  showInitiative(el('handover'),publicView());
  el('handover-name').textContent='交给'+(seat?'右席':'左席')+' · '+window.FlowData.fighters.find(f=>f.id===publicView().fighters[seat])!.name;
  el<HTMLDialogElement>('handover').showModal();paint();
}
function updateSeat() {
  if (playMode !== 'shared') return;
  const v = publicView();
  if (v.phase === 'ended') { passingDevice = false; return; }
  if (v.phase !== 'playing' || v.turn === seat) return;
  passingDevice = true;
  seat = v.turn;
  showInitiative(el('handover'),v);
  resetSelection();
  el('handover-name').textContent = '交给' + (seat ? '右席' : '左席') + ' · ' + window.FlowData.fighters.find(f => f.id === v.fighters[seat])!.name;
  el<HTMLDialogElement>('handover').showModal();
}
function perform(action: Action) {
  if (!canAct()) return false;
  if (room) {
    if (!room.send(action)) return false;
    resetSelection(); paint(); return true;
  }
  const response = match.act(seat, action, own().revision); if (!response.ok) { status.textContent = response.error || '此操作不可用'; return false; }
  resetSelection(); if (response.motion) {playMotion(response.motion);} updateSeat(); paint(); schedule(); return true;
}
function describeTile(ti:number){
  const cell=publicView().board[ti];
  return ['上','中','下'][Math.floor(ti/5)]+'路第'+(ti%5+1)+'列，'+(cell.owner<0?'中立':cell.owner?'右方':'左方')+'接口'+cell.pawns+'级，'+(cell.card?E.cards[cell.card.cid].name+'威力'+cell.card.power:'空格');
}
function pick(ti: number) {
  if (!legalTiles().includes(ti)) {const view=publicView(),entry=view.board[ti];if(entry?.card){const c=E.cards[entry.card.cid];el('inspector-title').textContent=c.name;el('inspector-body').innerHTML='<div class="lab-hand-art inspector-art"><img src="'+esc(cardArt[c.id]||paths[c.type])+'" alt="">'+rangeMarkup(c.id,entry.card.wire||'',entry.card.owner===0?1:-1)+'</div><p>牌主：'+(entry.card.owner===0?'左方':'右方')+' · 威力 '+entry.card.power+(c.eff?.type==='grow'?' · 被动成长 +'+(entry.card.growth||0):'')+'</p><p>接口：'+(entry.owner<0?'中立':entry.owner===0?'左方':'右方')+' '+entry.pawns+'级</p><p>'+esc(window.CardCopy.text(c))+'</p><a href="help.html#card-'+c.id+'" target="_blank">完整规则</a>';const dialog=el<HTMLDialogElement>('card-inspector');dialog.dataset.snapshot=view.id+':'+view.revision;dialog.showModal();}return false;}
  if (tile === ti) return commit();
  if(wire && !E.previewView(own(),seat,own().hand![selected],ti,wire)?.expanded.length){
    wire=wireInput.value='';
  }
  tile = ti;
  if (mode === 'ability') preview = E.previewAbility(own(), seat, ti);
  else if (mode === 'reconnect') preview = E.previewReconnect(own(), seat, ti);
  else preview = E.previewView(own(), seat, own().hand![selected], ti, wire);
  el('board-announcement').textContent=describeTile(ti)+'。预演：'+(preview?.lanes.flatMap((lane,row)=>lane.flatMap((n,side)=>n!==own().lanes[row][side]?[(side?'右':'左')+'方'+['上','中','下'][row]+'路威力'+own().lanes[row][side]+'变为'+n]:[])).join('，')||'已选择目标');
  paint(); return true;
}
function commit() {
  if (tile < 0) return false;
  return perform(mode === 'card' ? { type: 'place', hi: selected, ti: tile, wire } : { type: mode, ti: tile });
}
function select(hi: number) {
  if (!canAct() || !Number.isInteger(hi) || hi < 0 || hi >= own().hand!.length) return false;
  window.GuobaoSound.play('tick');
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
  const facings: Record<string,number> = {linjin:1,baici:-1,youzhun:1,lishan:-1,hongling:-1,linghao:-1};
  const installed = window.GuobaoPresentation.installed(view,E.cards);
  ['.lab-left','.lab-right'].forEach((selector,side) => { const figure = document.querySelector<HTMLElement>(selector)!,fighter=fighterInfo(view.fighters[side])||window.FlowData.fighters[side],image=figure.querySelector('img')!;
    const src=fightPortrait(fighter.art);
    if(image.getAttribute('src')!==src){image.onload=layoutFeet;image.src=src;}
    const facing = (side === 0 ? 1 : -1) === facings[fighter.id] ? 1 : -1;
    image.style.setProperty('--facing', String(facing));
    el(side===0?'fighter-name-left':'fighter-name-right').textContent=fighter.name;
    figure.dataset.fighter=fighter.id;figure.dataset.model='portrait';figure.style.setProperty('--recoil',(side===0?-5:5)+'px');figure.style.setProperty('--strike',(side===0?4:-4)+'px');let rig=document.getElementById('fighter-rig-'+side);if(!rig){rig=document.createElement('span');rig.id='fighter-rig-'+side;rig.className='avatar-rig';rig.setAttribute('aria-hidden','true');el(side===0?'fighter-name-left':'fighter-name-right').parentElement!.appendChild(rig);}
    rig.innerHTML=installed[side].lanes.map(n=>'<i class="'+(n?'lit':'')+'" style="--installed:'+n+'"></i>').join('')+'<b class="'+(installed[side].cores?'lit':'')+'"></b>';
  });
  layoutFeet();
  fighterMoves.sync(view.fighters,isReduced(),actingSide(view));
}
function characterMotion(motion: Motion) {
  const actor = motion.placement.p;
  const reactions = window.GuobaoPresentation.reactions(motion, E.cards);
  const opponent = 1 - actor;
  const damage = reactions[opponent];
  const offensive = ['hit', 'remove', 'core-break'].includes(damage);
  const token = generation;
  reactionTimers.forEach(clearTimeout);
  reactionTimers = [];
  document.querySelectorAll<HTMLElement>('.lab-fighter').forEach((figure, side) => {
    figure.dataset.action = offensive ? (side === actor ? 'strike' : damage) : 'idle';
    reactionTimers.push(window.setTimeout(() => { delete figure.dataset.action; }, 900));
  });
  if (!offensive) return;
  const exchange = fighterMoves.attack(actor, damage);
  if (damage === 'core-break') void exchange.then(completed => {
    if (!completed || token !== generation) return;
    const phase = publicView().phase;
    if (phase === 'playing' || (replay && phase !== 'ended')) void fighterMoves.play(actor, 'taunt');
  });
}
function showEnding(view: View) {
  endingKey = view.id;
  const edit=el<HTMLAnchorElement>('ending-edit'), again=el<HTMLButtonElement>('ending-again');
  const panel=el('ending'), note=el('ending-record');
  const inStreet=playMode==='challenge' && !!encounter;
  const stage=inStreet?streetBout(encounter,view.fighters):null;
  el('ending-story').hidden=true;
  edit.classList.remove('street-next');
  el('ending-home').after(edit);
  const lesson=view.lesson;
  el('ending-replay').hidden=!!lesson || !view.result || view.result.winner<0;
  el('ending-log').hidden=!(playMode==='solo'||inStreet);
  edit.href='three-lab/index.html?'+(lesson?'menu=practice':inStreet?'menu=challenge':'edit='+(playMode==='shared'?'shared':'solo'));
  edit.textContent=lesson?'返回训练场':inStreet?'返回街区征战':'调整牌组';
  again.hidden=!!room && room.player && !view.online;
  if (view.online) {
    edit.href='/online.html';
    edit.textContent='返回双人房间';
  }
  again.textContent=lesson?(lesson.kind==='map'?'再战此图':lesson.kind==='puzzle'?'重试残局':'重试本课'):'再来一局';
  el('ending-score').hidden=el('ending-breakdown').hidden=!view.result;
  note.hidden=true;el('ending-collection').hidden=true;
  if(lesson){
    const reward=lesson.success?window.GuobaoProfile.finishTraining(lesson.id):'';
    el('ending-title').textContent=lesson.title+' · '+(lesson.success?'练习完成':view.result?.winner===-1?'平局':'再试一次');
    if(view.result){
      el('ending-score').textContent=view.result.total.join(' : ');
      renderScores(el('ending-breakdown'),view);
    }
    const summary=lesson.kind==='map'?'地图挑战不计入战绩和段位。':lesson.explain||lesson.prompt;
    note.textContent=reward?reward+'。 '+summary:summary;
    note.hidden=false;panel.hidden=false;return;
  }
  if(playMode==='solo' || inStreet){
    const npc=inStreet?encounter!.npc:window.GuobaoChallenges.findIndex(n=>n.fighter===view.fighters[1]);
    try{
      const rewarded=!!encounter?.campaign && (playMode==='solo' || inStreet);
      const campaign=window.GuobaoCampaign;
      const {tx,rank,progress}=window.GuobaoProfile.updateCampaign(c=>{
        const tx=campaign.recordSolo(c,view.id,npc,view.result!,rewarded,stage||undefined);
        return {tx,rank:rewarded?campaign.rankText(campaign.soloRank(c,view.id)):'',progress:stage?window.GuobaoStreet.progress(c,stage.hero):0};
      });
      const collection=el<HTMLAnchorElement>('ending-collection');
      collection.hidden=!tx.cards.length;
      if(tx.cards.length)collection.href='three-lab/index.html?menu=collection&card='+encodeURIComponent(tx.cards[0]);
      forgetSolo(view.id);
      if(stage)streetResult(stage,view,progress);
      const names=tx.cards.map(id=>E.cards[id]?.name || id);
      note.textContent=rewarded?rank+' · 信用点 +'+tx.dust+(names.length?' · 解锁 '+names.join('、'):''):'已记入战绩册';
    }catch(error){note.textContent='战绩保存失败：'+(error instanceof Error?error.message:String(error));}
    note.hidden=false;
  }
  const finale=window.GuobaoPresentation.finale(view);
  const {winner, total} = view.result!;
  panel.dataset.variant = String(finale.variant);
  el('ending-score').textContent = total.join(' : ');
  el('ending-title').textContent = winner < 0 ? '不分胜负' : (fighterInfo(view.fighters[winner])?.name || view.names[winner])+'胜出';
  if(view.online && winner>=0)el('ending-title').textContent=winner===view.seat?'你赢了':'惜败';
  renderScores(el('ending-breakdown'), view);
  document.querySelectorAll<HTMLElement>('.lab-fighter').forEach((f,i)=>f.dataset.finale=finale.poses[i]);
  fighterMoves.reset();
  if (isReduced() || view.lesson || view.rematch?.[view.seat!]) { panel.hidden = false; return; }
  knockout.play(view, () => {
    panel.hidden = false;
    (edit.classList.contains('street-next')?edit:again.hidden ? panel.querySelector('a')! : again).focus({preventScroll:true});
  });
}
function inspectBay(ti:number|null){
  inspecting=ti!==null;
  document.body.classList.toggle('inspecting',inspecting);
  renderer.inspect(ti);
  el('inspect').textContent=inspecting?'返回全盘':'近看接口';
}
function clearScene() {
  aiTurn.hide(); aiTurn.last=undefined;
  window.GuobaoSound.reset();
  clearTimeout(scoreTimer);scoreMotion=null;
  knockout.cancel();
  if(inspecting)inspectBay(null);
  generation++; clearTimeout(timer); renderer.reset(); resetSelection();
  fighterMoves.reset(true);
  reactionTimers.forEach(clearTimeout);reactionTimers=[];endingKey='';el('ending').hidden=true;document.querySelectorAll<HTMLElement>('.lab-fighter').forEach(f=>{delete f.dataset.action;delete f.dataset.finale;});
  replay = null; replayView = null; shieldMotion=null;
  el<HTMLDialogElement>('handover').close();el<HTMLDialogElement>('local-opening').close();
  passingDevice = false; seat = 0;
}
function start(scenario = scenarioInput.value) {
  if (room) return;
  const previous = scenario==='shared' && playMode==='shared' && match ? match.view(-1) : undefined;
  clearScene();
  const normal = scenario === 'solo' || scenario === 'shared' || scenario === 'challenge' && !!encounter;
  playMode = normal ? scenario as PlayMode : 'scenario';
  document.body.classList.toggle('seat-mode', playMode === 'shared');
  for (const id of ['fighter-left','fighter-right']) el(id).closest('label')!.hidden = normal;
  if (scenario.startsWith('replay:')) {
    replay = window.ThreeLabReplays.find(x => x.id === scenario.slice(7)) || null;
    if (replay) { const item = replay, token = generation; scenarioInput.value = scenario; replayView = JSON.parse(JSON.stringify(item.motion.before)); paint();
      timer = window.setTimeout(() => { if (token !== generation) return; replayView = JSON.parse(JSON.stringify(item.motion.after)); playMotion(item.motion); paint(); }, 350); return; }
  }
  scenarioInput.value = scenario;
  const showHandPorts=scenario==='hand-ports',blocked=scenario==='reconnect',ai=scenario==='ai'||showHandPorts||blocked;
  // 740 的正常起手包含三级牌「三叉接口」。
  if (normal) {
    const left = teams[0] || lineup(0);
    const right = teams[1] || (scenario === 'shared' || scenario === 'challenge' ? lineup(1) : {fighter:'baici',cards:window.GuobaoChallenges.find(n=>n.fighter==='baici')!.deck});
    el<HTMLSelectElement>('fighter-left').value = left.fighter;
    el<HTMLSelectElement>('fighter-right').value = right.fighter;
    if (![...scenarioInput.options].some(option => option.value === scenario)) scenarioInput.add(new Option(scenario === 'challenge' ? '街区对战' : scenario === 'shared' ? '双人同屏' : '单人对电脑', scenario));
    scenarioInput.value = scenario;
    if(playMode==='shared'){
      // 未结束时重新开局沿用先手，避免反复重抽。再战只轮换行动顺序。
      const initiative = previous && previous.phase!=='ended' ? previous.initiative : E.nextInitiative(previous);
      match=E.create({initiative,names:[0,1].map(side=>window.GuobaoProfile.playerName(side)),fighters:[left.fighter,right.fighter],decks:[left.cards,right.cards]});
    }
    else {
      match=soloMatch(scenario==='challenge'?'challenge':'solo',[left,right],battleAssets.status,encounter,resume||undefined);
      battleAssets.warm(right.cards);
    }
    if(resume){
      resume=null;
      if(publicView().phase==='swap'){
        if(!publicView().swapDone?.[1])match.act(1,{type:'ready'});
        nextOpening();return;
      }
      paint();schedule();return;
    }
    for(const side of [0,1] as const){
      if(!reviewHand[side] || side===1 && playMode!=='shared')match.act(side,{type:'ready'});
    }
    if(publicView().phase==='swap'){nextOpening(true);return;}
    paint(); schedule(); return;
  }
  // These two authored demonstrations rely on the original draw order and six legal placements.
  const demoDecks=(blocked||showHandPorts)?[
    ['c01','c01','c02','c34','c03','c39','c14','c09','c04','c06','c13','c38','c24','s02','c18'],
    ['c01','c04','c04','c03','c03','c25','c05','c05','c11','c12','c09','c06','c13','s02','s01']
  ]:undefined;
  const practiceParams=new URLSearchParams(location.search);
  const map=E.training.some(x=>x.id===scenario&&x.kind==='map');
  const player=map?window.GuobaoProfile.trainingDeck(practiceParams.get('slot')):null;
  match = E.create(ai ? { decks:demoDecks,seed: blocked?3:showHandPorts?740:731, fighters: [el<HTMLSelectElement>('fighter-left').value,el<HTMLSelectElement>('fighter-right').value] } : {
    practice:scenario,seed:map?undefined:731,
    ...(player?{decks:[player.cards,window.GuobaoCampaign.starter],names:[window.GuobaoProfile.playerName(0),'电脑'],
      fighters:[practiceParams.get('fighter')||lineup(0).fighter,'baici']}: {})
  });
  if (ai) { match.act(0, { type: 'ready' }); match.act(1, { type: 'ready' }); }
  if (blocked) {
    // 六手真实部署耗尽左方空接口，随后由玩家接管。
    const opening: [string, number, string?][] = [
      ['c14', 0], ['c25', 4], ['c02', 5], ['c04', 3, 'down'], ['c09', 10], ['c05', 7],
    ];
    for (const [cid, ti, direction] of opening) {
      const seat = publicView().turn, hi = match.view(seat).hand!.indexOf(cid);
      const played = match.act(seat, {type:'place', hi, ti, wire:direction});
      if (!played.ok) throw Error('封锁局面初始化失败：' + played.error);
      match.finish();
    }
  }
  if(!showHandPorts||!select(own().hand?.findIndex(id=>E.cards[id].rank===3)??-1))paint();
  schedule();
}
function options() {
  if (isReduced()) {knockout.finish();if(scoreMotion){clearTimeout(scoreTimer);scoreMotion=null;paint();}}
  document.body.classList.toggle('reduce-motion', isReduced());
  if (match || replayView || room?.publicView) paintFighters(publicView());
  el<HTMLButtonElement>('preview-move').disabled = isReduced();
  renderer.options(el<HTMLSelectElement>('quality').value, isReduced(), el<HTMLInputElement>('glow').checked);
  const strength = Number(el<HTMLInputElement>('fx-strength').value) / 100;
  const particles = el<HTMLInputElement>('particles').checked;
  fighterLight.setStrength(particles && !isReduced() ? Math.sqrt(strength) : 0);
  renderer.lighting(Number(el<HTMLInputElement>('exposure').value) / 100, strength, particles);
  const background=el<HTMLSelectElement>('background').value;document.body.dataset.background=background;renderer.lightPreset(background);
  syncConsole();
  el('performance').hidden = !el<HTMLInputElement>('diagnostics').checked;
}
function fallback(message: string) { finishLoading();el('reload-game').hidden=false;el('reload-game').onclick=()=>location.reload();el('fallback-message').textContent = message; el('fallback').hidden = false;el('restore-graphics').hidden=!(renderer?.isContextLost() || consoleRenderer?.audit().contextLost); }
// Build each context once. A fast click can join the same work at any stage.
let graphics:Promise<void> | undefined;
async function createGraphics(assets:ReturnType<typeof prepareBattleAssets>){
  el('lab').hidden=false;
  battleAssets=await assets;
  battleAssets.setRefresh(()=>{
    if(!renderer || !match && !room?.publicView && !replayView)return;
    renderer.sync(publicView(),preview,legalTiles());
    syncConsole();
  });
  consoleArt=battleAssets.images;
  loadStage(1);
  await nextPaint();
  performance.mark('guobao-webgl-start');
  renderer = new BoardRenderer(el('viewport'), E.cards, consoleArt);
  loadStage(2);
  await nextPaint();
  consoleRenderer=new ConsoleRenderer(document.querySelector<HTMLElement>('.lab-dock')!);
  loadStage(3);
  await nextPaint();
}

export async function preloadGraphics(){
  if(graphics)return;
  graphics=createGraphics(gameAssets().assets);
  try{
    await graphics;
    performance.mark('guobao-graphics-prepared');
    renderer.warmShaders();
  }catch(error){
    renderer?.dispose();
    consoleRenderer?.dispose();
    graphics=undefined;
    throw error;
  }
}

export async function init(launch:Launch) {
  const params = new URLSearchParams(location.search);
  const initialMode = launch.mode;
  teams=launch.teams;
  encounter=launch.encounter;
  resume=launch.resume;
  performance.mark('guobao-battle-start');
  const assets=()=>launch.room?.assets || (initialMode ? gameAssets().assets : prepareBattleAssets(cardArt,()=>{}));
  await (graphics??=createGraphics(assets()));
  aiTurn = new AiTurn(renderer,isReduced,()=>{
    if(inspecting)inspectBay(null);
    if(el('viewport').dataset.zoomed==='true')renderer.resetZoom();
  });
  renderer.onPick = pick; renderer.onFailure = fallback; renderer.onLayout = layoutScores;
  consoleRenderer.onFailure=()=>fallback('控制台图形中断，可恢复图形继续当前对局。');
  consoleRenderer.onRestored=()=>{el('fallback').hidden=true;syncConsole();};
  el('viewport').addEventListener('lab-restored', () => { el('fallback').hidden = true; paint(); });
  hand.addEventListener('click', event => { const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-hi]'); if (button) select(Number(button.dataset.hi)); });
  el('board-reset-zoom').onclick = () => renderer.resetZoom();
  confirmButton.onclick = commit; cancelButton.onclick = () => { resetSelection(); paint(); };
  wireInput.onchange = () => { wire = wireInput.value; const old = tile; tile = -1; if (old >= 0) pick(old); else paint(); };
  el('toggle-effect').onclick = () => {
    const toggle = el('toggle-effect');
    toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
    syncConsole();
  };
  let activeScenario='';
  const requestStart=(next:string)=>{
    if(!replay && match && own().phase!=='ended' && !confirm('离开当前对局并重新开始？')){
      scenarioInput.value=activeScenario;return;
    }
    start(next);activeScenario=scenarioInput.value;
  };
  scenarioInput.onchange=()=>requestStart(scenarioInput.value);
  el('restart').onclick=()=>requestStart(playMode==='scenario'?scenarioInput.value:playMode);
  const cover = el<HTMLDialogElement>('handover');
  cover.oncancel = event => event.preventDefault();
  el('take-seat').onclick = () => { passingDevice = false; cover.close(); paint(); if(publicView().phase==='swap')showOpening(); };
  const settings=el<HTMLDetailsElement>('lab-settings'),quickSettings=el('quick-settings');
  for(const button of settings.querySelectorAll<HTMLButtonElement>('.settings-section')){
    const section=el(button.getAttribute('aria-controls')!);
    button.onclick=()=>{section.hidden=!section.hidden;button.setAttribute('aria-expanded',String(!section.hidden));};
  }
  quickSettings.onclick=()=>{settings.open=!settings.open;if(settings.open)settings.querySelector('summary')!.focus();};
  settings.ontoggle=()=>quickSettings.setAttribute('aria-expanded',String(settings.open));
  ['fighter-left','fighter-right'].forEach(id => el(id).onchange = () => {requestStart('ai');if(match)el<HTMLSelectElement>(id).value=own().fighters[id==='fighter-left'?0:1];});
  el('ending-replay').onclick=()=>{
    const v=own();
    if(v.phase==='ended' && v.result && v.result.winner>=0)
      knockout.play(v,()=>el('ending-replay').focus({preventScroll:true}),true);
  };
  el('ending-again').onclick=()=>room ? room.restart() : start(own().lesson?.id || (playMode === 'scenario' ? 'ai' : playMode));
  el('ending-log').onclick=showLogs;
  el('preview-move').onclick = () => {
    const move = el<HTMLSelectElement>('sample-move').value;
    settings.open = false;
    if (move === 'taunt') void fighterMoves.play(0, 'taunt', false, true);
    else void fighterMoves.play(move==='0'?0:1, el<HTMLSelectElement>('impact-mode').value as Move);
  };
  for (const winner of [0,1] as const) {
    el('impact-end-'+winner).onclick = () => {
      if (isReduced()) return;
      settings.open = false;
      fighterMoves.reset();
      // 练习只试播影片，禁止向对局、战绩或玩家档案写入模拟胜负。
      knockout.play({...publicView(),result:{winner,total:[0,0]}},()=>{},true);
    };
  }
  el('inspect').onclick = () => {
    if(inspecting){inspectBay(null);return;}
    const board=preview?.board??publicView().board;
    let best=12,level=0;
    board.forEach((cell,i)=>{if(!cell.card&&cell.pawns>level){best=i;level=cell.pawns;}});
    inspectBay(tile>=0?tile:best);
  };
  ['quality', 'motion', 'glow', 'diagnostics', 'exposure', 'fx-strength', 'particles','background','screen-tone','screen-opacity'].forEach(id => el(id).onchange = options);
  ['exposure', 'fx-strength','screen-opacity'].forEach(id => el(id).oninput = options);
  for (const action of ['ability', 'reconnect']) {
    el(action).onclick = () => {
      const deselect = mode === action;
      resetSelection();
      if (!deselect) mode = action;
      paint();
    };
  }
  el('pass').onclick = () => {
    if (!canAct()) return;
    const snapshot = own();
    (window as Window & {openRegroup?: (v: View, submit: (a: Action)=>void)=>void}).openRegroup!(snapshot, action=>{
      if (own().id===snapshot.id && own().revision===snapshot.revision) perform(action);
    });
  };
  el('inspector-close').onclick=()=>el<HTMLDialogElement>('card-inspector').close();
  el('restore-graphics').onclick = () => {if(renderer.isContextLost())renderer.context()?.restoreContext();if(consoleRenderer?.audit().contextLost)consoleRenderer.context()?.restoreContext();};
  document.addEventListener('keydown', event => {
    if ((event.target as HTMLElement).matches('input,select') || !el('fallback').hidden || document.querySelector('dialog[open]') || !match && !room?.view && !replayView) return;
    if (event.key === 'Escape') { resetSelection(); paint(); }
    if(document.activeElement!==el('viewport'))return;
    if(event.key==='Enter'){
      event.preventDefault();
      if(keyboardTile>=0 && keyboardTile!==tile)pick(keyboardTile);else commit();
      return;
    }
    const offsets:Record<string,number[]>={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]};
    if(!offsets[event.key])return;
    event.preventDefault();
    const [dr,dc]=offsets[event.key],v=publicView();
    if(keyboardTile<0)keyboardTile=tile>=0?tile:legalTiles()[0]??0;
    else keyboardTile=Math.max(0,Math.min(2,Math.floor(keyboardTile/5)+dr))*5+Math.max(0,Math.min(4,keyboardTile%5+dc));
    if(tile!==keyboardTile){preview=null;tile=-1;paint();}
    const cell=v.board[keyboardTile],pos=renderer.tileScreen(keyboardTile),cursor=el('board-cursor');
    cursor.hidden=false;cursor.style.left=pos.x+'px';cursor.style.top=pos.y+'px';
    el('board-announcement').textContent=describeTile(keyboardTile)+(legalTiles().includes(keyboardTile)?'，可预演':cell.card?'，可查看':'');

  });
  matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change', options);
  diagnosticsTimer = window.setInterval(() => { if (!el('performance').hidden) { const d = renderer.diagnostics(); const timings=performance.getEntriesByType('measure');
    const peak=(prefix:string)=>{
      const durations=timings.filter(t=>t.name.startsWith(prefix)).map(t=>t.duration);
      return durations.length?Math.max(...durations).toFixed(1)+'ms':'—';
    };
    el('performance').textContent = '卡图最慢请求 '+peak('guobao-card-fetch:')+' · 载入后解码等待 '+peak('guobao-card-decode:')+' · 棋盘首帧提交 '+peak('guobao-webgl-first-frame')+' · 帧间隔 ' + d.averageMs.toFixed(1) + 'ms · draw ' + d.calls + ' · 粒子 ' + d.activeParticles + '/640 · DPR ' + d.pixelRatio; } }, 250);
  window.ThreeLab = { getView: () => room ? room.view : own(), getPublicView: () => room ? room.publicView : publicView(), getPreview: () => preview, select, pick, commit, start, cancel: () => { resetSelection(); paint(); }, tileScreen: (ti: number) => renderer.tileScreen(ti), tileCorners: (ti: number) => renderer.tileCorners(ti), diagnostics: () => renderer.diagnostics(), geometryAudit: () => renderer.geometryAudit(), surfaceAudit: () => renderer.surfaceAudit(), interfaceAudit: () => renderer.interfaceAudit(), feedbackAudit: () => renderer.feedbackAudit(), consoleAudit: () => consoleRenderer.audit(), fighterAudit: () => renderer.fighterAudit(), loseConsoleContext: () => consoleRenderer.context()?.loseContext(), loseContext: () => renderer.context()?.loseContext(), restoreContext: () => renderer.context()?.restoreContext(), get ready() { return renderer.surfaceAudit().markings.loaded === 5 && consoleRenderer.audit().faceTextureLoaded && (consoleRenderer.audit().glassPanes > 0 || !!room?.publicView && !room.player || !!replay); } };
  for(const item of E.training){
    if(item.kind!=='basic')scenarioInput.add(new Option((item.kind==='map'?'地图 · ':'残局 · ')+item.title,item.id));
  }
  const scenario=params.get('scenario');
  window.ThreeLab.energyAudit=()=>({board:renderer.energyAudit(),console:consoleRenderer.energyAudit()});
  window.ThreeLab.cardDeviceAudit=()=>renderer.cardDeviceAudit();
  if(scenario&&[...scenarioInput.options].some(option=>option.value===scenario))scenarioInput.value=scenario;
  options();
  if (params.has('room')) {
    document.body.classList.add('seat-mode','network-mode');
    for (const id of ['scenario','fighter-left','fighter-right']) el(id).closest('label')!.hidden = true;
    el('restart').hidden = true;
    let lastId = '', lastRevision = -1;
    room = launch.room!;
    room.attach((view, motion) => {
      if (view.id !== lastId) { clearScene(); lastId = view.id; }
      if (view.revision !== lastRevision || view.paused) resetSelection();
      lastRevision = view.revision;
      seat = view.seat === 1 ? 1 : 0;
      if (motion) { playMotion(motion); }
      paint();
    });
  } else start(initialMode || scenarioInput.value);
  activeScenario=scenarioInput.value;
  const bay=params.get('bay');
  if(bay!==null&&/^(?:[0-9]|1[0-4])$/.test(bay))inspectBay(Number(bay));
  if(!room){
    while(el('fallback').hidden && (!renderer.hasDrawn || !consoleRenderer.presented))await nextPaint();
  }
  performance.mark('guobao-battle-interactive');
  loadStage(4);
  finishLoading();
}
window.addEventListener('pagehide', () => { clearTimeout(scoreTimer);knockout.cancel(); generation++; clearTimeout(timer); aiTurn?.hide(); reactionTimers.forEach(clearTimeout); clearInterval(diagnosticsTimer); fighterMoves.dispose();fighterLight.dispose();renderer?.dispose();consoleRenderer?.dispose(); });
