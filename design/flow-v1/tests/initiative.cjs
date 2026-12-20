'use strict';
const assert = require('node:assert/strict');
const E = require('../game/engine.js');

// 抽签不消耗洗牌随机数，双方换牌的次序也不影响第一回合。
for (const first of [0, 1]) {
  let draws = 0;
  const initiative = E.nextInitiative(null, () => { draws++; return first; });
  assert.deepEqual(initiative, {first, rotated:false});
  const seed = 37;
  const plain = E.create({seed});
  const match = E.create({seed, initiative});
  for (const p of [0, 1]) assert.deepEqual(match.view(p).hand, plain.view(p).hand);
  const publicView = match.view(-1);
  assert(!('hand' in publicView));
  publicView.initiative.first = 1-first;
  assert.deepEqual(match.view(first).initiative, initiative);
  const history = [];
  function submit(m, seat, action) {
    const result=m.act(seat, action);
    assert(result.ok, result.error);
    if (result.motion) assert(m.finish().ok);
    history.push([seat, {...action, rulesVersion:E.version}]);
  }
  submit(match, 1-first, {type:'swap',indices:[0,1]});
  submit(match, 1-first, {type:'ready', first:1-first});
  submit(match, first, {type:'ready'});
  assert.equal(match.view(-1).turn, first);
  assert(!match.act(1-first,{type:'pass'}).ok);
  submit(match, first, match.chooseAction(first));
  // 落牌后两次轮空，终局当前回合可以与先手不同，不能从最后一手推测先手。
  submit(match, 1-first, {type:'pass'});
  submit(match, first, {type:'pass'});
  const ended=match.view(-1);
  assert.equal(ended.phase,'ended');
  const recovered=E.create({seed, initiative, matchId:ended.id});
  for (const [p,action] of history) {
    const result=recovered.restoreAction(p,action);
    assert(result.ok,result.error);
    if (result.motion) assert(recovered.finish().ok);
  }
  assert.deepEqual(recovered.view(-1),ended);
  const rotate = v => E.nextInitiative(v, () => { draws++; return first; });
  assert.deepEqual(rotate(ended),{first:1-first,rotated:true});
  assert.deepEqual(rotate({initiative:rotate(ended)}),{first,rotated:true});
  assert.equal(draws,1);
}
assert.deepEqual(E.nextInitiative({seed:10}),{first:1,rotated:true});
assert.throws(()=>E.nextInitiative(null,()=>2));
for (const config of [{}, {street:true}, {practice:'margin'}, {practice:'recycle'}, {practice:'outpost'}]) {
  const v=E.create(config).view(0);
  assert.equal(v.turn,0);
  assert.equal(v.initiative,undefined);
}
console.log('左右先手、置换与回合权限、旧存档、重放、连续再战和单人默认顺序通过');
