/* 无浏览器依赖的真实引擎回归。运行：node tests/logic-validation.cjs */
const fs = require('fs');
const vm = require('vm');
const assert = require('assert/strict');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', '星冠对决-v4.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/renderHome\(\);\s*$/, '');
let randomState = 1, randomCalls = 0, writes = 0;
const math = Object.create(Math);
math.random = () => { randomCalls++; randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0; return randomState / 4294967296; };
const ctx = vm.createContext({ Math: math, console, setTimeout, clearTimeout, Promise,
  localStorage: { getItem: () => null, setItem: () => { writes++; } },
  document: { getElementById: () => ({}) } });
vm.runInContext(script, ctx);
ctx.beginTurn = () => {};
ctx.renderBattle = () => {};
ctx.showResult = () => {};
const json = value => JSON.stringify(value);
const clone = value => JSON.parse(json(value));
const result = { checks: [], games: [], timing: { calls: 0, ms: 0, maxMs: 0, maxSimulations: 0 } };
function choose(p, state, hand, opts) {
  const time = performance.now();
  const picked = ctx.aiChooseMove(p, state, hand, opts);
  const ms = performance.now() - time;
  result.timing.calls++; result.timing.ms += ms; result.timing.maxMs = Math.max(result.timing.maxMs, ms);
  result.timing.maxSimulations = Math.max(result.timing.maxSimulations, picked.stats.simulations);
  return picked;
}
function field(state, i, p, id, power, level = 2) {
  Object.assign(state.board[i], { owner: p, pawns: level, card: { cid: id, owner: p, power: power ?? ctx.CMAP[id].power, bonus: 0 } });
}
function checkDecks() {
  for (const deck of [...ctx.STYLE_DECKS.map(s => s.cards), ...ctx.NPCS.map(n => n.deck)]) {
    assert.equal(deck.length, 15);
    const counts = {}; for (const id of deck) { assert(ctx.CMAP[id]); counts[id] = (counts[id] || 0) + 1; }
    for (const id in counts) assert(counts[id] <= ctx.maxCopies(ctx.CMAP[id]), id);
    assert(ctx.summonCount(counts) <= 1);
    assert(deck.filter(id => ctx.isDeployCard(ctx.CMAP[id]) && ctx.CMAP[id].rank === 1).length >= 4);
  }
  assert.deepEqual(Array.from(ctx.NPCS, n => n.reward), ['c09', 'c10', 'c12', 'c22']);
  result.checks.push('三预组与四 NPC 均合法15张，奖励索引不变');
}
function checkPure() {
  const state = { board: ctx.makeBoard(), names: ['左', '右'], windup: [null, null] };
  field(state, 2, 0, 'c04', 3); state.windup[1] = { ti: 3, target: 2, lockedCard: state.board[2].card };
  Object.assign(state.board[3], { owner: 1, pawns: 2 });
  const hand = ['s02', 'c07', 'r03', 'c03'];
  const original = json(state), originalHand = json(hand), calls = randomCalls;
  const poison = () => { throw new Error('读取了私有数据'); };
  Object.defineProperty(state, 'hands', { get: poison });Object.defineProperty(state, 'decks', { get: poison });
  ctx.G = new Proxy({}, { get: poison });
  const picked = choose(1, state, hand);
  assert(picked.move); assert.equal(json(state), original); assert.equal(json(hand), originalHand);assert.equal(randomCalls, calls);
  assert.strictEqual(state.windup[1].lockedCard, state.board[2].card);
  const view = ctx.simulatePublicMove(state, 1, 'c07', 3);
  assert.equal(view.board[2].card, null); assert(state.board[2].card); assert.equal(view.windup[1], null);
  ctx.G = null;
  result.checks.push('纯搜索不读 G/手牌/牌库，不改变棋盘、原手牌、起势实例及随机流；模拟与起势共用真实结算');
}
function checkR03() {
  const state = { board: ctx.makeBoard(), windup: [null, null], names: ['左', '右'] };
  field(state, 6, 0, 'c04', 7);const before = clone(state);
  const view = ctx.simulatePublicMove(state, 0, 'r03', 6);
  assert.equal(view.board[6].card.power, 10);assert.equal(view.board[7].owner, 0);
  assert.equal(json(view.board[1]), json(before.board[1]));assert.equal(json(view.board[11]), json(before.board[11]));
  assert.equal(ctx.CMAP.r03.R.length, 0);
  result.checks.push('r03 继承7+基础3=10，只向前拓地，上下邻格不变');
}
function checkCombo() {
  const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'combo-fixture.json'),'utf8')).s;
  result.combo=[];
  for(const p of [1,0]) {
    const state=p===1?clone(fixture):{
      board:fixture.board.map(t=>({...t,c:4-t.c,owner:t.owner<0?-1:1-t.owner,card:t.card?{...t.card,owner:1-t.card.owner}:null})).sort((a,b)=>a.r-b.r||a.c-b.c),
      windup:[null,null],names:['左','右']
    };
    const anchor=p===1?8:6,greedyAnchor=p===1?6:8;
    const held=choose(p,state,['s02','c07','c04']);
    const shallow=choose(p,state,['s02','c07','c04'],{depth:1});
    const missing=choose(p,state,['s02','c30','c04']);
    assert.equal(held.move.cid,'s02');assert.equal(held.move.ti,anchor);
    assert.equal(held.plan.follow.cid,'c07');assert.equal(held.plan.follow.ti,7);
    assert.equal(shallow.move.ti,greedyAnchor);assert.equal(missing.move.ti,greedyAnchor);
    const cleared=ctx.simulatePublicMove(state,p,'s02',anchor);
    assert.equal(cleared.board[7].card,null);assert.equal(cleared.board[7].pawns,2);
    assert(held.plan.reply,'对手必须正常行动');
    const answered=ctx.simulatePublicMove(cleared,1-p,held.plan.reply.cid,held.plan.reply.ti);
    assert(answered);
    const follow=choose(p,answered,['c07','c04']);
    assert.equal(follow.move.cid,'c07');assert.equal(follow.move.ti,7);
    assert(ctx.simulatePublicMove(answered,p,'c07',7));
    result.combo.push({side:p,held,shallow,missing,afterNormalReply:follow.move});
    for(const value of [held,shallow,missing,follow]) { assert(value.stats.roots<=10);assert(value.stats.replies<=40); }
  }
  const state={board:ctx.makeBoard(),windup:[null,null],names:['左','右']};
  field(state,7,0,'c01',2);Object.assign(state.board[7],{owner:1,pawns:2});
  Object.assign(state.board[8],{owner:1,pawns:1});field(state,9,1,'c04',3);
  const cleared=ctx.simulatePublicMove(state,1,'s02',8);Object.assign(cleared.board[6],{owner:0,pawns:1});
  const before=choose(1,cleared,['c07','c04']);assert.equal(before.move.cid,'c07');assert.equal(before.move.ti,7);
  const stats={simulations:0},risks=ctx.aiPublicReplies(cleared,1,['c07','c04'],stats);
  assert(risks.some(reply=>reply.state.board[7].owner===0),'公开回应包含反抢跳板');
  const stolen=ctx.simulatePublicMove(cleared,0,'c01',6);
  assert.equal(stolen.board[7].owner,0);assert.equal(ctx.canPlaceAt(1,ctx.CMAP.c07,stolen.board[7]),false);
  const replanned=choose(1,stolen,['c07','c04']);assert(replanned.move);assert.notEqual(replanned.move.ti,7);
  assert(ctx.canPlaceAt(1,ctx.CMAP[replanned.move.cid],stolen.board[replanned.move.ti]));
  result.replan={before:before.move,after:replanned.move,publicRiskReplies:risks.map(reply=>reply.move)};
  result.checks.push('左右手镜像跳板：深搜为现持c07清二级接口，单手贪心/换掉c07改走别处；对手正常行动后接牌；公开反抢风险已收录且入口失守重新规划');
}
function playGame(a, b, seed) {
  randomState = seed;
  ctx.startBattle('ai', b, { trialStyle: a, p0: ctx.STYLE_DECKS[a].cards });
  const g = ctx.G;g.swapDone = [true, true];
  ctx.aiSwap();
  const original = [ctx.STYLE_DECKS[a].cards, ctx.NPCS[b].deck].map(cards => cards.slice().sort());
  const played = [[], []], stats = [{ plays: 0, steals: 0, replacements: 0, buffs: 0, passes: 0, windups: 0 }, { plays: 0, steals: 0, replacements: 0, buffs: 0, passes: 0, windups: 0 }];
  let turns = 0;
  while (!g.ended && turns++ < 80) {
    const p = g.turn, legal = ctx.legalMoves(p);
    if (!legal.length) { stats[p].passes++;ctx.doPass(); }
    else {
      const picked = choose(p, g, g.hands[p]);assert(picked.move, '有合法动作却未选择');
      const m = picked.move, card = ctx.CMAP[m.cid];assert(ctx.canPlaceAt(p, card, g.board[m.ti]));
      let windup = null;
      if (!ctx.windupActive(1-p) && ctx.isDeployCard(card)) {
        const mark = ctx.windupOptions(p).find(o => o.ti === m.ti);
        if (mark && ctx.aiThreatValue(ctx.simulatePublicMove(g,p,m.cid,m.ti),mark.target)*0.65>4.5) windup = mark;
      }
      if (windup) { assert(ctx.declareWindup(p,windup.ti));stats[p].windups++; }
      else {
        const before = clone(g.board), logs = g.log.length;
        assert(ctx.applyPlace(p, m.hi, m.ti));played[p].push(m.cid);stats[p].plays++;
        g.board.forEach((t,i) => { if (before[i].owner === 1-p && t.owner === p) stats[p].steals++; });
        if(card.type==='replace')stats[p].replacements++;
        stats[p].buffs += g.log.slice(logs).filter(s => /成长星核吸收星光|友方.*威力\+/.test(s)).length;
        g.passes=0;g.turn=1-p;
      }
    }
    for(let side=0;side<2;side++) {
      assert.equal(json([...g.decks[side],...g.hands[side],...played[side]].sort()),json(original[side]), '卡牌守恒');
    }
    for(const t of g.board) { assert(t.pawns>=0&&t.pawns<=3);assert.equal(t.owner===-1,t.pawns===0);if(t.card)assert(t.card.power>0); }
  }
  assert(g.ended, '80手内必须结算');assert.equal(writes,0,'预组试打写了存档');
  result.games.push({ a,b,seed,turns,total:Array.from(g.result.total),winner:g.result.winner,stats });
}
function run() {
  checkDecks();checkPure();checkR03();checkCombo();
  if(process.env.CHECKS_ONLY==='1') { console.log(JSON.stringify({checks:result.checks,combo:result.combo,replan:result.replan},null,2));return; }
  for (let seed = 1; seed <= Number(process.env.SEEDS || 8); seed++) {
    for(let a=0;a<3;a++)for(let b=0;b<4;b++)if(a!==b)playGame(a,b,seed*7919+a*101+b*17);
    console.log('已完成固定种子组',seed,'累计局数',result.games.length);
  }
  result.checks.push('实际 applyPlace/随机补抽/额外抽牌/献祭/起势/合法轮空/结算全流程与逐手多重集守恒；试打零存档写入');
  result.timing.averageMs=result.timing.ms/result.timing.calls;
  fs.writeFileSync(path.join(__dirname,'logic-results.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify({checks:result.checks,games:result.games.length,timing:result.timing},null,2));
}
if(require.main===module)run();
module.exports={ctx,choose,result,field,run};
