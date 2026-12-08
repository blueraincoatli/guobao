'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),E=require('../game/engine.js');
const baseline=require('./reconnect-fixture.json'),report={passed:false,checks:[]};
const clone=v=>JSON.parse(JSON.stringify(v));
function check(name,fn){fn();report.checks.push(name);}
function blocked(actor=0){
  const v=E.create({seed:4,fighters:['linjin','linjin']}).view(actor);v.phase='playing';v.turn=actor;v.hand=['c18'];v.abilitySpent=[true,true];
  v.board.forEach(t=>{t.owner=1-actor;t.pawns=1;t.card=null;});
  v.board[7].card={cid:'c01',owner:actor,power:2,instance:'own'};
  return v;
}
function replay(){
  const m=E.create({seed:baseline.seed,decks:baseline.deckIds.map(i=>E.decks[i].cards),fighters:baseline.fighters});m.act(0,{type:'ready'});m.act(1,{type:'ready'});
  for(const a of baseline.history){assert.equal(m.view(-1).turn,a.seat);const result=m.act(a.seat,a);assert(result.ok,result.error);if(m.view(-1).phase==='animating')m.finish();}
  return m;
}
check('当前范围下的固定封锁牌序：被封方保留回合，可应急接入，AI不会再被迫连续轮空',()=>{
  const m=replay(),v=m.view(0);assert.equal(v.turn,0);assert.equal(v.hand.length,5);assert(v.board.some(t=>t.card?.owner===0));
  assert(!v.board.some(t=>!t.card&&t.owner===0));assert(E.reconnectOptions(v,0).includes(1));assert.equal(m.chooseAction(0,{depth:1}).type,'reconnect');
  const before=JSON.stringify(m.debugState()),pre=E.previewReconnect(v,0,1);assert(pre);assert.equal(JSON.stringify(m.debugState()),before);
  const r=m.act(0,{type:'reconnect',ti:1},v.revision);assert(r.ok);assert.deepEqual(r.motion.preview,pre);assert(!Object.hasOwn(r.motion.before,'hand'));assert(!Object.hasOwn(r.motion.after,'hand'));
  assert.deepEqual(m.view(0).hand,v.hand);assert.deepEqual(m.view(-1).deckCounts,v.deckCounts);assert.deepEqual(m.view(-1).lanes,v.lanes);
  assert.equal(pre.board[1].pawns,2);assert.deepEqual(m.view(-1).reconnectSpent,[1,0]);assert.equal(m.view(-1).board[1].owner,0);assert.equal(m.view(-1).board[1].pawns,2);assert.equal(m.view(-1).board[1].reconnectGuard,0);
  assert(!m.act(0,{type:'reconnect',ti:1},v.revision).ok);assert.deepEqual(m.view(-1).reconnectSpent,[1,0]);m.finish();assert.equal(m.view(-1).turn,1);
  const enemy=m.view(1),enemyHi=enemy.hand.indexOf('c13');assert(enemyHi>=0,'固定牌序应有散扰线圈');
  const attackPre=E.previewView(enemy,1,'c13',2);assert(attackPre);assert(!attackPre.expanded.includes(1));assert.equal(attackPre.board[1].owner,0);assert.equal(attackPre.board[1].pawns,2);
  assert(m.act(1,{type:'place',hi:enemyHi,ti:2}).ok);m.finish();assert.equal(m.view(-1).turn,0);assert.equal(m.view(-1).board[1].reconnectGuard,0);
  const own=m.view(0),hi=own.hand.indexOf('c15'),highHi=own.hand.indexOf('c18');assert(hi>=0&&highHi>=0);
  assert(!E.legal(own,0,'c18',1));assert.equal(E.previewView(own,0,'c18',1),null);assert(!m.act(0,{type:'place',hi:highHi,ti:1}).ok);assert.deepEqual(m.view(0).hand,own.hand);
  assert(E.legal(own,0,'c15',1));const placePre=E.previewView(own,0,'c15',1);
  assert(m.act(0,{type:'place',hi,ti:1}).ok);assert.equal(m.view(-1).board[1].card.cid,'c15');assert.equal(m.view(-1).board[1].reconnectGuard,undefined);
  assert.equal(placePre.board[1].reconnectGuard,undefined);assert.deepEqual(m.view(-1).lanes,placePre.lanes);m.finish();
  report.fixedSeed=baseline.seed;report.fixedActions=baseline.history.length+3;
});
check('双方相同次数与空格条件，保留抢地，不破坏敌牌；预演/AI模拟与真实规则一致',()=>{
  for(const p of [0,1]){
    const v=blocked(p),before=JSON.stringify(v),options=E.reconnectOptions(v,p);assert.equal(options.length,14);assert(!options.includes(7));
    const pre=E.previewReconnect(v,p,6),sim=E.simulateAction(v,p,{type:'reconnect',ti:6});
    assert.deepEqual(pre.board,clone(sim.board));assert.equal(pre.board[6].pawns,2);assert.equal(sim.reconnectSpent[p],1);assert.equal(JSON.stringify(v),before);
    assert.equal(pre.board[7].card.power,2);assert.deepEqual(pre.lanes,E.scores(v.board));assert.deepEqual(pre.changed,{});
    assert(E.searchActions(v,p,v.hand).some(a=>a.type==='reconnect'));
    v.reconnectSpent[p]=1;assert(E.reconnectOptions(v,p).length);v.reconnectSpent[p]=2;assert.equal(E.reconnectOptions(v,p).length,0);
    assert.equal(E.previewReconnect(v,p,6),null);assert.equal(E.previewReconnect(blocked(p),p,7),null);
  }
});
check('保护覆盖敌方布线、断供与夺接口绝技；不会错误阻止保护期结束后的正常抢地',()=>{
  for(const p of [0,1]){
    const v=blocked(p);Object.assign(v.board[7],{card:null,owner:p,pawns:2,reconnectGuard:p});
    const actor=1-p,anchor=p?6:8;v.board[anchor].owner=actor;v.board[anchor].pawns=3;
    for(const cid of ['c01','c09','c24','c30','s03']){
      const ti=cid==='c09'?12:anchor,pre=E.previewView(v,actor,cid,ti);assert(pre);assert.equal(pre.board[7].owner,p,cid);assert.equal(pre.board[7].pawns,2,cid);assert.equal(pre.board[7].reconnectGuard,p);
    }
    for(const fighter of ['youzhun','lishan']){v.fighters[actor]=fighter;v.abilitySpent[actor]=false;assert(!E.abilityOptions(v,actor).includes(7));}
    delete v.board[7].reconnectGuard;assert.equal(E.previewView(v,actor,'c01',anchor).board[7].owner,actor);
  }
});
check('正常开局/已有空接口/可换装/无配件/无在场牌/棋盘满时不能接入',()=>{
  for(const p of [0,1]){
    const normal=E.create().view(p);normal.phase='playing';assert.equal(E.reconnectOptions(normal,p).length,0);
    let v=blocked(p);v.board[6].owner=p;assert.equal(E.reconnectOptions(v,p).length,0);
    v=blocked(p);v.hand=['r01','c18'];assert.equal(E.reconnectOptions(v,p).length,0);
    v=blocked(p);v.hand=['s02'];assert.equal(E.reconnectOptions(v,p).length,0);
    v=blocked(p);v.board[7].card=null;assert.equal(E.reconnectOptions(v,p).length,0);
    v=blocked(p);v.board.forEach((t,i)=>{if(!t.card)t.card={cid:'c01',owner:1-p,power:2,instance:'full-'+i};});assert.equal(E.reconnectOptions(v,p).length,0);
  }
});
check('自己下一次非接入行动结束即解除保护，轮空/绝技/起势均不能无限续盾',()=>{
  const v=blocked();Object.assign(v.board[6],{owner:0,pawns:3,reconnectGuard:0});v.fighters[0]='baici';v.abilitySpent[0]=false;
  for(const action of [{type:'pass'},{type:'ability',ti:7},{type:'windup',ti:6,target:7}]){
    const next=E.simulateAction(v,0,action);assert.equal(next.board[6].reconnectGuard,undefined);assert.equal(v.board[6].reconnectGuard,0);
  }
});
report.passed=true;fs.writeFileSync(path.join(__dirname,'reconnect-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
