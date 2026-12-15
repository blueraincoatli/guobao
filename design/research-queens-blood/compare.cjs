'use strict';
// 从项目根目录运行 node design/research-queens-blood/compare.cjs
const engine = require('../flow-v1/game/engine.js');
const assert = require('node:assert/strict');
const decks = engine.decks.map(d => d.cards);
decks.push(['c01','c03','c14','c09','c09','c04','c04','c31','c31','c10','c10','c26','c36','c28','u01']);
decks.push(decks[3].map(id => id === 'c28' ? 'c13' : id));
for (const deck of decks) assert(engine.validateDeck(deck).valid);
const results = [], usage = decks.map(() => ({}));
const fighters = ['linjin','baici'];
const seeds = Array.from({length:16}, (_,k) => (0xa6c48b71 + Math.imul(k,0x9e3779b1)) >>> 0);
for (let i=0; i<decks.length; i++) for (let j=i+1; j<decks.length; j++) {
  if (i===3 && j===4) continue; // 两个实验版本只与原预组比较
  for (const seed of seeds) for (const pair of [[i,j],[j,i]]) {
    const m = engine.create({seed, fighters, decks:pair.map(d => decks[d])});
    for (const p of [0,1]) assert(m.act(p,{type:'ready'}).ok);
    const seen = [new Set(),new Set()], legal = [new Set(),new Set()], played = [new Set(),new Set()];
    let turns = 0;
    while (m.view(-1).phase !== 'ended') {
      assert(++turns < 90);
      const p = m.view(-1).turn, v = m.view(p), stats = usage[pair[p]];
      const action = m.chooseAction(p);
      for (const id of new Set(v.hand)) {
        const s = stats[id] ??= {seen:0,legal:0,played:0,uses:0,noFreeSocket:0};
        if (!seen[p].has(id)) { seen[p].add(id); s.seen++; }
        if (!legal[p].has(id) && v.board.some((_,t) => engine.legal(v,p,id,t))) {
          legal[p].add(id); s.legal++;
        }
      }
      const r = m.act(p,action,v.revision);
      assert(r.ok);
      if (action.type === 'place') {
        const id = v.hand[action.hi], s = stats[id];
        if (!played[p].has(id)) { played[p].add(id); s.played++; }
        s.uses++;
        if (!v.board.some(t=>t.owner===p && !t.card && t.pawns>0)) s.noFreeSocket++;
      }
      if (r.motion) m.finish();
    }
    results.push({seed,pair,...m.view(-1).result});
  }
}
console.log(JSON.stringify({version:engine.version, fighters, decks, usage, results}));
