'use strict';
const assert=require('node:assert/strict'),E=require('../game/engine'),C=require('../game/campaign'),profile=require('../game/profile');
function fresh(){
  const data=new Map();
  return profile({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)});
}
const P=fresh();
assert.deepEqual(P.lessonIds,E.training.map(x=>x.id));
assert.equal(E.training.length,9);
assert.equal(Object.keys(E.cards).length,48);
assert.equal(P.trainingDecks().length,1);
for(const [id,ti,win,loss] of [['margin',1,[10,9],[9,9]],['salvage',6,[7,6],[0,12]],['surge',6,[7,6],[3,8]]]){
  for(const good of [false,true]){
    const m=E.create({practice:id}),v=m.view(0),hi=Number(good===(id!=='salvage'));
    const preview=E.previewView(v,0,v.hand[hi],ti);
    assert(!m.act(0,{type:'pass'}).ok);
    assert(m.act(0,{type:'place',hi,ti}).ok);m.finish();
    const end=m.view(0);
    assert.equal(end.lesson.success,good);
    assert.deepEqual(end.result.total,good?win:loss);
    assert.deepEqual(preview.lanes,end.lanes);
    if(good)P.finishTraining(id);
  }
  assert.equal(P.campaign().transactions.length,id==='surge'?1:0);
}
for(const id of ['outpost','divide','reactor']){
  const m=E.create({practice:id,seed:731,decks:[C.starter,C.starter]});
  const v=m.view(0);
  assert(!v.lesson);assert.equal(v.trainingMap.id,id);
  assert.deepEqual(v.board,E.training.find(x=>x.id===id).board);
  assert.equal(v.phase,'playing');assert.equal(v.hand.length,5);
  let n=0;
  while(m.view(-1).phase!=='ended'){
    const p=m.view(-1).turn,action=m.chooseAction(p);
    assert(++n<90);
    const r=m.act(p,action);assert(r.ok);if(r.motion)m.finish();
  }
  const end=m.view(0);
  assert.equal(end.lesson.success,end.result.winner===0);
  console.log(id,n,end.result.total);
  P.finishTraining(id);
}
const archive=P.campaign();
assert.deepEqual(archive.transactions.map(t=>t.cards),[['c26'],['c38']]);
assert.equal(C.soloRank(archive).score,0);
assert.equal(C.recordBook(archive).played,0);
assert.equal(C.balance(archive),0);
assert(P.validCloud({version:1,campaign:archive,three:{},mastered:P.masteredLessons()}));
const F=fresh();F.restore(P.backup());F.restore(P.backup());F.lessonIds.forEach(id=>F.finishTraining(id));
assert.deepEqual(F.campaign().transactions,archive.transactions);
const old=JSON.parse(P.backup());old.campaign.transactions=[];
const G=fresh();G.restore(JSON.stringify(old));assert(G.trainingRewards().map.fresh);assert(!G.trainingRewards().map.fresh);
assert.deepEqual(G.campaign().transactions,archive.transactions);
const fallback=fresh();fallback.updateCampaign(c=>c.owned.push('c26','c38'));
fallback.lessonIds.forEach(id=>fallback.finishTraining(id));
const grants=fallback.campaign().transactions.flatMap(t=>t.cards);
assert.equal(new Set(grants).size,2);assert(grants.every(id=>E.cards[id].rar==='rare'&&!['c26','c38'].includes(id)));
const full=fresh();full.updateCampaign(c=>c.owned=Object.keys(E.cards));
for(let i=0;i<2;i++)full.lessonIds.forEach(id=>full.finishTraining(id));
assert.equal(C.balance(full.campaign()),360);
P.updateCampaign(c=>{c.slots[3].cards=C.starter.slice();c.slots[3].cards[0]='c26';c.slot=3;});
assert.equal(P.trainingDeck().cards[0],'c26');
assert.equal(P.trainingDeck('starter').cards[0],'c01');assert.equal(P.campaign().slot,3);
console.log('通过 6 条残局路径、3 场完整地图、两组首通、重复导入、旧档补发、替代稀有卡、全收藏、段位隔离与自选牌组');
