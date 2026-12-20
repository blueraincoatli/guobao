'use strict';
const assert=require('node:assert/strict'),E=require('../game/engine.js');
const v=E.create().view(0);v.phase='playing';v.hand=['c04','r01','c01'];
v.board[5].pawns=2;v.board[5].card={cid:'c33',owner:0,power:2,instance:'core'};
v.board[0].card={cid:'c01',owner:0,power:1,instance:'victim'};
v.board[1].owner=0;v.board[1].pawns=1;
v.board[2].card={cid:'c04',owner:1,power:3,instance:'enemy'};
const before=JSON.stringify(v),actions=E.searchActions(v,0,v.hand);
assert(actions.some(a=>a.wire==='down'));assert(actions.some(a=>a.type==='ability'));assert(!actions.some(a=>a.type==='windup'));
const sacrifice=E.simulateAction(v,0,{type:'place',cid:'r01',hi:1,ti:0});assert.equal(sacrifice.board[5].card.power,4);
assert.equal(sacrifice.board[0].card.power,3);
assert.equal(sacrifice.board[1].pawns,2);
assert(E.legal(sacrifice,0,'c08',1));
for(const key of ['hands','decks'])Object.defineProperty(v,key,{get(){throw Error('读取私密数据 '+key);}});
const a=E.analyzeAction(v,0,v.hand),b=E.analyzeAction(v,0,v.hand);assert.deepEqual(a,b);assert(a.stats.simulations<=6000);assert.equal(JSON.stringify(v),before);
const kinds={},games=[];
for(let seed=1;seed<=8;seed++){
 const m=E.create({seed,decks:[E.decks[seed%3].cards,E.decks[(seed+1)%3].cards],fighters:[['linjin','baici','youzhun','lishan'][seed%4],['linjin','baici','youzhun','lishan'][(seed+1)%4]]});
 m.act(0,{type:'ready'});m.act(1,{type:'ready'});let turns=0;
 while(m.view(-1).phase!=='ended'&&turns++<90){const v=m.view(-1),p=v.turn,action=m.chooseAction(p);kinds[action.wire?'flyline':action.type]=(kinds[action.wire?'flyline':action.type]||0)+1;const r=m.act(p,action,v.revision);assert(r.ok,JSON.stringify(action)+' '+r.error);if(r.motion)m.finish();const d=m.debugState();for(const side of [0,1])assert.equal(d.hands[side].length+d.decks[side].length+d.played[side].length,15);}
 assert.equal(m.view(-1).phase,'ended');games.push({seed,turns,total:m.view(-1).result.total});
}
assert(kinds.flyline>0);assert(kinds.ability>0);
console.log(JSON.stringify({passed:true,privacy:true,deterministic:true,kinds,games,fixture:a}));
