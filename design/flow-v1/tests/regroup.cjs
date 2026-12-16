const assert=require('node:assert/strict');
const E=require('../game/engine');
const match=E.create({seed:12});
const act=(p,type,indices)=>assert.ok(match.act(p,{type,indices}).ok);
act(0,'swap',[0,1]);
act(0,'ready');act(1,'ready');
const before=match.debugState();
for(const indices of [[],[1,1],[0,1,2,3],[5],[-1],[0.5],null]){
  assert.equal(match.act(0,{type:'regroup',indices}).ok,false);
}
assert.deepEqual(match.debugState(),before);
act(0,'regroup',[0,2,4]);
const after=match.debugState();
assert.equal(after.turn,1);
assert.equal(after.hands[0].length,5);
assert.deepEqual(after.hands[1],before.hands[1]);
assert.deepEqual(after.decks[0].slice(-3),[0,2,4].map(i=>before.hands[0][i]));
for(const i of [1,3])assert.equal(after.hands[0][i],before.hands[0][i]);
assert.equal(match.view(-1).hand,undefined);
act(1,'regroup',[0]);
assert.equal(match.view(0).regroupLimit,0);
assert.equal(match.act(0,{type:'regroup',indices:[0]}).ok,false);
act(0,'pass');
assert.equal(match.view(1).regroupLimit,3);
act(1,'regroup',[0]);
assert.equal(match.debugState().passes,0);
for(let i=0;i<3;i++){act(0,'pass');act(1,'regroup',[0,1,2]);}
assert.equal(match.debugState().hands[1][2],before.hands[1][0]);
act(0,'pass');act(1,'pass');
assert.equal(match.view(-1).phase,'ended');
console.log('regroup ok');
