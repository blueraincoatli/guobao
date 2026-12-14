/* 新引擎与原正式规则差分、私牌隔离及完整对局回归。 */
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');
const E = require('../game/engine.js');
const html = fs.readFileSync(path.resolve(__dirname,'../../../星冠对决-v4.html'),'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/renderHome\(\);\s*$/,'');
const context = vm.createContext({console,Math,setTimeout,clearTimeout,Promise,localStorage:{getItem:()=>null,setItem:()=>{throw Error('不得写旧存档');}},document:{getElementById:()=>({})}});
vm.runInContext(script,context);
/* 第二轮数值是显式规则变更；用相同卡表核对沿用的旧效果解释器。 */
Object.keys(E.cards).filter(id=>context.CMAP[id]).forEach(id=>Object.assign(context.CMAP[id],JSON.parse(JSON.stringify(E.cards[id]))));
// 旧版按落牌加分。关闭该被动，用独立的前后盘面差分计算实际损失。
context.CMAP.c25.eff=null;
context.beginTurn = () => {};context.renderBattle = () => {};context.showResult = () => {};
const report = {date:new Date().toISOString().slice(0,10),rulesVersion:E.version,passed:false,checks:[],probes:0,games:[],searches:0};
const json = value => JSON.stringify(value);
const clone = value => JSON.parse(json(value));
const cleanBoard = board => clone(board).map(t=>{if(t.card)delete t.card.instance;return t;});
function check(name,fn){fn();report.checks.push({name,ok:true});}
function card(cid,owner,power){const c=E.cards[cid];return {cid,owner,power:power??c.power,bonus:c.eff?.type==='lane'?c.eff.amt:0,instance:'fixture-'+cid+'-'+owner+'-'+power};}
function fixture(cid,p,ti,variant){
  const state={board:clone(context.makeBoard()),windup:[null,null],names:['甲','乙']};
  state.board.forEach((t,i)=>{
    t.owner=(i+variant)%3===0?-1:(i+variant)%2;t.pawns=t.owner<0?0:1+(i%3);
    if((i+variant)%3!==0){let id=['c04','c25','c26','c10','c32'][i%5];t.card=card(id,(i+variant)%2,1+i%7);}
  });
  const c=E.cards[cid],anchor=state.board[ti];anchor.owner=p;anchor.pawns=3;
  if(c.type==='replace')anchor.card=card('c04',p,7);
  else if(c.type!=='spell')anchor.card=null;
  return state;
}
check('三预组合法且未知/原型属性卡ID被拒绝',()=>{
  E.decks.forEach(d=>assert(E.validateDeck(d.cards).valid));
  for(const id of ['unknown','constructor','__proto__','toString'])assert(!E.validateDeck([id,...E.decks[0].cards.slice(1)]).valid);
  assert.throws(()=>E.create({decks:[[],E.decks[0].cards]}));
});
check('40卡威力、摧毁和计分差分，独立按实际损失核对自适应核',()=>{
  for(const cid of Object.keys(E.cards).filter(id=>id!=='c09'&&context.CMAP[id]))for(const p of [0,1])for(let ti=0;ti<15;ti++)for(const v of [0,1]){
    const s=fixture(cid,p,ti,v),before=json(s),old=context.simulatePublicMove(s,p,cid,ti);
    const next=E.previewView(s,p,cid,ti);assert(old&&next);
    const lost=[0,0];
    s.board.forEach(({card},i)=>{
      if(card && old.board[i].card?.instance!==card.instance)lost[card.owner]++;
    });
    for(const [index,tile] of old.board.entries()){
      const core=s.board[index].card;
      const gain=core?.cid==='c25' && tile.card?.instance===core.instance ? lost[core.owner] : 0;
      if(gain)tile.card.power+=gain;
      assert.equal(next.board[index].card?.growth,gain||undefined);
    }
    old.lanes=context.laneScores(old.board);
    const units=board=>cleanBoard(board).map(t=>{
      if(t.card)delete t.card.growth;
      return {r:t.r,c:t.c,card:t.card};
    });
    assert.deepEqual(units(next.board),units(old.board),cid+' @ '+ti+' side '+p);
    assert.deepEqual(next.lanes,clone(old.lanes.map(l=>l.s)),cid+' score');
    assert.equal(json(s),before);report.probes++;
  }
});
check('起势公开mark恢复锁定引用，重名替换目标不误击',()=>{
  const s={board:clone(context.makeBoard()),windup:[null,null],names:['甲','乙']};
  Object.assign(s.board[6],{owner:0,pawns:1,card:null});Object.assign(s.board[7],{owner:1,pawns:1,card:card('c04',1,3)});
  s.windup[0]={ti:6,target:7,lockedCard:s.board[7].card};
  const pub={board:clone(s.board),windup:[{ti:6,target:7,active:true},null],names:s.names};
  const next=E.previewView(pub,0,'c03',6),old=context.simulatePublicMove(s,0,'c03',6);
  assert.equal(next.board[7].card,null);assert(next.removed.includes(7));assert.deepEqual(cleanBoard(next.board),cleanBoard(old.board));
  pub.windup[0].active=false;assert(E.previewView(pub,0,'c03',6).board[7].card);
  const originalRandom=Math.random;Math.random=()=>{throw Error('预演不应调用随机');};
  try{E.previewView(pub,0,'c03',6);}finally{Math.random=originalRandom;}
});
check('换装继承、胜路加成、实际减益/归零/成长差分',()=>{
  const s=fixture('r03',0,6,0);const p=E.previewView(s,0,'r03',6);assert.equal(p.board[6].card.power,8);assert.equal(p.changed[6],7);
  const a={board:clone(context.makeBoard()),windup:[null,null],names:['甲','乙']};
  a.board[0].card=card('c10',0,3);assert.equal(E.scores(a.board)[0][0],7);
  a.board[4].card=card('c04',1,3);assert.deepEqual(E.scores(a.board)[0],[3,3]);
});
function noPrivate(view,seat){
  assert(!Object.hasOwn(view,'hands'));assert(!Object.hasOwn(view,'decks'));assert(!Object.hasOwn(view,'played'));assert(!Object.hasOwn(view,'log'));
  assert.equal(Object.hasOwn(view,'hand'),seat===0||seat===1);
}
function invariant(m,originals){
  const d=m.debugState();
  for(const p of [0,1])assert.deepEqual([...d.hands[p],...d.decks[p],...d.played[p]].sort(),originals[p].slice().sort());
  for(const t of d.board){assert(t.pawns>=0&&t.pawns<=3);if(t.card)assert(t.card.power>0);}
  for(const p of [-1,0,1])noPrivate(m.view(p),p);
}
check('公开/私有视图隔离、rev去重、动画锁与finish幂等',()=>{
  const m=E.create({seed:3}),v=m.view(-1);noPrivate(v,-1);
  assert(m.act(0,{type:'ready'},0).ok);assert(!m.act(0,{type:'ready'},0).ok);assert(m.act(1,{type:'ready'},1).ok);
  assert(!m.act(1,{type:'pass'},2).ok);const pick=m.choose(0,{depth:1}),before=m.view(-1),result=m.act(0,{type:'place',...pick},2);
  assert(result.ok);assert.equal(m.view(-1).phase,'animating');assert.equal(m.view(-1).turn,0);assert(!m.act(0,{type:'place',...pick},2).ok);
  noPrivate(result.motion.before,-1);noPrivate(result.motion.after,-1);
  assert(m.finish().ok);assert(!m.finish().ok);assert.equal(m.view(-1).turn,1);
  const privateView=m.view(0);privateView.hand[0]='bad';privateView.board[0].owner=4;assert(!m.view(0).hand.includes('bad'));assert.notEqual(m.view(0).board[0].owner,4);
  assert.notEqual(before.revision,m.view(-1).revision);
});
check('置换守恒、双方独立就绪、种子随机与额外抽牌',()=>{
  const deck=['c01','c01','c02','c02','c03','c03','c04','c04','c14','c14','s04','s04','c23','c31','c31'];
  const a=E.create({decks:[deck,deck],seed:71}),b=E.create({decks:[deck,deck],seed:71});assert.deepEqual(a.view(0).hand,b.view(0).hand);
  const rev=a.view(0).revision;assert(!a.act(0,{type:'swap',indices:[0,0]},rev).ok);assert(a.act(0,{type:'swap',indices:[0,2]},rev).ok);invariant(a,[deck,deck]);
  assert(a.act(1,{type:'ready'}).ok);assert.equal(a.view(-1).phase,'swap');assert(a.act(0,{type:'ready'}).ok);assert.equal(a.view(-1).phase,'playing');
  let m;for(let seed=1;seed<100;seed++){const n=E.create({decks:[deck,deck],seed});if(n.view(0).hand.includes('s04')){m=n;break;}}
  assert(m);m.act(0,{type:'ready'});m.act(1,{type:'ready'});const hi=m.view(0).hand.indexOf('s04');assert(m.act(0,{type:'place',hi,ti:0}).ok);
  assert.equal(m.view(0).hand.length,7);assert.equal(m.view(0).deckCounts[0],7);invariant(m,[deck,deck]);
});
check('三预组互打完整对局、守恒、合法轮空与真实结算',()=>{
  for(let seed=1;seed<=2;seed++)for(let left=0;left<3;left++)for(let right=0;right<3;right++){
    const originals=[E.decks[left].cards,E.decks[right].cards],m=E.create({decks:originals,seed:seed*100+left*10+right});
    m.act(0,{type:'ready'});m.act(1,{type:'ready'});let actions=0;
    while(m.view(-1).phase!=='ended'&&actions<100){
      const v=m.view(-1),p=v.turn,pick=m.chooseAction(p);report.searches++;
      assert.notEqual(pick.type,'pass','有合法动作时AI不得轮空');const result=m.act(p,pick,v.revision);assert(result.ok,result.error);
      invariant(m,originals);if(m.view(-1).phase==='animating')assert(m.finish().ok);invariant(m,originals);actions++;
    }
    const v=m.view(-1);assert.equal(v.phase,'ended');assert(actions<100);assert(v.result);assert.deepEqual(v.result.lanes,E.scores(v.board));
    const totals=[0,0];v.result.lanes.forEach(s=>{if(s[0]>s[1])totals[0]+=s[0];else if(s[1]>s[0])totals[1]+=s[1];});assert.deepEqual(v.result.total,totals);
    report.games.push({seed,left,right,actions,total:v.result.total,winner:v.result.winner});
  }
});
check('主动双轮空按真实盘面结算',()=>{
  const m=E.create({seed:9});m.act(0,{type:'ready'});m.act(1,{type:'ready'});assert(m.act(0,{type:'pass'}).ok);assert(m.act(1,{type:'pass'}).ok);assert.equal(m.view(-1).phase,'ended');assert.equal(m.view(-1).result.winner,-1);
});
check('真实局面起势占行动且不抽牌，下一次部署准确击破原目标',()=>{
  let declared=false,hit=false;
  for(let seed=1;seed<=12&&!hit;seed++){
    const m=E.create({seed:seed*13});m.act(0,{type:'ready'});m.act(1,{type:'ready'});
    for(let turn=0;turn<80&&m.view(-1).phase!=='ended'&&!hit;turn++){
      const p=m.view(-1).turn,v=m.view(p),mark=v.windup[p];
      if(mark?.active){
        const hi=v.hand.findIndex(cid=>['unit','summon'].includes(E.cards[cid].type)&&E.legal(v,p,cid,mark.ti));
        if(hi>=0){const preview=E.previewView(v,p,v.hand[hi],mark.ti);assert(preview.removed.includes(mark.target));assert(m.act(p,{type:'place',hi,ti:mark.ti},v.revision).ok);assert.equal(m.view(-1).windup[p],null);m.finish();hit=true;break;}
      }
      const option=E.windupOptions(v,p)[0];
      if(option){
        const hand=v.hand.slice(),decks=v.deckCounts.slice();assert(m.act(p,{type:'windup',ti:option.ti},v.revision).ok);assert.deepEqual(m.view(p).hand,hand);assert.deepEqual(m.view(p).deckCounts,decks);assert.equal(m.view(-1).turn,1-p);assert(m.view(-1).windupSpent[p]);declared=true;
        assert(m.act(1-p,{type:'pass'}).ok);const active=m.view(p),hi=active.hand.findIndex(cid=>['unit','summon'].includes(E.cards[cid].type)&&E.legal(active,p,cid,option.ti));assert(hi>=0);
        assert(E.previewView(active,p,active.hand[hi],option.ti).removed.includes(option.target));assert(m.act(p,{type:'place',hi,ti:option.ti}).ok);assert.equal(m.view(-1).windup[p],null);m.finish();hit=true;break;
      }
      const move=m.chooseAction(p,{depth:1});assert.notEqual(move.type,'pass');assert(m.act(p,move).ok);if(m.view(-1).phase==='animating')m.finish();
    }
  }
  assert(declared);assert(hit);
});
report.passed=true;fs.writeFileSync(path.join(__dirname,'live-engine-results.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({passed:true,checks:report.checks.length,probes:report.probes,games:report.games.length,searches:report.searches}));
