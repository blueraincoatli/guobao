'use strict';
const assert = require('node:assert/strict');
const E = require('../game/engine.js');
const opponents = require('../game/challenges.js');

// 每个种子在相同对手、相同席位各打一局，只替换一张同级同布线牌。
function play(deck, fighter, opponent, side, seed) {
  const pair = (a,b) => side ? [b,a] : [a,b];
  const match = E.create({seed, fighters:pair(fighter,opponent.fighter),decks:pair(deck,opponent.deck)});
  for (const p of [0,1]) assert(match.act(p,{type:'ready'}).ok);
  for (let i=0;i<100;i++) {
    const v = match.view(-1);
    if (v.result) return v.result.winner===side ? 1 : v.result.winner===-1 ? 0.5 : 0;
    const action = match.chooseAction(v.turn);
    const r = match.act(v.turn,action,v.revision);
    assert(r.ok,r.error);
    if(r.motion) assert(match.finish().ok);
  }
  throw Error('对局未结束');
}
for(const [index,alt] of [[0,'c06'],[1,'c01']]) {
  const {fighter,deck} = opponents[index];
  const control = deck.map(id=>id==='c25'?alt:id);
  assert(E.validateDeck(control).valid);
  let n=0,core=0,other=0,better=0,worse=0;
  for(const opponent of opponents) for(const side of [0,1]) for(let i=0;i<32;i++){
    const seed=(0x1ac31e+Math.imul(i,0x9e3779b1))>>>0;
    const a=play(deck,fighter,opponent,side,seed), b=play(control,fighter,opponent,side,seed);
    n++;core+=a;other+=b;better+=Number(a>b);worse+=Number(a<b);
  }
  console.log({fighter,alt,pairs:n,core,other,better,worse});
}
