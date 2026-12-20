/* 从旧正式程序抽取规则；此文件生成浏览器与Node共用引擎。 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const sourcePath = path.resolve(root, '../../星冠对决-v4.html');
const source = fs.readFileSync(sourcePath, 'utf8');
const dataText = source.slice(source.indexOf('var CARDS='), source.indexOf('/* SECTION: save */'));
const context = { window: {} };
vm.runInNewContext(dataText, context);
vm.runInNewContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8'), context);
const patch = require('../game/rules-v14.cjs');
const destructionRules=require('./destruction-rules.cjs');
for(const card of patch.addedCards||[]){
  const existing=context.window.FlowData.cards.find(c=>c.id===card.id);
  if(existing)Object.assign(existing,card);else context.window.FlowData.cards.push(JSON.parse(JSON.stringify(card)));
}
context.window.FlowData.cards.forEach(c => Object.assign(c,patch.cards[c.id]||{}));
context.window.FlowData.decks.forEach(d => Object.assign(d,patch.decks[d.id]||{}));
context.window.FlowData.fighters.forEach(f=>{f.ability=patch.abilities[f.id];});
// 插画属于公共显示资料；规则补丁重建后仍采用已应用的独立卡图。
const artManifestPath=path.join(root,'assets/cards-v3/manifest.json');
if(fs.existsSync(artManifestPath)){
  const art=new Map(JSON.parse(fs.readFileSync(artManifestPath,'utf8')).cards.map(c=>[c.id,c.path]));
  context.window.FlowData.cards.forEach(c=>{if(art.has(c.id))c.art=art.get(c.id);});
}
const theme = Object.fromEntries(context.window.FlowData.cards.map(c => [c.id, c]));
const cards = context.CARDS.map(c => ({ ...c, ...patch.cards[c.id], original: c.name, name: theme[c.id].name, sym: '' }));
cards.push(...(patch.addedCards||[]).map(c=>({...c,sym:''})));
const decks = context.STYLE_DECKS.map(d => ({ ...d, ...patch.decks[d.id], name: context.window.FlowData.decks.find(t => t.id === d.id)?.name || d.name }));
const names = ['isDeployCard','canPlaceAt','makeBoard','resolvePlacement','resolveSkill','clonePublicState','simulatePublicMove','laneScores','aiSafetyValue','aiLaneValue','aiBoardValue','movesForState','aiStateValue','aiPublicReplies','aiChooseMove'];
function extract(name) {
  const start = source.indexOf('function ' + name + '(');
  if (start < 0) throw Error('缺少规则函数 ' + name);
  const open = source.indexOf('{', start);
  let depth = 0, quote = '', comment = '';
  for (let i = open; i < source.length; i++) {
    const c = source[i], n = source[i + 1];
    if (comment === '//') { if (c === '\n') comment = ''; continue; }
    if (comment === '/*') { if (c === '*' && n === '/') { comment = ''; i++; } continue; }
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { comment = '//'; i++; continue; }
    if (c === '/' && n === '*') { comment = '/*'; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw Error('规则函数未闭合 ' + name);
}
function factory() {
  'use strict';
  var RULES_VERSION='candidate-v15.15';
  var RECONNECT_LIMIT=2,RECONNECT_LEVEL=2;
  /* INJECT_RULES */
  var serial = 0;
  function copy(value) { return JSON.parse(JSON.stringify(value)); }
  function isSeat(value) { return value === 0 || value === 1; }
  // 双人开局只由本机同屏或房间服务决定一次。恢复对局直接读取已保存的结果。
  function nextInitiative(previous, draw) {
    if (previous) {
      // 旧版没有记录先手，固定由左席开局。
      return { first: previous.initiative && previous.initiative.first === 1 ? 0 : 1, rotated: true };
    }
    var first = draw ? draw() : (globalThis.crypto.getRandomValues(new Uint8Array(1))[0] & 1);
    if (!isSeat(first)) throw Error('无效的先手席位');
    return { first: first, rotated: false };
  }
  function integer(value) { return typeof value === 'number' && Number.isInteger(value); }
  function scores(board) { return laneScores(board).map(function(lane) { return lane.s.slice(); }); }
  function validateDeck(ids) {
    var errors = [], counts = Object.create(null), summons = 0;
    if (!Array.isArray(ids) || ids.length !== 15) errors.push('牌组需要15张');
    (Array.isArray(ids) ? ids : []).forEach(function(id) {
      var card = CMAP[id];
      if (!card) { errors.push('未知卡牌'); return; }
      counts[id] = (counts[id] || 0) + 1;
      if (card.type === 'summon') summons++;
    });
    Object.keys(counts).forEach(function(id) {
      var c = CMAP[id], max = c.rar === 'epic' || c.type === 'summon' ? 1 : 2;
      if (counts[id] > max) errors.push(c.name + '超过同名上限');
    });
    if (summons > 1) errors.push('禁装合计最多1张');
    return { valid: errors.length === 0, errors: errors };
  }
  function hydrate(view) {
    return { phase:view.phase||'playing',board: copy(view.board), names: (view.names || ['左方','右方']).slice(),fighters:(view.fighters||['linjin','baici']).slice(),abilitySpent:(view.abilitySpent||[false,false]).slice(),reconnectSpent:(view.reconnectSpent||[0,0]).slice(), log: [] };
  }
  function legal(view, seat, cid, ti) {
    if (!view || !Array.isArray(view.board) || !isSeat(seat) || !integer(ti) || ti < 0 || ti > 14 || !view.board[ti] || !CMAP[cid]) return false;
    return !!canPlaceAt(seat, CMAP[cid], view.board[ti]);
  }
  function range(ti, offsets, seat) {
    var r = Math.floor(ti / 5), c = ti % 5;
    return offsets.map(function(o) { return [r + o[0], c + o[1] * (seat === 0 ? 1 : -1)]; })
      .filter(function(p) { return p[0] >= 0 && p[0] < 3 && p[1] >= 0 && p[1] < 5; })
      .map(function(p) { return p[0] * 5 + p[1]; });
  }
  function diff(before, after, card, ti, seat) {
    var changed = {}, removed = [];
    before.board.forEach(function(tile,i) {
      var old = tile.card, next = after.board[i].card;
      if (old && !next) { removed.push(i); changed[i] = -old.power; }
      else if (old && next && (i !== ti || card.type === 'spell') && (old.instance ? old.instance === next.instance : old.cid === next.cid && old.owner === next.owner)) {
        if (next.power !== old.power) changed[i] = next.power - old.power;
      }
    });
    if (card.type !== 'spell' && after.board[ti].card && after.board[ti].card.power !== card.power) changed[ti] = after.board[ti].card.power - card.power;
    return { board: copy(after.board), lanes: scores(after.board), expanded: copy(after.expandedTargets||[]),
      removedInterfaces: removed.filter(function(i){return before.board[i].owner!==-1&&after.board[i].owner===-1;}),
      affected: range(ti,card.R,seat), changed: changed, removed: removed, placement: card.type === 'spell' ? null : ti,
      powerChanges: copy(after.powerChanges||[]), blocked: copy(after.blocked||[]) };
  }
  function previewView(view, seat, cid, ti) {
    if (!legal(view,seat,cid,ti)) return null;
    var state = hydrate(view);
    var wire=arguments[4],card=flylineCard(CMAP[cid],wire);
    if(!card)return null;
    resolvePlacement(state,seat,card,ti);
    if(wire&&state.board[ti].card)state.board[ti].card.wire=wire;
    state.board.forEach(function(t,i) { if (t.card && !t.card.instance) t.card.instance = 'preview-' + cid + '-' + ti + '-' + i; });
    return diff(view,state,CMAP[cid],ti,seat);
  }
  function flylineCard(card,wire){
    if(!wire)return card;
    if(!card||['c04','c08'].indexOf(card.id)<0||['up','down'].indexOf(wire)<0)return null;
    return Object.assign({},card,{power:card.power-1,Y:[[wire==='up'?-1:1,1]]});
  }
  function abilityOptions(view,seat){
    if(!view||!isSeat(seat)||view.phase!=='playing'||view.abilitySpent&&view.abilitySpent[seat])return [];
    var fighter=(view.fighters||['linjin','baici'])[seat];
    return view.board.map(function(t,i){
      var c=t.card,valid=false;
      if(fighter==='linjin')valid=!!c&&c.owner!==seat&&!(CMAP[c.cid].eff&&CMAP[c.cid].eff.type==='shield');
      if(fighter==='baici')valid=!!c&&c.owner===seat;
      if(fighter==='lishan'||fighter==='hongling')valid=!c&&!interfaceProtected(t,seat)&&t.owner===1-seat&&t.pawns>0;
      if(fighter==='linghao')valid=!!c&&c.owner!==seat&&!(CMAP[c.cid].eff&&CMAP[c.cid].eff.type==='shield');
      if(fighter==='youzhun')valid=!c&&!interfaceProtected(t,seat)&&!(t.owner===seat&&t.pawns>=2)&&view.board.some(function(source){var distance=Math.abs(source.r-t.r)+Math.abs(source.c-t.c);return source.owner===seat&&source.pawns>0&&distance>0&&distance<=2;});
      return valid?i:-1;
    }).filter(function(i){return i>=0;});
  }
  function applyAbility(state,seat,ti){
    state.powerChanges=[];
    var fighter=state.fighters[seat],target=state.board[ti];
    if(fighter==='linjin'){changePower(state,ti,-3,'ability',ti);if(target.card.power<=0)destroyCard(state,ti,seat);}
    if(fighter==='baici')changePower(state,ti,3,'ability',ti);
    if(fighter==='youzhun'){target.owner=seat;target.pawns=Math.max(2,target.pawns);}
    if(fighter==='lishan'){target.owner=-1;target.pawns=0;}
    // 仅剧情右席。验保机接管一处未保护的空接口，陪练机打出一次同路反击。
    if(fighter==='hongling'){target.owner=seat;target.pawns=1;}
    if(fighter==='linghao'){
      var row=Math.floor(ti/5)*5;
      var ally=state.board.slice(row,row+5).findIndex(function(t){return t.card&&t.card.owner===seat;});
      if(ally>=0)changePower(state,row+ally,2,'ability',ti);
      changePower(state,ti,-2,'ability',ti);
      if(target.card.power<=0)destroyCard(state,ti,seat);
    }
    flushDestructionGrowth(state);
    releaseReconnect(state,seat);
  }
  function previewAbility(view,seat,ti,legacyRecovery){
    if(!integer(ti)||abilityOptions(view,seat).indexOf(ti)<0)return null;
    var state=hydrate(view);state.legacyRecovery=legacyRecovery;applyAbility(state,seat,ti);
    var changed={},removed=[];
    view.board.forEach(function(tile,index){var old=tile.card,next=state.board[index].card;
      if(old&&!next){changed[index]=-old.power;removed.push(index);}else if(old&&next&&old.power!==next.power)changed[index]=next.power-old.power;
    });
    return {board:copy(state.board),lanes:scores(state.board),affected:state.fighters[seat]==='linghao'?[ti].concat(Object.keys(changed).map(Number).filter(function(i){return i!==ti;})):[ti],expanded:['youzhun','hongling'].includes(state.fighters[seat])?[ti]:[],removedInterfaces:view.board[ti].owner!==-1&&state.board[ti].owner===-1?[ti]:[],changed:changed,removed:removed,placement:null,powerChanges:copy(state.powerChanges||[])};
  }
  function seeded(seed) {
    var x = typeof seed === 'number' ? seed >>> 0 : String(seed).split('').reduce(function(a,c) { return (Math.imul(a,31) + c.charCodeAt(0)) >>> 0; },2166136261);
    return function() { x += 0x6D2B79F5; var t = x; t = Math.imul(t ^ t >>> 15,t | 1); t ^= t + Math.imul(t ^ t >>> 7,t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function create(config) {
    config = config || {};
    var activity=config.practice&&trainingCatalog().find(function(x){return x.id===config.practice;});
    if(config.practice&&!activity)throw Error('无法识别的练习');
    var map=activity&&activity.kind==='map'?activity:null,lesson=map?null:activity;
    var chosen = config.decks || [DECKS[0].cards,DECKS[1].cards];
    if(map)chosen=[chosen[0],Array.isArray(map.deck)?map.deck:DECKS[map.deck].cards];
    if (!Array.isArray(chosen) || chosen.length !== 2 || !chosen.every(function(ids) { return validateDeck(ids).valid; })) throw Error('两副牌组都必须是合法的15张');
    var id = (typeof config.matchId==='string' && /^gb-[a-z0-9-]{1,80}$/.test(config.matchId) ? config.matchId : null) || 'gb-' + Date.now().toString(36) + '-' + (++serial), random = seeded(config.seed == null ? Date.now() + serial : config.seed), instance = 0;
    function shuffle(ids) { var a = ids.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    var presentationSeed=Math.floor(seeded('visual:'+(config.seed==null?id:config.seed))()*4294967296);
    var piles = chosen.map(shuffle);
    var labels = Array.isArray(config.names) && config.names.length === 2 ? config.names.map(function(n) { return String(n).slice(0,32); }) : ['玩家一','玩家二'];
    var fighters = Array.isArray(config.fighters) && config.fighters.length === 2 ? config.fighters.map(function(id,i) {
      if(i===1 && !activity && config.street===true && (id==='hongling'||id==='linghao'))return id;
      return ['linjin','baici','youzhun','lishan'].indexOf(id) >= 0 ? id : ['linjin','baici'][i];
    }) : ['linjin','baici'];
    var initiative = !activity && config.initiative && isSeat(config.initiative.first)
      ? { first: config.initiative.first, rotated: config.initiative.rotated === true } : null;
    var state = { id: id, revision: 0, phase: 'swap', turn: initiative ? initiative.first : 0, board: makeBoard(), names: labels,
      fighters: fighters, hands: piles.map(function(a) { return a.slice(0,5); }), decks: piles.map(function(a) { return a.slice(5); }),
      swapDone: [false,false], abilitySpent:[false,false],reconnectSpent:[0,0], passes: 0, log: [], played: [[],[]], result: null, notice: '' };
    if(activity)state.board=trainingBoard(activity);
    if(map){
      state.fighters[1]=map.fighter;
      state.names[1]='电脑 · '+map.opponent;
      state.swapDone=[true,true];state.phase='playing';
    }
    if(lesson){state.hands=[lesson.hand,[]];state.decks=[[],[]];state.phase='playing';state.turn=0;state.swapDone=[true,true];state.abilitySpent=[true,true];state.reconnectSpent=[RECONNECT_LIMIT,RECONNECT_LIMIT];}
    function addInstances() { state.board.forEach(function(t) { if (t.card && !t.card.instance) t.card.instance = id + '-card-' + (++instance); }); }
    // 保留原随机抽牌序列，沉底区按放入顺序抽取。
    var bottom=[0,0], regroupStreak=0;
    function takeCard(seat) {
      var pile=state.decks[seat], fresh=pile.length-bottom[seat];
      if(fresh) return pile.splice(Math.floor(random()*fresh),1)[0];
      bottom[seat]--;
      return pile.shift();
    }
    function regroupLimit(seat) {
      return lesson || regroupStreak>=2 ? 0 : Math.min(3,state.hands[seat].length,state.decks[seat].length);
    }
    function draw(seat) { if (!state.decks[seat].length) return null; var cid = takeCard(seat); state.hands[seat].push(cid); return cid; }
    function finishResult() {
      var lanes = laneScores(state.board), total = [0,0];
      lanes.forEach(function(l) { if (l.win >= 0) total[l.win] += l.s[l.win]; });
      state.result = { lanes: lanes.map(function(l) { return l.s.slice(); }), total: total, winner: total[0] === total[1] ? -1 : total[0] > total[1] ? 0 : 1 };
      state.phase = 'ended'; state.notice = '对局结束';
    }
    function ensureTurn() {
      if (state.phase !== 'playing') return;
      var skipped = [];
      while (!movesForState(state,state.turn,state.hands[state.turn]).length&&!abilityOptions(state,state.turn).length&&!reconnectOptions(state,state.turn,state.hands[state.turn]).length) {
        if(regroupLimit(state.turn) && movesForState(state,state.turn,state.decks[state.turn]).length) break;
        regroupStreak=0;
        skipped.push(state.names[state.turn] + '没有可用出牌，轮空');
        replayLocks[state.turn]=null;releaseReconnect(state,state.turn); state.passes++;
        if (state.passes >= 2) { finishResult(); return; }
        state.turn = 1 - state.turn;
      }
      if (skipped.length) state.notice = skipped.join('；');
    }
    function view(seat) {
      var output = { rulesVersion:RULES_VERSION,presentationSeed:presentationSeed,id: id, revision: state.revision, phase: state.phase, turn: state.turn, seat: isSeat(seat) ? seat : -1,
        swapDone: state.swapDone.slice(), board: copy(state.board), lanes: scores(state.board), handCounts: state.hands.map(function(a) { return a.length; }),
        deckCounts: state.decks.map(function(a) { return a.length; }), fighters: state.fighters.slice(), names: state.names.slice(), abilitySpent:state.abilitySpent.slice(),reconnectSpent:state.reconnectSpent.slice(), result: state.result ? copy(state.result) : null, notice: state.notice };
      if(initiative)output.initiative=copy(initiative);
      if(map)output.trainingMap={id:map.id,title:map.title,prompt:map.prompt};
      if(lesson||(map&&state.phase==='ended')){
        var done=state.phase==='ended';
        output.lesson={id:activity.id,kind:activity.kind,title:activity.title,prompt:activity.prompt,completed:done,success:done&&!!lessonOutcome(state,activity.id)};
        if(done)output.lesson.explain=activity.explain||activity.prompt;
      }
      if (isSeat(seat)) { output.hand = state.hands[seat].slice(); output.regroupLimit=regroupLimit(seat); }
      return output;
    }
    function fail(message) { return { ok: false, error: message, revision: state.revision }; }
    // 仅重放旧版已存档的行动。新提交不能建立或兑现旧锁定。
    var replayLocks=[null,null];
    if(map)ensureTurn();
    function act(seat,action,revision){return apply(seat,action,revision,false);}
    function restoreAction(seat,action){
      // 仅重演旧日志时沿用回收核原来的全场损失 +1，续局新行动用当前规则。
      state.legacyRecovery=!!action&&(!action.rulesVersion||action.rulesVersion==='candidate-v15.13');
      try{return apply(seat,action,undefined,true);}
      finally{delete state.legacyRecovery;}
    }
    function apply(seat, action, revision, restoring) {
      if (!isSeat(seat) || !action || typeof action !== 'object') return fail('无效玩家或行动');
      if (revision !== undefined && (!integer(revision) || revision !== state.revision)) return fail('局面已更新，请重试');
      if (state.phase === 'ended') return fail('对局已经结束');
      if (state.phase === 'animating') return fail('出牌结算中');
      var type = action.type;
      if(lesson&&type!=='place')return fail('练习只需部署一张牌，可预演或重试');
      if (state.phase === 'swap') {
        if (state.swapDone[seat]) return fail('已经确认出阵');
        if (type === 'swap') {
          var indices = action.indices;
          if (!Array.isArray(indices) || !indices.length || indices.length > state.decks[seat].length || new Set(indices).size !== indices.length || !indices.every(function(i) { return integer(i) && i >= 0 && i < state.hands[seat].length; })) return fail('无效的置换选择');
          var returned = indices.map(function(i) { var cid = state.hands[seat][i], pile = state.decks[seat]; state.hands[seat][i] = pile.splice(Math.floor(random() * pile.length),1)[0]; return cid; });
          Array.prototype.push.apply(state.decks[seat],returned);
        } else if (type === 'ready') {
          state.swapDone[seat] = true;
          if (state.swapDone.every(Boolean)) { state.phase = 'playing'; ensureTurn(); }
        } else return fail('请先确认出阵');
        state.revision++; return { ok: true, revision: state.revision };
      }
      if (state.turn !== seat) return fail('还没有轮到你');
      var oldLock=restoring && !action.rulesVersion && replayLocks[seat];
      if(restoring && type==='windup'){
        var target=action.ti+(seat===0?1:-1),tile=state.board[target];
        if(!integer(action.ti)||!tile||!state.board[action.ti]||tile.r!==state.board[action.ti].r)return fail('旧记录的入口无效');
        // 早期存档的核心成长规则不同，重演到此处时原目标可能已消失。保留已花的回合。
        replayLocks[seat]=tile.card&&tile.card.owner!==seat?{ti:action.ti,target:target,card:tile.card}:null;
        releaseReconnect(state,seat);
        state.notice='';state.passes=0;state.turn=1-seat;ensureTurn();state.revision++;
        return {ok:true,revision:state.revision};
      }
      replayLocks[seat]=null;
      if(type==='reconnect'){
        var reconnectBefore=view(seat),reconnectPreview=previewReconnect(reconnectBefore,seat,action.ti);
        if(!reconnectPreview)return fail('仅被封锁且没有部署落点时可应急接入，每局最多两次，只能选择空格');
        var reconnectPublic=view(-1);applyReconnect(state,seat,action.ti);regroupStreak=0;state.passes=0;state.phase='animating';state.notice='应急接入已建立，保护至你下次行动结束';state.revision++;
        return {ok:true,revision:state.revision,motion:{before:reconnectPublic,after:view(-1),placement:{p:seat,ti:action.ti,reconnect:true},preview:reconnectPreview}};
      }
      if(type==='ability'){
        var abilityBefore=view(-1),abilityPreview=previewAbility(abilityBefore,seat,action.ti,state.legacyRecovery);
        if(!abilityPreview)return fail('此格不能发动绝技，或本局绝技已使用');
        state.notice='';applyAbility(state,seat,action.ti);state.abilitySpent[seat]=true;regroupStreak=0;state.passes=0;state.phase='animating';state.revision++;
        return {ok:true,revision:state.revision,motion:{before:abilityBefore,after:view(-1),placement:{p:seat,ti:action.ti,ability:state.fighters[seat]},preview:abilityPreview}};
      }
      if (type === 'place') {
        var hi = action.hi, ti = action.ti;
        if (!integer(hi) || hi < 0 || hi >= state.hands[seat].length || !integer(ti) || !legal(state,seat,state.hands[seat][hi],ti)) return fail('这张牌不能放在该格');
        var cid = state.hands[seat][hi], baseCard = CMAP[cid];
        // 旧日志已部署的热插拔保留 4 点。续局新出牌始终使用当前卡表。
        if(restoring && cid==='r01' && (!action.rulesVersion || ['candidate-v15.13','candidate-v15.14'].includes(action.rulesVersion))){
          baseCard=Object.assign({},baseCard,{power:4});
        }
        var card = flylineCard(baseCard,action.wire), before = view(-1);
        if(!card)return fail('这张牌不能使用该飞线方向');
        state.notice = '';
        state.hands[seat].splice(hi,1); state.played[seat].push(cid);
        if(oldLock && oldLock.ti===ti && isDeployCard(card) && state.board[oldLock.target].card===oldLock.card)destroyCard(state,oldLock.target,seat);
        resolvePlacement(state,seat,card,ti); addInstances();
        if(action.wire&&state.board[ti].card)state.board[ti].card.wire=action.wire;
        if (card.type === 'spell' && card.eff && card.eff.type === 'draw') for (var extra = 0; extra < card.eff.amt; extra++) draw(seat);
        draw(seat);
        if (card.type !== 'spell' && card.eff && card.eff.type === 'draw') draw(seat);
        regroupStreak=0; state.passes = 0; state.phase = 'animating'; state.revision++;
        var after = view(-1), preview = diff(before,state,baseCard,ti,seat);
        return { ok: true, revision: state.revision, motion: { before: before, after: after, placement: { p: seat, hi: hi, ti: ti, cid: cid }, preview: preview } };
      }
      if(type==='regroup'){
        var picks=action.indices,hand=state.hands[seat];
        if(!Array.isArray(picks)||!picks.length||picks.length>regroupLimit(seat)||new Set(picks).size!==picks.length||
          !Array.from(picks).every(function(i){return integer(i)&&i>=0&&i<hand.length;}))return fail('无效的重组选择');
        var outgoing=picks.map(function(i){var old=hand[i];hand[i]=takeCard(seat);return old;});
        state.decks[seat].push.apply(state.decks[seat],outgoing);
        bottom[seat]+=picks.length;
        regroupStreak++;
        releaseReconnect(state,seat);
        state.passes=0;state.notice=state.names[seat]+'重组了'+picks.length+'张手牌';
        state.turn=1-seat;ensureTurn();state.revision++;
        return {ok:true,revision:state.revision};
      }
      if(type!=='pass')return fail('未知行动');
      state.notice='';
      regroupStreak=0;releaseReconnect(state,seat);state.passes++;
      if(state.passes>=2){finishResult();state.revision++;return {ok:true,revision:state.revision};}
      state.turn = 1 - seat; ensureTurn(); state.revision++; return { ok: true, revision: state.revision };
    }
    function finish() {
      if (state.phase !== 'animating') return fail('没有待完成的动画');
      if(lesson){if(lesson.kind==='puzzle')finishResult();else state.phase='ended';state.revision++;return {ok:true,revision:state.revision};}
      state.phase = 'playing'; state.turn = 1 - state.turn; state.notice = ''; ensureTurn(); state.revision++;
      return { ok: true, revision: state.revision };
    }
    function choose(seat, options) {
      if (!isSeat(seat) || state.phase !== 'playing' || seat !== state.turn) return null;
      var picked = aiChooseMove(seat,state,state.hands[seat],options);
      return picked.move ? { hi: picked.move.hi, ti: picked.move.ti } : null;
    }
    function chooseAction(seat, options) {
      if (!isSeat(seat) || state.phase !== 'playing' || seat !== state.turn) return null;
      var choice=analyzeAction(state,seat,state.hands[seat],options).action;
      if(choice.type==='pass' && regroupLimit(seat)){
        return {type:'regroup',indices:[0,1,2].slice(0,regroupLimit(seat))};
      }
      return choice;
    }

    function debugState() {
      var publicCopy = clonePublicState(state);
      return Object.assign(publicCopy,{ id: id, revision: state.revision, phase: state.phase, turn: state.turn, hands: copy(state.hands), decks: copy(state.decks),
        played: copy(state.played), passes: state.passes, swapDone: state.swapDone.slice(), abilitySpent:state.abilitySpent.slice(),reconnectSpent:state.reconnectSpent.slice(), fighters: state.fighters.slice(), result: state.result ? copy(state.result) : null });
    }
    return { view: view, act: act, restoreAction:restoreAction, finish: finish, choose: choose, chooseAction: chooseAction, debugState: debugState };
  }
  var training=trainingCatalog().map(function(x){
    return {id:x.id,kind:x.kind,title:x.title,prompt:x.prompt,opponent:x.opponent,board:trainingBoard(x)};
  });
  return { version:RULES_VERSION,training:training,cards: copy(CMAP), decks: copy(DECKS), create: create, nextInitiative: nextInitiative, validateDeck: validateDeck, previewView: previewView, legal: legal, scores: scores, flylineCard:flylineCard,abilities:copy(ABILITIES),abilityOptions:abilityOptions,previewAbility:previewAbility,reconnectLimit:RECONNECT_LIMIT,reconnectLevel:RECONNECT_LEVEL,reconnectOptions:reconnectOptions,previewReconnect:previewReconnect,analyzeAction:analyzeAction,searchActions:searchActions,simulateAction:simulateAction };
}
function currentRule(name){
  let rule=extract(name).replace('q.pawns+1','q.pawns+(card.socketBoost||1)');
  if(name==='resolveSkill'){
    // 只记录被屏蔽实际拦下的效果，范围命中本身不代表免伤。
    if(rule.split('if(prot){').length!==4)throw Error('请核对屏蔽触发路径');
    rule=rule.replaceAll('if(prot){','if(prot){state.blocked.push({ti:rr*5+cc,kind:eff.type,amount:eff.amt||0});');
  }
  if(name==='resolvePlacement'){
    // 旧版末尾按部署次数成长。两种核心现在都只监听 destroyCard。
    const legacy=rule.lastIndexOf('  state.board.forEach(function(q,qi){');
    if(legacy<0||!rule.slice(legacy).includes('cq.eff.type==="grow"'))throw Error('未找到旧版部署成长逻辑');
    rule=(rule.slice(0,legacy)+'}')
      .replace('function resolvePlacement(','function resolvePlacementBase(')
      .replace('t.card=null;',"destroyCard(state,ti,p,'replace');")
      .replace('var q=state.board[rr*5+cc];','var q=state.board[rr*5+cc];if(q.card||interfaceProtected(q,p))return;state.expandedTargets.push(rr*5+cc);');
  }
  if(name==='resolveSkill')rule=rule.replaceAll('q.card=null;','destroyCard(state,rr*5+cc,p);').replace('alliedBest.card=null;',"destroyCard(state,alliedBest.r*5+alliedBest.c,p,'devour');").replace('q.card.power+=eff.amt;',"changePower(state,rr*5+cc,eff.amt,'buff',t.r*5+t.c);").replaceAll('q.card.power-=eff.amt;',"changePower(state,rr*5+cc,-eff.amt,'damage',t.r*5+t.c);").replace('if(eff.type==="suppress"){','if(eff.type==="suppress"){if(q.card||interfaceProtected(q,p))return;');
  if(name==='clonePublicState')rule=rule.replace(/  var marks=[\s\S]*?return \{board:board,windup:marks,/, "  return {phase:'playing',fighters:(source.fighters||['linjin','baici']).slice(),abilitySpent:(source.abilitySpent||[false,false]).slice(),reconnectSpent:(source.reconnectSpent||[0,0]).slice(),board:board,").replace('card:t.card?', 'reconnectGuard:t.reconnectGuard,card:t.card?');
  // 历史规则源同时用于差分测试，只从本版生成的对局及 AI 中移除旧机制。
  rule=rule.replace(/  consumeWindup\([^;]+;\n|consumeWindup\([^;]+;|  state\.windupActive=[^;]+;|  var threat=state\.windup[^;]+;|  if\(threat&&liveWindup[^;]+;/g,'');
  if(/windup/i.test(rule))throw Error('仍含旧版行动：'+name);
  if(name==='aiBoardValue')rule=rule.replace('eff.type==="grow"','(eff.type==="grow"||eff.type==="deathGrow")');
  return rule;
}
const inject = 'var ABILITIES='+JSON.stringify(patch.abilities)+';\nvar CARDS=' + JSON.stringify(cards,null,2) + ';\nvar DECKS=' + JSON.stringify(decks,null,2) + ';\nvar CMAP=Object.create(null);CARDS.forEach(function(c){CMAP[c.id]=c;});var G=null;\n' + names.map(currentRule).concat(require('./power-feedback.cjs').map(fn=>fn.toString()),require('./reconnect-rules.cjs').map(fn=>fn.toString()),destructionRules.map(fn=>fn.toString()),require('./action-search.cjs').map(fn=>fn.toString()),require('./lessons.cjs').map(fn=>fn.toString())).join('\n\n');
const output = '/* 自动生成：node tools/build-engine.cjs；规则来源为旧正式程序。 */\n(function(root,factory){if(typeof module===\'object\'&&module.exports)module.exports=factory();else root.GuobaoEngine=factory();})(typeof globalThis!==\'undefined\'?globalThis:this,' + factory.toString().replace('/* INJECT_RULES */',inject) + ');\n';
if (/[\uD800-\uDBFF][\uDC00-\uDFFF]/.test(output)) throw Error('生成代码中包含未清理的表情符号');
fs.mkdirSync(path.join(root,'game'),{recursive:true});
fs.writeFileSync(path.join(root,'game/engine.js'),output);
fs.writeFileSync(path.join(root,'data.js'),'/* 显示资料；规则补丁由 tools/build-engine.cjs 同步。 */\nwindow.FlowData = '+JSON.stringify(context.window.FlowData,null,2)+';\n');
console.log('已生成'+cards.length+'卡规则引擎：game/engine.js');
